// Controlador de censos: cada ruta responde a un requerimiento (sin consultas aquí)
import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { CensosService } from './censos.service';
import { CrearCensoDto } from './dto/crear-censo.dto';
import { ActualizarCensoDto } from './dto/actualizar-censo.dto';
import { CambiarEstadoCensoDto } from './dto/cambiar-estado-censo.dto';
import { ListarCensosDto } from './dto/listar-censos.dto';
import { JwtGuard } from '../common/guards/jwt.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';

// Todas las rutas exigen token y rol de administrador general
@Controller('censos')
@UseGuards(JwtGuard, RolesGuard)
@Roles('administrador_general')
export class CensosController {
  constructor(private readonly censosService: CensosService) {}

  // GET /censos?estado=  (RF-005: lista de la pantalla Censos)
  @Get()
  listar(@Query() filtros: ListarCensosDto) {
    return this.censosService.listar(filtros);
  }

  // GET /censos/metricas  (RF-007: métricas del panel de administración)
  // Va ANTES de :id; si no, Nest tomaría "metricas" como si fuera un id.
  @Get('metricas')
  metricas() {
    return this.censosService.metricas();
  }

  // GET /censos/:id  (RF-005: censo con sus formularios y centros asignados)
  @Get(':id')
  buscarPorId(@Param('id') id: string) {
    return this.censosService.buscarPorId(id);
  }

  // POST /censos  (RF-005: crear y asignar a los centros; también lo usa "Duplicar")
  @Post()
  crear(@Body() datos: CrearCensoDto) {
    return this.censosService.crear(datos);
  }

  // PATCH /censos/:id/estado  (RF-006 y RF-012: abrir, pausar o cerrar)
  @Patch(':id/estado')
  cambiarEstado(@Param('id') id: string, @Body() datos: CambiarEstadoCensoDto) {
    return this.censosService.cambiarEstado(id, datos);
  }

  // PATCH /censos/:id  (RF-005: modificar la configuración en borrador o pausado)
  @Patch(':id')
  actualizar(@Param('id') id: string, @Body() datos: ActualizarCensoDto) {
    return this.censosService.actualizar(id, datos);
  }
}
