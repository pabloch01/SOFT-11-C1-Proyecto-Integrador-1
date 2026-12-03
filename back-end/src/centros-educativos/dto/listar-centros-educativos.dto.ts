// Parámetros de la lista de centros (vienen en la URL, después del ?)
// GET /centros-educativos?provincia=Heredia&oferta=I y II Ciclo
import { IsIn, IsOptional } from 'class-validator';
import { PROVINCIAS } from '../../colaboradores/schemas/colaborador.schema';
import { OFERTAS_EDUCATIVAS } from '../schemas/centro-educativo.schema';

export class ListarCentrosEducativosDto {
  // Filtro por provincia (opcional)
  @IsOptional()
  @IsIn(PROVINCIAS, { message: `La provincia debe ser una de: ${PROVINCIAS.join(', ')}.` })
  provincia?: string;

  // Filtro por oferta educativa (opcional)
  @IsOptional()
  @IsIn(OFERTAS_EDUCATIVAS, { message: `La oferta debe ser una de: ${OFERTAS_EDUCATIVAS.join(', ')}.` })
  oferta?: string;
}
