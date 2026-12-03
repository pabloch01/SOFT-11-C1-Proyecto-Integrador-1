// Servicio: contiene la LÓGICA y las consultas a la base de datos.
// El controlador solo recibe la solicitud y llama a estos métodos.
import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model } from 'mongoose';
import { Formulario, FormularioDocument } from './schemas/formulario.schema';
import { CrearFormularioDto } from './dto/crear-formulario.dto';
import { ActualizarFormularioDto } from './dto/actualizar-formulario.dto';
import { ListarFormulariosDto } from './dto/listar-formularios.dto';
import { PreguntaDto } from './dto/pregunta.dto';
import { UsuarioSesion } from '../common/decorators/usuario.decorator';
import { Censo } from '../censos/schemas/censo.schema';

@Injectable()
export class FormulariosService {
  constructor(
    @InjectModel(Formulario.name) private readonly formularioModel: Model<Formulario>,
    // Se consulta para saber si el formulario está incluido en algún censo
    @InjectModel(Censo.name) private readonly censoModel: Model<Censo>,
  ) {}

  // RF-001, RF-002 y RF-005: listar los formularios, con filtros opcionales (GET /formularios?estado=&oferta=)
  // Sin las preguntas (se piden por id): solo su cantidad, y si el formulario ya está en un censo
  async listar({ estado, oferta }: ListarFormulariosDto) {
    const filtro: Record<string, string> = {};
    if (estado) {
      filtro.estado = estado;
    }
    if (oferta) {
      filtro.ofertasAplicables = oferta;           // busca la oferta dentro del arreglo
    }
    const formularios = await this.formularioModel.find(filtro).sort({ nombre: 1 });
    const enUso = await this.idsEnUso();

    return formularios.map((formulario) => {
      const { preguntas, ...datos } = formulario.toObject();
      return { ...datos, cantidadPreguntas: preguntas.length, enUso: enUso.includes(String(formulario._id)) };
    });
  }

  // RF-001 y RF-002: un formulario con sus preguntas (GET /formularios/:id)
  // enUso indica si ya está en un censo (entonces solo se pueden cambiar su nombre y su descripción)
  async buscarPorId(id: string) {
    this.validarId(id);
    const formulario = await this.formularioModel.findById(id);
    if (!formulario) {
      throw new NotFoundException('Formulario no encontrado.');
    }
    return { ...formulario.toObject(), enUso: await this.estaEnCenso(id) };
  }

  // RF-001 y RF-003: crear un formulario con sus preguntas (POST /formularios)
  async crear(datos: CrearFormularioDto, usuario: UsuarioSesion) {
    const formulario = new this.formularioModel({
      ...datos,
      preguntas: this.prepararPreguntas(datos.preguntas),
      creadoPor: usuario.sub,                      // el administrador de la sesión
    });
    await this.guardar(formulario);
    return formulario;
  }

  // RF-002 y RF-003: modificar los datos o las preguntas (PATCH /formularios/:id)
  async actualizar(id: string, datos: ActualizarFormularioDto) {
    this.validarId(id);

    if (Object.keys(datos).length === 0) {
      throw new BadRequestException('Envíe al menos un campo para actualizar.');
    }

    const formulario = await this.formularioModel.findById(id);
    if (!formulario) {
      throw new NotFoundException('Formulario no encontrado.');
    }

    // Si ya está en un censo, sus preguntas, ofertas y estado no pueden cambiar:
    // las respuestas de los centros dependen de ellos. El nombre y la descripción sí.
    const cambiaContenido = datos.preguntas || datos.ofertasAplicables || datos.estado;
    if (cambiaContenido && (await this.estaEnCenso(id))) {
      throw new ConflictException(
        'El formulario está incluido en un censo: solo se pueden cambiar su nombre y su descripción.',
      );
    }

    const { preguntas, ...cambios } = datos;
    formulario.set(cambios);
    if (preguntas) {
      // La lista completa reemplaza a la anterior
      formulario.set('preguntas', this.prepararPreguntas(preguntas));
    }

    await this.guardar(formulario);
    return this.buscarPorId(id);
  }

  // RF-002: eliminar un formulario (DELETE /formularios/:id)
  async eliminar(id: string) {
    this.validarId(id);
    if (await this.estaEnCenso(id)) {
      throw new ConflictException('El formulario está incluido en un censo y no se puede eliminar.');
    }
    const formulario = await this.formularioModel.findByIdAndDelete(id);
    if (!formulario) {
      throw new NotFoundException('Formulario no encontrado.');
    }
    return { mensaje: `Se eliminó el formulario "${formulario.nombre}".` };
  }

  // _id de todos los formularios incluidos en algún censo (sin repetir)
  private async idsEnUso() {
    const ids = await this.censoModel.distinct('formularios');
    return ids.map((id) => String(id));
  }

  // true si algún censo incluye este formulario
  private async estaEnCenso(id: string) {
    return (await this.censoModel.exists({ formularios: id })) !== null;
  }

  // Las preguntas abiertas no llevan opciones; las de selección se guardan sin espacios a los lados
  private prepararPreguntas(preguntas: PreguntaDto[]) {
    return preguntas.map((pregunta) => ({
      ...pregunta,
      texto: pregunta.texto.trim(),
      opciones: pregunta.tipoRespuesta === 'abierta' ? [] : (pregunta.opciones ?? []).map((opcion) => String(opcion).trim()),
    }));
  }

  // Guarda el documento y convierte los errores del esquema en 400 en lugar de 500
  private async guardar(formulario: FormularioDocument) {
    try {
      await formulario.save();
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
