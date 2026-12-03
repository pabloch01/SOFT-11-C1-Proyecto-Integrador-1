// Servicio: contiene la LÓGICA y las consultas a la base de datos.
// El controlador solo recibe la solicitud y llama a estos métodos.
import { BadRequestException, ForbiddenException, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model } from 'mongoose';
import { CentroEducativo } from './schemas/centro-educativo.schema';
import { ListarCentrosEducativosDto } from './dto/listar-centros-educativos.dto';
import { Colaborador } from '../colaboradores/schemas/colaborador.schema';
import { UsuarioSesion } from '../common/decorators/usuario.decorator';

@Injectable()
export class CentrosEducativosService {
  constructor(
    @InjectModel(CentroEducativo.name) private readonly centroModel: Model<CentroEducativo>,
    // Se consulta el colaborador de la sesión para saber sus zonas o sus centros
    @InjectModel(Colaborador.name) private readonly colaboradorModel: Model<Colaborador>,
  ) {}

  // RF-004 y RF-005: listar los centros, con filtros opcionales (GET /centros-educativos?provincia=&oferta=)
  listar({ provincia, oferta }: ListarCentrosEducativosDto) {
    const filtro: Record<string, string> = {};
    if (provincia) {
      filtro['direccion.provincia'] = provincia;     // campo dentro del subdocumento
    }
    if (oferta) {
      filtro.ofertaEducativa = oferta;               // busca la oferta dentro del arreglo
    }
    return this.centroModel.find(filtro).sort({ nombre: 1 });
  }

  // RF-008 y RF-014: centros del usuario de la sesión (GET /centros-educativos/asignados)
  // Técnico: los centros de las provincias de sus zonas. Director: sus centros asignados.
  async listarAsignados(usuario: UsuarioSesion) {
    const colaborador = await this.buscarColaborador(usuario);
    const filtro =
      colaborador.rol === 'tecnico'
        ? { 'direccion.provincia': { $in: colaborador.zonas } }
        : { _id: { $in: colaborador.centrosAsignados } };
    return this.centroModel.find(filtro).sort({ nombre: 1 });
  }

  // RF-015: datos precargados de un centro (GET /centros-educativos/:id)
  async buscarPorId(id: string, usuario: UsuarioSesion) {
    this.validarId(id);
    const centro = await this.centroModel.findById(id);
    if (!centro) {
      throw new NotFoundException('Centro educativo no encontrado.');
    }

    // El administrador ve cualquier centro; el técnico y el director, solo los suyos
    if (usuario.rol !== 'administrador_general') {
      const colaborador = await this.buscarColaborador(usuario);
      const esSuyo =
        colaborador.rol === 'tecnico'
          ? colaborador.zonas.includes(centro.direccion.provincia)
          : colaborador.centrosAsignados.some((idCentro) => String(idCentro) === id);
      if (!esSuyo) {
        throw new ForbiddenException('Este centro educativo no está asignado a su usuario.');
      }
    }
    return centro;
  }

  // Relación con Colaborador: revisa que todos los centros de un director existan.
  // La usa ColaboradoresService antes de guardar.
  async verificarExisten(ids: string[]) {
    const existentes = await this.centroModel.countDocuments({ _id: { $in: ids } });
    if (existentes < new Set(ids).size) {
      throw new BadRequestException('Uno o más centros educativos asignados no existen.');
    }
  }

  // Busca el colaborador de la sesión: sus zonas o centros pueden haber cambiado después de iniciar sesión
  private async buscarColaborador(usuario: UsuarioSesion) {
    const colaborador = await this.colaboradorModel.findById(usuario.sub);
    if (!colaborador) {
      throw new UnauthorizedException('La sesión ya no es válida. Inicie sesión de nuevo.');
    }
    return colaborador;
  }

  // Un _id de MongoDB tiene 24 caracteres hexadecimales.
  // Sin esta validación, un id como "123" provoca un error 500.
  private validarId(id: string) {
    if (!isValidObjectId(id)) {
      throw new BadRequestException('El identificador no es válido.');
    }
  }
}
