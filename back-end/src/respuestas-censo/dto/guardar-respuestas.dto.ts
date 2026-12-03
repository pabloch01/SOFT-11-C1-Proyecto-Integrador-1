// Respuestas que el director guarda (PATCH /respuestas-censo/:id, RF-009)
// Se envían todas las respuestas escritas hasta el momento; reemplazan a las guardadas antes.
import { Type } from 'class-transformer';
import { IsArray, IsMongoId, IsString, ValidateNested } from 'class-validator';

export class RespuestaPreguntaDto {
  @IsMongoId({ message: 'Cada respuesta debe indicar el identificador de su pregunta.' })
  preguntaId: string;

  // Abierta y única: un valor. Múltiple: uno o más. Las reglas por tipo las revisa el servicio.
  @IsArray({ message: 'El valor de cada respuesta debe enviarse como una lista.' })
  @IsString({ each: true, message: 'Cada valor de respuesta debe ser un texto.' })
  valor: string[];
}

export class GuardarRespuestasDto {
  @IsArray({ message: 'Las respuestas deben enviarse como una lista.' })
  @ValidateNested({ each: true })
  @Type(() => RespuestaPreguntaDto)
  respuestas: RespuestaPreguntaDto[];
}
