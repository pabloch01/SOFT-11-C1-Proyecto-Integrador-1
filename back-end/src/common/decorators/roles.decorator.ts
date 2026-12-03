// Decorador @Roles: indica qué roles pueden usar una ruta.
// Ej.: @Roles('administrador_general') sobre un método o sobre todo el controlador.
// RolesGuard lee esta lista y compara con el rol que viene en el token.
import { SetMetadata } from '@nestjs/common';

export const CLAVE_ROLES = 'roles';
export const Roles = (...roles: string[]) => SetMetadata(CLAVE_ROLES, roles);
