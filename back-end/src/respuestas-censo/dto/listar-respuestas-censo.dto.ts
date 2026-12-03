// Filtros de la lista de formularios asignados: GET /respuestas-censo?censo=&centro=&estado=
import { IsIn, IsMongoId, IsOptional } from 'class-validator';
import { ESTADOS_RESPUESTA } from '../schemas/respuesta-censo.schema';

export class ListarRespuestasCensoDto {
  @IsOptional()
  @IsMongoId({ message: 'El censo debe ser un identificador válido.' })
  censo?: string;

  @IsOptional()
  @IsMongoId({ message: 'El centro debe ser un identificador válido.' })
  centro?: string;

  @IsOptional()
  @IsIn(ESTADOS_RESPUESTA, { message: `El estado debe ser: ${ESTADOS_RESPUESTA.join(', ')}.` })
  estado?: string;
}
