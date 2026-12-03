// Una pregunta dentro de CrearFormularioDto (RF-003)
// class-validator revisa las reglas de abajo hacia arriba en cada campo.
import { ArrayMinSize, IsArray, IsBoolean, IsIn, IsOptional, IsString, Length, ValidateIf } from 'class-validator';
import { MINIMO_OPCIONES, TIPOS_RESPUESTA } from '../schemas/formulario.schema';
import { SinRepetidos } from '../../common/validadores';

export class PreguntaDto {
  @Length(5, 200, { message: 'El texto de cada pregunta debe tener de 5 a 200 caracteres.' })
  @IsString({ message: 'Escriba el texto de la pregunta.' })
  texto: string;

  @IsIn(TIPOS_RESPUESTA, { message: `El tipo de respuesta debe ser: ${TIPOS_RESPUESTA.join(', ')}.` })
  tipoRespuesta: string;

  // Solo se revisan si la pregunta es de selección; en las abiertas el servicio las deja vacías
  @ValidateIf((pregunta) => pregunta.tipoRespuesta !== 'abierta')
  @IsArray({ message: 'Las opciones deben enviarse como una lista.' })
  @SinRepetidos({ message: 'Hay opciones repetidas en una pregunta.' })
  @ArrayMinSize(MINIMO_OPCIONES, { message: `Cada pregunta de selección necesita al menos ${MINIMO_OPCIONES} opciones.` })
  opciones?: string[];

  // Opcional: si no se envía, el esquema la deja en true
  @IsOptional()
  @IsBoolean({ message: 'Indique si la pregunta es obligatoria con true o false.' })
  obligatoria?: boolean;
}
