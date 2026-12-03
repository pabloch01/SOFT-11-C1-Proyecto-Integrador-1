// Parámetros de la lista de colaboradores (vienen en la URL, después del ?)
// GET /colaboradores?rol=tecnico
import { IsIn, IsOptional } from 'class-validator';
import { ROLES } from '../schemas/colaborador.schema';

export class ListarColaboradoresDto {
  // Filtro por rol (opcional): si no se envía, se listan todos
  @IsOptional()
  @IsIn(ROLES, { message: `El rol debe ser: ${ROLES.join(', ')}.` })
  rol?: string;
}
