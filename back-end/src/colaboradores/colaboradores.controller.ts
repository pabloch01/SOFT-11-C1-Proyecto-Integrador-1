// Controlador de colaboradores: cada ruta responde a un requerimiento.
// Recibe la petición, toma los datos y llama al servicio. No tiene consultas.
import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ColaboradoresService } from './colaboradores.service';
import { CrearColaboradorDto } from './dto/crear-colaborador.dto';
import { ActualizarColaboradorDto } from './dto/actualizar-colaborador.dto';
import { ListarColaboradoresDto } from './dto/listar-colaboradores.dto';
import { JwtGuard } from '../common/guards/jwt.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';

// Todas las rutas exigen token (JwtGuard) y rol de administrador general (RolesGuard)
@Controller('colaboradores')
@UseGuards(JwtGuard, RolesGuard)
@Roles('administrador_general')
export class ColaboradoresController {
  constructor(private readonly colaboradoresService: ColaboradoresService) {}

  // POST /colaboradores  (RF-004: registrar un colaborador)
  @Post()
  crear(@Body() datos: CrearColaboradorDto) {
    return this.colaboradoresService.crear(datos);
  }

  // GET /colaboradores?rol=tecnico  (RF-004: lista de la pantalla Colaboradores)
  // @Query() toma los parámetros de la URL y los valida con ListarColaboradoresDto
  @Get()
  listar(@Query() filtros: ListarColaboradoresDto) {
    return this.colaboradoresService.listar(filtros);
  }

  // PATCH /colaboradores/6650a1...  (RF-004 y RF-008: "Gestionar" un colaborador)
  @Patch(':id')
  actualizar(@Param('id') id: string, @Body() datos: ActualizarColaboradorDto) {
    return this.colaboradoresService.actualizar(id, datos);
  }
}
