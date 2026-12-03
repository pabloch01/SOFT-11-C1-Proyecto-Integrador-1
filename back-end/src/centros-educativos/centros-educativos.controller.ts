// Controlador: recibe las solicitudes HTTP y llama al servicio (sin consultas aquí)
import { Controller, Get, Param, Query } from '@nestjs/common';
import { CentrosEducativosService } from './centros-educativos.service';
import { ListarCentrosEducativosDto } from './dto/listar-centros-educativos.dto';

// No hay POST: los centros los carga el seeder (RF-015)
@Controller('centros-educativos')
export class CentrosEducativosController {
  constructor(private readonly centrosEducativosService: CentrosEducativosService) {}

  // GET /centros-educativos?provincia=&oferta= (RF-004, RF-005)
  @Get()
  listar(@Query() filtros: ListarCentrosEducativosDto) {
    return this.centrosEducativosService.listar(filtros);
  }

  // GET /centros-educativos/asignados (RF-008, RF-014) se agregará con la autenticación,
  // ANTES de esta ruta: si no, Nest tomaría "asignados" como si fuera un :id.

  // GET /centros-educativos/:id (RF-015)
  @Get(':id')
  buscarPorId(@Param('id') id: string) {
    return this.centrosEducativosService.buscarPorId(id);
  }
}
