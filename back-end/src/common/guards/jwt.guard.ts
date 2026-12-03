// Guard del token: revisa que la petición traiga un token JWT válido.
// El front-end lo envía en el encabezado:  Authorization: Bearer <token>
// Sin token, o con un token vencido o alterado → 401.
import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

@Injectable()
export class JwtGuard implements CanActivate {
  constructor(private readonly jwtService: JwtService) {}

  async canActivate(contexto: ExecutionContext) {
    const solicitud = contexto.switchToHttp().getRequest();

    // "Bearer abc123" → tipo = "Bearer", token = "abc123"
    const [tipo, token] = (solicitud.headers.authorization ?? '').split(' ');
    if (tipo !== 'Bearer' || !token) {
      throw new UnauthorizedException('Inicie sesión para continuar.');
    }

    try {
      // verifyAsync revisa la firma (JWT_SECRET) y la fecha de vencimiento
      solicitud.usuario = await this.jwtService.verifyAsync(token);
    } catch {
      throw new UnauthorizedException('La sesión venció o no es válida. Inicie sesión de nuevo.');
    }
    return true;
  }
}
