// Servicio: contiene la LÓGICA y las consultas a la base de datos.
// El controlador solo recibe la solicitud y llama a estos métodos.
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model } from 'mongoose';
import { CentroEducativo } from './schemas/centro-educativo.schema';
import { ListarCentrosEducativosDto } from './dto/listar-centros-educativos.dto';

@Injectable()
export class CentrosEducativosService {
  constructor(@InjectModel(CentroEducativo.name) private readonly centroModel: Model<CentroEducativo>) {}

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

  // RF-015: datos precargados de un centro (GET /centros-educativos/:id)
  async buscarPorId(id: string) {
    this.validarId(id);
    const centro = await this.centroModel.findById(id);
    if (!centro) {
      throw new NotFoundException('Centro educativo no encontrado.');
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

  // Un _id de MongoDB tiene 24 caracteres hexadecimales.
  // Sin esta validación, un id como "123" provoca un error 500.
  private validarId(id: string) {
    if (!isValidObjectId(id)) {
      throw new BadRequestException('El identificador no es válido.');
    }
  }
}
