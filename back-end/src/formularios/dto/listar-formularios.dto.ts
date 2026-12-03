// Parámetros de la lista de formularios (vienen en la URL, después del ?)
// GET /formularios?estado=publicado&oferta=I y II Ciclo
import { IsIn, IsOptional } from 'class-validator';
import { ESTADOS_FORMULARIO } from '../schemas/formulario.schema';
import { OFERTAS_EDUCATIVAS } from '../../centros-educativos/schemas/centro-educativo.schema';

export class ListarFormulariosDto {
  @IsOptional()
  @IsIn(ESTADOS_FORMULARIO, { message: `El estado debe ser: ${ESTADOS_FORMULARIO.join(', ')}.` })
  estado?: string;

  @IsOptional()
  @IsIn(OFERTAS_EDUCATIVAS, { message: `La oferta debe ser una de: ${OFERTAS_EDUCATIVAS.join(', ')}.` })
  oferta?: string;
}
