// Controlador de formularios: cada ruta responde a un requerimiento (sin consultas aquí)
import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { FormulariosService } from './formularios.service';
import { CrearFormularioDto } from './dto/crear-formulario.dto';
import { ActualizarFormularioDto } from './dto/actualizar-formulario.dto';
import { ListarFormulariosDto } from './dto/listar-formularios.dto';
import { JwtGuard } from '../common/guards/jwt.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { Usuario } from '../common/decorators/usuario.decorator';
// "import type": UsuarioSesion es solo un tipo (interface), no existe al ejecutar
import type { UsuarioSesion } from '../common/decorators/usuario.decorator';

// Todas las rutas exigen token y rol de administrador general
@Controller('formularios')
@UseGuards(JwtGuard, RolesGuard)
@Roles('administrador_general')
export class FormulariosController {
  constructor(private readonly formulariosService: FormulariosService) {}

  // GET /formularios?estado=&oferta=  (RF-001: menú de plantillas; RF-005: formularios de un censo)
  @Get()
  listar(@Query() filtros: ListarFormulariosDto) {
    return this.formulariosService.listar(filtros);
  }

  // GET /formularios/:id  (RF-001 y RF-002: formulario con sus preguntas)
  @Get(':id')
  buscarPorId(@Param('id') id: string) {
    return this.formulariosService.buscarPorId(id);
  }

  // POST /formularios  (RF-001 y RF-003: crear con sus preguntas)
  @Post()
  crear(@Body() datos: CrearFormularioDto, @Usuario() usuario: UsuarioSesion) {
    return this.formulariosService.crear(datos, usuario);
  }

  // PATCH /formularios/:id  (RF-002 y RF-003: modificar datos o preguntas)
  @Patch(':id')
  actualizar(@Param('id') id: string, @Body() datos: ActualizarFormularioDto) {
    return this.formulariosService.actualizar(id, datos);
  }

  // DELETE /formularios/:id  (RF-002: eliminar)
  @Delete(':id')
  eliminar(@Param('id') id: string) {
    return this.formulariosService.eliminar(id);
  }
}
