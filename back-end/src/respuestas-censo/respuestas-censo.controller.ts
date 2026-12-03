// Controlador de respuestas de censo: cada ruta responde a un requerimiento (sin consultas aquí)
import { Body, Controller, Get, Param, Patch, Query, UseGuards } from '@nestjs/common';
import { RespuestasCensoService } from './respuestas-censo.service';
import { GuardarRespuestasDto } from './dto/guardar-respuestas.dto';
import { ListarRespuestasCensoDto } from './dto/listar-respuestas-censo.dto';
import { DevolverRespuestaDto } from './dto/devolver-respuesta.dto';
import { JwtGuard } from '../common/guards/jwt.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { Usuario } from '../common/decorators/usuario.decorator';
// "import type": UsuarioSesion es solo un tipo (interface), no existe al ejecutar
import type { UsuarioSesion } from '../common/decorators/usuario.decorator';

// Todas las rutas exigen token; @Roles indica qué roles puede usar cada una
@Controller('respuestas-censo')
@UseGuards(JwtGuard, RolesGuard)
export class RespuestasCensoController {
  constructor(private readonly respuestasCensoService: RespuestasCensoService) {}

  // GET /respuestas-censo?censo=&centro=&estado=  (RF-008, RF-013 y RF-014)
  // Cada rol ve solo lo suyo (lo filtra el servicio)
  @Get()
  @Roles('administrador_general', 'tecnico', 'director')
  listar(@Query() filtros: ListarRespuestasCensoDto, @Usuario() usuario: UsuarioSesion) {
    return this.respuestasCensoService.listar(filtros, usuario);
  }

  // GET /respuestas-censo/:id  (RF-009 y RF-015: preguntas, respuestas y datos del centro)
  @Get(':id')
  @Roles('tecnico', 'director')
  buscarPorId(@Param('id') id: string, @Usuario() usuario: UsuarioSesion) {
    return this.respuestasCensoService.buscarPorId(id, usuario);
  }

  // PATCH /respuestas-censo/:id/enviar  (RF-009 y RF-012: remitir al técnico)
  @Patch(':id/enviar')
  @Roles('director')
  enviar(@Param('id') id: string, @Usuario() usuario: UsuarioSesion) {
    return this.respuestasCensoService.enviar(id, usuario);
  }

  // PATCH /respuestas-censo/:id/devolver  (RF-010 y RF-012: devolver con el motivo de subsane)
  @Patch(':id/devolver')
  @Roles('tecnico')
  devolver(@Param('id') id: string, @Body() datos: DevolverRespuestaDto, @Usuario() usuario: UsuarioSesion) {
    return this.respuestasCensoService.devolver(id, datos, usuario);
  }

  // PATCH /respuestas-censo/:id/aceptar  (RF-011 y RF-012: aceptar)
  @Patch(':id/aceptar')
  @Roles('tecnico')
  aceptar(@Param('id') id: string, @Usuario() usuario: UsuarioSesion) {
    return this.respuestasCensoService.aceptar(id, usuario);
  }

  // PATCH /respuestas-censo/:id  (RF-009 y RF-012: guardar avance)
  @Patch(':id')
  @Roles('director')
  guardarAvance(@Param('id') id: string, @Body() datos: GuardarRespuestasDto, @Usuario() usuario: UsuarioSesion) {
    return this.respuestasCensoService.guardarAvance(id, datos, usuario);
  }
}
