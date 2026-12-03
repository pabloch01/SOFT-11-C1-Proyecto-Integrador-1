// Parámetros de la lista de censos: GET /censos?estado=abierto
import { IsIn, IsOptional } from 'class-validator';
import { ESTADOS_CENSO } from '../schemas/censo.schema';

export class ListarCensosDto {
  @IsOptional()
  @IsIn(ESTADOS_CENSO, { message: `El estado debe ser: ${ESTADOS_CENSO.join(', ')}.` })
  estado?: string;
}
