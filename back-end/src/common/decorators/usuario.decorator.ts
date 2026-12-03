// Decorador @Usuario: entrega al método del controlador los datos del token de la sesión.
// Ej.: perfil(@Usuario() usuario: UsuarioSesion)
// JwtGuard los guarda en la solicitud después de verificar el token.
import { createParamDecorator, ExecutionContext } from '@nestjs/common';

// Datos que viajan dentro del token (se definen en AuthService)
export interface UsuarioSesion {
  sub: string;      // _id del colaborador
  nombre: string;
  rol: string;
}

export const Usuario = createParamDecorator((_dato: unknown, contexto: ExecutionContext): UsuarioSesion => {
  const solicitud = contexto.switchToHttp().getRequest();
  return solicitud.usuario;
});
