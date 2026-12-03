// Servicio: contiene la LÓGICA y las consultas a la base de datos.
// El controlador solo recibe la solicitud y llama a estos métodos.
import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model, Types } from 'mongoose';
import { Censo, CensoDocument, TRANSICIONES_CENSO } from './schemas/censo.schema';
import { CrearCensoDto } from './dto/crear-censo.dto';
import { ActualizarCensoDto } from './dto/actualizar-censo.dto';
import { CambiarEstadoCensoDto } from './dto/cambiar-estado-censo.dto';
import { ListarCensosDto } from './dto/listar-censos.dto';
import { RespuestaCenso } from '../respuestas-censo/schemas/respuesta-censo.schema';
import { Formulario, FormularioDocument } from '../formularios/schemas/formulario.schema';
import { CentroEducativo, CentroEducativoDocument } from '../centros-educativos/schemas/centro-educativo.schema';

// Estados en los que se puede modificar la configuración (sección 5.5 del diseño)
const ESTADOS_EDITABLES = ['borrador', 'pausado'];

// Censos activos: los que los centros pueden ver (abiertos o pausados)
const ESTADOS_ACTIVOS = ['abierto', 'pausado'];

// Una respuesta cuenta como "recibida" cuando el director ya la envió al técnico al menos una vez
const ESTADOS_RECIBIDA = ['en_revision', 'en_subsane', 'aceptado'];

// Combinación de un centro y un formulario que le aplica (una RespuestaCenso)
interface Asignacion {
  centro: CentroEducativoDocument;
  formulario: FormularioDocument;
}

@Injectable()
export class CensosService {
  constructor(
    @InjectModel(Censo.name) private readonly censoModel: Model<Censo>,
    // Las otras colecciones relacionadas con el censo
    @InjectModel(RespuestaCenso.name) private readonly respuestaModel: Model<RespuestaCenso>,
    @InjectModel(Formulario.name) private readonly formularioModel: Model<Formulario>,
    @InjectModel(CentroEducativo.name) private readonly centroModel: Model<CentroEducativo>,
  ) {}

  // RF-005: listar los censos, con filtro opcional por estado (GET /censos?estado=)
  listar({ estado }: ListarCensosDto) {
    const filtro = estado ? { estado } : {};
    return this.censoModel.find(filtro).sort({ fechaApertura: -1 });
  }

  // RF-007: métricas del panel de administración (GET /censos/metricas)
  // Incluye los censos vigentes (todos menos los borradores) con sus días restantes y respuestas.
  async metricas() {
    const vigentes = await this.censoModel.find({ estado: { $ne: 'borrador' } }).sort({ fechaCierre: 1 });
    const respuestas = await this.respuestaModel
      .find({ censo: { $in: vigentes.map((censo) => censo._id) } })
      .select('censo centroEducativo estado');

    const censos = vigentes.map((censo) => {
      const delCenso = respuestas.filter((respuesta) => String(respuesta.censo) === String(censo._id));
      return {
        _id: censo._id,
        nombre: censo.nombre,
        estado: censo.estado,
        fechaApertura: censo.fechaApertura,
        fechaCierre: censo.fechaCierre,
        diasRestantes: this.diasHasta(censo.fechaCierre),
        respuestasRecibidas: delCenso.filter((respuesta) => ESTADOS_RECIBIDA.includes(respuesta.estado)).length,
        respuestasEsperadas: delCenso.length,
      };
    });

    // Las cifras de las tarjetas solo cuentan los censos activos
    const activos = censos.filter((censo) => ESTADOS_ACTIVOS.includes(censo.estado));
    const idsActivos = activos.map((censo) => String(censo._id));
    const respuestasActivas = respuestas.filter((respuesta) => idsActivos.includes(String(respuesta.censo)));

    const respuestasRecibidas = activos.reduce((total, censo) => total + censo.respuestasRecibidas, 0);
    const respuestasEsperadas = activos.reduce((total, censo) => total + censo.respuestasEsperadas, 0);

    return {
      censosActivos: activos.length,
      cierranEstaSemana: activos.filter((censo) => censo.diasRestantes >= 0 && censo.diasRestantes <= 7).length,
      formulariosCreados: await this.formularioModel.countDocuments(),
      formulariosPublicados: await this.formularioModel.countDocuments({ estado: 'publicado' }),
      centrosConCensoActivo: new Set(respuestasActivas.map((respuesta) => String(respuesta.centroEducativo))).size,
      respuestasRecibidas,
      respuestasEsperadas,
      porcentajeAvance: respuestasEsperadas === 0 ? 0 : Math.round((respuestasRecibidas / respuestasEsperadas) * 100),
      censos,
    };
  }

  // RF-005: un censo con sus formularios y sus centros asignados (GET /censos/:id)
  async buscarPorId(id: string) {
    const censo = await this.buscarCenso(id);
    // Los centros se obtienen de las respuestas del censo (sin repetir)
    const centros = await this.respuestaModel.distinct('centroEducativo', { censo: censo._id });
    return { ...censo.toObject(), centros };
  }

  // RF-005: crear un censo y sus respuestas (POST /censos)
  async crear(datos: CrearCensoDto) {
    // Al crear el censo, la apertura no puede ser anterior a hoy
    if (datos.fechaApertura < this.hoy()) {
      throw new BadRequestException('La fecha de apertura de un censo nuevo no puede ser anterior a hoy.');
    }
    this.validarFechas(datos.fechaApertura, datos.fechaCierre);

    // Primero se revisa todo; si algo falla, no se guarda nada
    const formularios = await this.buscarFormularios(datos.formularios);
    const centros = await this.buscarCentros(datos.centros);
    const asignaciones = this.calcularAsignaciones(formularios, centros);

    const censo = new this.censoModel({
      nombre: datos.nombre,
      fechaApertura: datos.fechaApertura,
      fechaCierre: datos.fechaCierre,
      formularios: datos.formularios,
      estado: 'borrador',
      historialEstados: [{ estado: 'borrador' }],
    });
    await this.guardar(censo);

    // Un documento de RespuestaCenso por cada centro y formulario que le aplica (estado borrador)
    try {
      await this.respuestaModel.insertMany(this.crearRespuestas(censo._id, asignaciones));
    } catch (error) {
      await censo.deleteOne();      // si fallan las respuestas, el censo no queda a medias
      throw error;
    }
    return this.buscarPorId(censo._id.toString());
  }

  // RF-005: modificar la configuración en borrador o pausado (PATCH /censos/:id)
  async actualizar(id: string, datos: ActualizarCensoDto) {
    if (Object.keys(datos).length === 0) {
      throw new BadRequestException('Envíe al menos un campo para actualizar.');
    }

    const censo = await this.buscarCenso(id);
    if (!ESTADOS_EDITABLES.includes(censo.estado)) {
      throw new ConflictException(
        'Solo se puede modificar la configuración de un censo en borrador o pausado. Pause el censo primero.',
      );
    }

    // Las fechas se revisan con los valores nuevos o, si no llegaron, con los guardados
    const fechaApertura = datos.fechaApertura ?? this.aTexto(censo.fechaApertura);
    const fechaCierre = datos.fechaCierre ?? this.aTexto(censo.fechaCierre);
    this.validarFechas(fechaApertura, fechaCierre);

    // Si cambian los formularios o los centros, se recalculan las respuestas
    let respuestasNuevas: ReturnType<CensosService['crearRespuestas']> = [];
    let respuestasQuitadas: Types.ObjectId[] = [];
    if (datos.formularios || datos.centros) {
      const idsFormularios = datos.formularios ?? censo.formularios.map((formulario) => formulario.toString());
      const idsCentros =
        datos.centros ??
        (await this.respuestaModel.distinct('centroEducativo', { censo: censo._id })).map((centro) => String(centro));

      const formularios = await this.buscarFormularios(idsFormularios);
      const centros = await this.buscarCentros(idsCentros);
      const asignaciones = this.calcularAsignaciones(formularios, centros);

      // Se compara lo que debería existir con lo que ya existe
      const clave = (centro: unknown, formulario: unknown) => `${String(centro)}-${String(formulario)}`;
      const deseadas = new Set(asignaciones.map((a) => clave(a.centro._id, a.formulario._id)));
      const existentes = await this.respuestaModel.find({ censo: censo._id });
      const clavesExistentes = new Set(existentes.map((r) => clave(r.centroEducativo, r.formulario)));

      // Solo se pueden quitar las respuestas que nadie ha empezado (estado borrador)
      const sobrantes = existentes.filter((r) => !deseadas.has(clave(r.centroEducativo, r.formulario)));
      const conAvance = sobrantes.find((r) => r.estado !== 'borrador');
      if (conAvance) {
        throw new ConflictException(
          'No se puede quitar un formulario o un centro que ya tiene respuestas registradas en este censo.',
        );
      }
      respuestasQuitadas = sobrantes.map((r) => r._id);
      respuestasNuevas = this.crearRespuestas(
        censo._id,
        asignaciones.filter((a) => !clavesExistentes.has(clave(a.centro._id, a.formulario._id))),
      );
      censo.set('formularios', idsFormularios);
    }

    if (datos.nombre !== undefined) {
      censo.nombre = datos.nombre;
    }
    censo.set({ fechaApertura, fechaCierre });
    await this.guardar(censo);

    if (respuestasQuitadas.length > 0) {
      await this.respuestaModel.deleteMany({ _id: { $in: respuestasQuitadas } });
    }
    if (respuestasNuevas.length > 0) {
      await this.respuestaModel.insertMany(respuestasNuevas);
    }
    return this.buscarPorId(id);
  }

  // RF-006 y RF-012: abrir, pausar o cerrar un censo (PATCH /censos/:id/estado)
  async cambiarEstado(id: string, { estado }: CambiarEstadoCensoDto) {
    const censo = await this.buscarCenso(id);

    // Solo los cambios de la tabla 5.7; cualquier otro → 409
    const permitidos = TRANSICIONES_CENSO[estado] ?? [];
    if (!permitidos.includes(censo.estado)) {
      throw new ConflictException(`Un censo en estado "${censo.estado}" no puede pasar a "${estado}".`);
    }
    if (estado === 'abierto' && this.aTexto(censo.fechaCierre) < this.hoy()) {
      throw new ConflictException('La fecha de cierre ya pasó. Cámbiela antes de abrir el censo.');
    }

    censo.estado = estado;
    censo.historialEstados.push({ estado, fecha: new Date() });
    await this.guardar(censo);
    return this.buscarPorId(id);
  }

  // Busca el censo o responde 400/404
  private async buscarCenso(id: string): Promise<CensoDocument> {
    this.validarId(id);
    const censo = await this.censoModel.findById(id);
    if (!censo) {
      throw new NotFoundException('Censo no encontrado.');
    }
    return censo;
  }

  // Todos los formularios deben existir y estar publicados
  private async buscarFormularios(ids: string[]) {
    const formularios = await this.formularioModel.find({ _id: { $in: ids } }).select('-preguntas');
    if (formularios.length < ids.length) {
      throw new BadRequestException('Uno o más formularios vinculados no existen.');
    }
    const enBorrador = formularios.find((formulario) => formulario.estado !== 'publicado');
    if (enBorrador) {
      throw new BadRequestException(`El formulario "${enBorrador.nombre}" está en borrador: solo se vinculan formularios publicados.`);
    }
    return formularios;
  }

  // Todos los centros deben existir
  private async buscarCentros(ids: string[]) {
    const centros = await this.centroModel.find({ _id: { $in: ids } });
    if (centros.length < ids.length) {
      throw new BadRequestException('Uno o más centros educativos no existen.');
    }
    return centros;
  }

  // A cada centro le aplican los formularios que tienen alguna de sus ofertas educativas.
  // Si a un centro no le aplica ningún formulario, no tiene sentido asignarle el censo → 400.
  private calcularAsignaciones(formularios: FormularioDocument[], centros: CentroEducativoDocument[]) {
    const asignaciones: Asignacion[] = [];
    for (const centro of centros) {
      const aplicables = formularios.filter((formulario) =>
        formulario.ofertasAplicables.some((oferta) => centro.ofertaEducativa.includes(oferta)),
      );
      if (aplicables.length === 0) {
        throw new BadRequestException(
          `Ningún formulario vinculado aplica a la oferta de "${centro.nombre}" (${centro.ofertaEducativa.join(', ')}).`,
        );
      }
      for (const formulario of aplicables) {
        asignaciones.push({ centro, formulario });
      }
    }
    return asignaciones;
  }

  private crearRespuestas(idCenso: Types.ObjectId, asignaciones: Asignacion[]) {
    return asignaciones.map((asignacion) => ({
      censo: idCenso,
      formulario: asignacion.formulario._id,
      centroEducativo: asignacion.centro._id,
      estado: 'borrador',
    }));
  }

  // Las fechas llegan como "AAAA-MM-DD"; en ese formato se pueden comparar como texto
  private validarFechas(fechaApertura: string, fechaCierre: string) {
    if (fechaCierre <= fechaApertura) {
      throw new BadRequestException('La fecha de cierre debe ser posterior a la de apertura.');
    }
  }

  // Fecha de hoy en Costa Rica, como "AAAA-MM-DD" (en-CA usa ese formato)
  private hoy() {
    return new Date().toLocaleDateString('en-CA', { timeZone: 'America/Costa_Rica' });
  }

  // Días que faltan desde hoy (Costa Rica) hasta la fecha; negativo si ya pasó
  private diasHasta(fecha: Date) {
    const milisegundosPorDia = 1000 * 60 * 60 * 24;
    return Math.round((new Date(this.aTexto(fecha)).getTime() - new Date(this.hoy()).getTime()) / milisegundosPorDia);
  }

  // Date guardada → "AAAA-MM-DD" (las fechas se guardan a medianoche UTC)
  private aTexto(fecha: Date) {
    return fecha.toISOString().slice(0, 10);
  }

  // Guarda el documento y convierte los errores del esquema en 400 en lugar de 500
  private async guardar(censo: CensoDocument) {
    try {
      await censo.save();
    } catch (error: any) {
      if (error.name === 'ValidationError' || error.name === 'CastError') {
        throw new BadRequestException(error.message);
      }
      throw error;
    }
  }

  // Un _id de MongoDB tiene 24 caracteres hexadecimales.
  // Sin esta validación, un id como "123" provoca un error 500.
  private validarId(id: string) {
    if (!isValidObjectId(id)) {
      throw new BadRequestException('El identificador no es válido.');
    }
  }
}
