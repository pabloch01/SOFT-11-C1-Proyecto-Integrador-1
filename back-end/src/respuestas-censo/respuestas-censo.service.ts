// Servicio: contiene la LÓGICA y las consultas a la base de datos.
// El controlador solo recibe la solicitud y llama a estos métodos.
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model, Types } from 'mongoose';
import { RespuestaCenso, RespuestaCensoDocument } from './schemas/respuesta-censo.schema';
import { GuardarRespuestasDto } from './dto/guardar-respuestas.dto';
import { ListarRespuestasCensoDto } from './dto/listar-respuestas-censo.dto';
import { DevolverRespuestaDto } from './dto/devolver-respuesta.dto';
import { Censo } from '../censos/schemas/censo.schema';
import { Formulario, Pregunta } from '../formularios/schemas/formulario.schema';
import { CentroEducativo } from '../centros-educativos/schemas/centro-educativo.schema';
import { Colaborador } from '../colaboradores/schemas/colaborador.schema';
import { UsuarioSesion } from '../common/decorators/usuario.decorator';

// Largo máximo de una respuesta abierta (igual que en la pantalla del director)
const MAXIMO_TEXTO_ABIERTO = 500;

// Estados en los que el director todavía puede escribir
const ESTADOS_EDITABLES = ['borrador', 'en_registro', 'en_subsane'];

// Una pregunta con su _id (así la devuelve Mongoose)
type PreguntaGuardada = Pregunta & { _id: Types.ObjectId };

@Injectable()
export class RespuestasCensoService {
  constructor(
    @InjectModel(RespuestaCenso.name) private readonly respuestaModel: Model<RespuestaCenso>,
    // Colecciones relacionadas: el censo (estado), el formulario (preguntas),
    // el centro (zona y datos precargados) y el colaborador de la sesión (sus centros o zonas)
    @InjectModel(Censo.name) private readonly censoModel: Model<Censo>,
    @InjectModel(Formulario.name) private readonly formularioModel: Model<Formulario>,
    @InjectModel(CentroEducativo.name) private readonly centroModel: Model<CentroEducativo>,
    @InjectModel(Colaborador.name) private readonly colaboradorModel: Model<Colaborador>,
  ) {}

  // RF-008, RF-013 y RF-014: formularios asignados (GET /respuestas-censo?censo=&centro=&estado=)
  // El director solo ve los de sus centros y el técnico los de su zona. Los censos en borrador
  // todavía no se han enviado, así que solo el administrador los ve.
  async listar({ censo, centro, estado }: ListarRespuestasCensoDto, usuario: UsuarioSesion) {
    const filtro: Record<string, unknown> = {};
    if (censo) {
      filtro.censo = censo;
    }
    if (estado) {
      filtro.estado = estado;
    }

    if (usuario.rol !== 'administrador_general') {
      const permitidos = await this.centrosPermitidos(usuario);
      if (centro && !permitidos.includes(centro)) {
        throw new ForbiddenException('Este centro educativo no está asignado a su usuario.');
      }
      filtro.centroEducativo = centro ? centro : { $in: permitidos };

      const censosEnviados = await this.censoModel.find({ estado: { $ne: 'borrador' } }).select('_id');
      const idsEnviados = censosEnviados.map((c) => String(c._id));
      if (censo && !idsEnviados.includes(censo)) {
        return [];
      }
      if (!censo) {
        filtro.censo = { $in: idsEnviados };
      }
    } else if (centro) {
      filtro.centroEducativo = centro;
    }

    const respuestas = await this.respuestaModel
      .find(filtro)
      .populate('censo', 'nombre estado fechaCierre')
      .populate('formulario', 'nombre preguntas')
      .populate('centroEducativo', 'nombre codigoPresupuestario direccion');

    // Se devuelve lo que necesita la lista, con el avance calculado; sin las preguntas completas
    const lista = respuestas.map((respuesta) => {
      const formulario = respuesta.formulario as unknown as Formulario & { _id: Types.ObjectId };
      const centroEducativo = respuesta.centroEducativo as unknown as CentroEducativo & { _id: Types.ObjectId };
      return {
        _id: respuesta._id,
        estado: respuesta.estado,
        motivoSubsane: respuesta.motivoSubsane,
        fechaEnvio: respuesta.fechaEnvio,
        progreso: this.calcularProgreso(formulario.preguntas as PreguntaGuardada[], respuesta),
        censo: respuesta.censo,
        formulario: { _id: formulario._id, nombre: formulario.nombre },
        centroEducativo: {
          _id: centroEducativo._id,
          nombre: centroEducativo.nombre,
          codigoPresupuestario: centroEducativo.codigoPresupuestario,
          provincia: centroEducativo.direccion.provincia,
        },
      };
    });

    // Primero los censos que cierran antes
    return lista.sort((a, b) => {
      const cierreA = (a.censo as unknown as Censo).fechaCierre.getTime();
      const cierreB = (b.censo as unknown as Censo).fechaCierre.getTime();
      return cierreA - cierreB;
    });
  }

  // RF-009 y RF-015: un formulario asignado con sus preguntas, respuestas y los datos del centro
  // (GET /respuestas-censo/:id)
  async buscarPorId(id: string, usuario: UsuarioSesion) {
    this.validarId(id);
    const respuesta = await this.respuestaModel
      .findById(id)
      .populate('censo', 'nombre estado fechaApertura fechaCierre')
      .populate('formulario', 'nombre descripcion preguntas')
      .populate('centroEducativo')
      .populate('completadoPor', 'nombre')        // director que completó el formulario
      .populate('revisadoPor', 'nombre');         // técnico que lo revisó
    if (!respuesta) {
      throw new NotFoundException('Formulario asignado no encontrado.');
    }

    const censo = respuesta.censo as unknown as Censo;
    const centro = respuesta.centroEducativo as unknown as CentroEducativo & { _id: Types.ObjectId };
    if (censo.estado === 'borrador') {
      throw new ForbiddenException('El censo de este formulario todavía no está disponible.');
    }
    await this.verificarAcceso(String(centro._id), usuario);

    const formulario = respuesta.formulario as unknown as Formulario;
    return {
      ...respuesta.toObject(),
      progreso: this.calcularProgreso(formulario.preguntas as PreguntaGuardada[], respuesta),
    };
  }

  // RF-009 y RF-012: el director guarda el avance (PATCH /respuestas-censo/:id)
  // borrador → en_registro; en_registro y en_subsane conservan su estado
  async guardarAvance(id: string, { respuestas }: GuardarRespuestasDto, usuario: UsuarioSesion) {
    const { respuesta, preguntas } = await this.prepararCambio(id, usuario);

    respuesta.set('respuestas', this.revisarRespuestas(respuestas, preguntas));
    if (respuesta.estado === 'borrador') {
      respuesta.estado = 'en_registro';
    }
    respuesta.completadoPor = new Types.ObjectId(usuario.sub);

    await this.guardar(respuesta);
    return this.buscarPorId(id, usuario);
  }

  // RF-009 y RF-012: el director remite el formulario al técnico (PATCH /respuestas-censo/:id/enviar)
  // en_registro o en_subsane → en_revision, si todas las preguntas obligatorias tienen respuesta
  async enviar(id: string, usuario: UsuarioSesion) {
    const { respuesta, preguntas } = await this.prepararCambio(id, usuario);

    if (respuesta.estado === 'borrador') {
      throw new ConflictException('Guarde las respuestas del formulario antes de remitirlo.');
    }

    const respondidas = respuesta.respuestas.map((r) => String(r.preguntaId));
    const faltantes: string[] = [];
    preguntas.forEach((pregunta, indice) => {
      if (pregunta.obligatoria && !respondidas.includes(String(pregunta._id))) {
        faltantes.push(`pregunta ${indice + 1}`);
      }
    });
    if (faltantes.length > 0) {
      throw new ConflictException(`Faltan respuestas obligatorias: ${faltantes.join(', ')}.`);
    }

    respuesta.estado = 'en_revision';
    respuesta.fechaEnvio = new Date();
    respuesta.completadoPor = new Types.ObjectId(usuario.sub);
    await this.guardar(respuesta);
    return this.buscarPorId(id, usuario);
  }

  // RF-010 y RF-012: el técnico devuelve el formulario con el motivo (PATCH /respuestas-censo/:id/devolver)
  // en_revision → en_subsane
  async devolver(id: string, { motivoSubsane }: DevolverRespuestaDto, usuario: UsuarioSesion) {
    const respuesta = await this.prepararRevision(id, usuario);
    respuesta.estado = 'en_subsane';
    respuesta.motivoSubsane = motivoSubsane.trim();
    return this.registrarRevision(respuesta, usuario);
  }

  // RF-011 y RF-012: el técnico acepta el formulario (PATCH /respuestas-censo/:id/aceptar)
  // en_revision → aceptado
  async aceptar(id: string, usuario: UsuarioSesion) {
    const respuesta = await this.prepararRevision(id, usuario);
    respuesta.estado = 'aceptado';
    respuesta.motivoSubsane = undefined;         // ya no hay nada que corregir
    return this.registrarRevision(respuesta, usuario);
  }

  // Revisiones comunes antes de que el técnico resuelva: existe, es de su zona,
  // el censo no está cerrado y el formulario está en revisión
  private async prepararRevision(id: string, usuario: UsuarioSesion) {
    this.validarId(id);
    const respuesta = await this.respuestaModel.findById(id);
    if (!respuesta) {
      throw new NotFoundException('Formulario asignado no encontrado.');
    }
    await this.verificarAcceso(String(respuesta.centroEducativo), usuario);

    const censo = await this.censoModel.findById(respuesta.censo);
    if (!censo || censo.estado === 'cerrado') {
      throw new ConflictException('El censo está cerrado: ya no se pueden revisar sus formularios.');
    }
    if (respuesta.estado !== 'en_revision') {
      throw new ConflictException('Solo se pueden aceptar o devolver los formularios que están en revisión.');
    }
    return respuesta;
  }

  // Guarda quién revisó y cuándo
  private async registrarRevision(respuesta: RespuestaCensoDocument, usuario: UsuarioSesion) {
    respuesta.revisadoPor = new Types.ObjectId(usuario.sub);
    respuesta.fechaRevision = new Date();
    await this.guardar(respuesta);
    return this.buscarPorId(String(respuesta._id), usuario);
  }

  // Revisiones comunes antes de que el director cambie una respuesta:
  // existe, es de uno de sus centros, el censo está abierto y el estado permite escribir
  private async prepararCambio(id: string, usuario: UsuarioSesion) {
    this.validarId(id);
    const respuesta = await this.respuestaModel.findById(id);
    if (!respuesta) {
      throw new NotFoundException('Formulario asignado no encontrado.');
    }
    await this.verificarAcceso(String(respuesta.centroEducativo), usuario);

    const censo = await this.censoModel.findById(respuesta.censo);
    if (!censo || censo.estado !== 'abierto') {
      throw new ConflictException('El censo no está abierto: por ahora no se pueden guardar ni remitir respuestas.');
    }
    if (!ESTADOS_EDITABLES.includes(respuesta.estado)) {
      throw new ConflictException('Este formulario ya fue remitido o aceptado y no se puede modificar.');
    }

    const formulario = await this.formularioModel.findById(respuesta.formulario);
    if (!formulario) {
      throw new NotFoundException('El formulario de esta respuesta ya no existe.');
    }
    return { respuesta, preguntas: formulario.preguntas as PreguntaGuardada[] };
  }

  // Revisa que cada respuesta corresponda a una pregunta del formulario y a su tipo.
  // Quita los espacios a los lados y las respuestas vacías (preguntas sin contestar).
  private revisarRespuestas(respuestas: GuardarRespuestasDto['respuestas'], preguntas: PreguntaGuardada[]) {
    const revisadas: { preguntaId: string; valor: string[] }[] = [];

    for (const respuesta of respuestas) {
      const indice = preguntas.findIndex((p) => String(p._id) === respuesta.preguntaId);
      if (indice === -1) {
        throw new BadRequestException('Una de las respuestas no corresponde a ninguna pregunta de este formulario.');
      }
      if (revisadas.some((r) => r.preguntaId === respuesta.preguntaId)) {
        throw new BadRequestException(`La pregunta ${indice + 1} tiene más de una respuesta.`);
      }

      const pregunta = preguntas[indice];
      const numero = `La pregunta ${indice + 1}`;
      const valor = respuesta.valor.map((v) => v.trim()).filter((v) => v !== '');
      if (valor.length === 0) {
        continue;                                    // sin contestar
      }

      if (pregunta.tipoRespuesta === 'abierta') {
        if (valor.length > 1) {
          throw new BadRequestException(`${numero} es abierta: lleva un solo texto.`);
        }
        if (valor[0].length > MAXIMO_TEXTO_ABIERTO) {
          throw new BadRequestException(`${numero} admite como máximo ${MAXIMO_TEXTO_ABIERTO} caracteres.`);
        }
      } else {
        if (pregunta.tipoRespuesta === 'unica' && valor.length > 1) {
          throw new BadRequestException(`${numero} es de selección única: marque una sola opción.`);
        }
        if (new Set(valor).size < valor.length) {
          throw new BadRequestException(`${numero} tiene opciones repetidas.`);
        }
        if (valor.some((v) => !pregunta.opciones.includes(v))) {
          throw new BadRequestException(`${numero} tiene una opción que no existe en el formulario.`);
        }
      }
      revisadas.push({ preguntaId: respuesta.preguntaId, valor });
    }
    return revisadas;
  }

  // Porcentaje de preguntas obligatorias con respuesta (si no hay obligatorias, de todas)
  private calcularProgreso(preguntas: PreguntaGuardada[], respuesta: RespuestaCensoDocument) {
    const respondidas = respuesta.respuestas.map((r) => String(r.preguntaId));
    const obligatorias = preguntas.filter((p) => p.obligatoria);
    const base = obligatorias.length > 0 ? obligatorias : preguntas;
    if (base.length === 0) {
      return 0;
    }
    const completas = base.filter((p) => respondidas.includes(String(p._id))).length;
    return Math.round((completas / base.length) * 100);
  }

  // Centros que el usuario puede ver: los del director o los de las provincias del técnico
  private async centrosPermitidos(usuario: UsuarioSesion) {
    const colaborador = await this.colaboradorModel.findById(usuario.sub);
    if (!colaborador) {
      throw new UnauthorizedException('La sesión ya no es válida. Inicie sesión de nuevo.');
    }
    if (colaborador.rol === 'director') {
      return colaborador.centrosAsignados.map((id) => String(id));
    }
    const centros = await this.centroModel.find({ 'direccion.provincia': { $in: colaborador.zonas } }).select('_id');
    return centros.map((centro) => String(centro._id));
  }

  // El administrador puede ver todo; el técnico y el director, solo sus centros
  private async verificarAcceso(idCentro: string, usuario: UsuarioSesion) {
    if (usuario.rol === 'administrador_general') {
      return;
    }
    const permitidos = await this.centrosPermitidos(usuario);
    if (!permitidos.includes(idCentro)) {
      throw new ForbiddenException('Este formulario no pertenece a un centro asignado a su usuario.');
    }
  }

  // Guarda el documento y convierte los errores del esquema en 400 en lugar de 500
  private async guardar(respuesta: RespuestaCensoDocument) {
    try {
      await respuesta.save();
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
