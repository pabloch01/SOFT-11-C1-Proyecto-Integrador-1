// Controlador: recibe las solicitudes HTTP y llama al servicio (sin consultas aquí)
import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { CentrosEducativosService } from './centros-educativos.service';
import { ListarCentrosEducativosDto } from './dto/listar-centros-educativos.dto';
import { JwtGuard } from '../common/guards/jwt.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { Usuario } from '../common/decorators/usuario.decorator';
// "import type": UsuarioSesion es solo un tipo (interface), no existe al ejecutar
import type { UsuarioSesion } from '../common/decorators/usuario.decorator';

// No hay POST: los centros los carga el seeder (RF-015)
// Todas las rutas exigen token; @Roles indica qué roles puede usar cada una
@Controller('centros-educativos')
@UseGuards(JwtGuard, RolesGuard)
export class CentrosEducativosController {
  constructor(private readonly centrosEducativosService: CentrosEducativosService) {}

  // GET /centros-educativos?provincia=&oferta= (RF-004, RF-005)
  @Get()
  @Roles('administrador_general')
  listar(@Query() filtros: ListarCentrosEducativosDto) {
    return this.centrosEducativosService.listar(filtros);
  }

  // GET /centros-educativos/asignados (RF-008, RF-014)
  // Va ANTES de :id; si no, Nest tomaría "asignados" como si fuera un id.
  @Get('asignados')
  @Roles('tecnico', 'director')
  listarAsignados(@Usuario() usuario: UsuarioSesion) {
    return this.centrosEducativosService.listarAsignados(usuario);
  }

  // GET /centros-educativos/:id (RF-015)
  // El técnico y el director solo pueden ver sus propios centros (lo revisa el servicio)
  @Get(':id')
  @Roles('administrador_general', 'tecnico', 'director')
  buscarPorId(@Param('id') id: string, @Usuario() usuario: UsuarioSesion) {
    return this.centrosEducativosService.buscarPorId(id, usuario);
  }
}
