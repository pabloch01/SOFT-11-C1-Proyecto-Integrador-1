// Controlador de autenticación (RF-016)
import { Body, Controller, Get, HttpCode, Post, UseGuards } from '@nestjs/common';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { LoginMepDto } from './dto/login-mep.dto';
import { JwtGuard } from '../common/guards/jwt.guard';
import { Usuario } from '../common/decorators/usuario.decorator';
// "import type": UsuarioSesion es solo un tipo (interface), no existe al ejecutar
import type { UsuarioSesion } from '../common/decorators/usuario.decorator';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  // POST /auth/login: técnicos y directores (público)
  // @HttpCode(200): iniciar sesión no crea un recurso, por eso no responde 201
  @Post('login')
  @HttpCode(200)
  login(@Body() datos: LoginDto) {
    return this.authService.login(datos);
  }

  // POST /auth/mep: Jefatura con correo @mep.go.cr (público, MEP simulado)
  @Post('mep')
  @HttpCode(200)
  loginMep(@Body() datos: LoginMepDto) {
    return this.authService.loginMep(datos);
  }

  // GET /auth/perfil: cualquier rol con sesión iniciada
  @Get('perfil')
  @UseGuards(JwtGuard)
  perfil(@Usuario() usuario: UsuarioSesion) {
    return this.authService.perfil(usuario);
  }
}
