// Guard del rol: revisa que el rol del token esté en la lista de @Roles(...).
// Se usa siempre DESPUÉS de JwtGuard, que es el que deja los datos del token en la solicitud.
// Rol sin permiso → 403.
import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { CLAVE_ROLES } from '../decorators/roles.decorator';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(contexto: ExecutionContext) {
    // Busca @Roles primero en el método y, si no tiene, en el controlador
    const rolesPermitidos = this.reflector.getAllAndOverride<string[]>(CLAVE_ROLES, [
      contexto.getHandler(),
      contexto.getClass(),
    ]);

    // Sin @Roles: basta con haber iniciado sesión
    if (!rolesPermitidos) {
      return true;
    }

    const { usuario } = contexto.switchToHttp().getRequest();
    if (!rolesPermitidos.includes(usuario.rol)) {
      throw new ForbiddenException('Su rol no tiene permiso para esta acción.');
    }
    return true;
  }
}
