// Datos para crear un formulario con sus preguntas (POST /formularios)
// creadoPor no viene aquí: el servicio lo toma del token del administrador.
import { Type } from 'class-transformer';
import { ArrayMinSize, IsArray, IsIn, IsOptional, IsString, Length, ValidateNested } from 'class-validator';
import { ESTADOS_FORMULARIO } from '../schemas/formulario.schema';
import { OFERTAS_EDUCATIVAS } from '../../centros-educativos/schemas/centro-educativo.schema';
import { SinRepetidos } from '../../common/validadores';
import { PreguntaDto } from './pregunta.dto';

export class CrearFormularioDto {
  @Length(5, 100, { message: 'El nombre del formulario debe tener de 5 a 100 caracteres.' })
  @IsString({ message: 'Escriba el nombre del formulario.' })
  nombre: string;

  @Length(15, 500, { message: 'La descripción debe tener de 15 a 500 caracteres.' })
  @IsString({ message: 'Escriba una descripción del formulario.' })
  descripcion: string;

  @IsArray({ message: 'Las ofertas educativas deben enviarse como una lista.' })
  @SinRepetidos({ message: 'Hay ofertas educativas repetidas.' })
  @IsIn(OFERTAS_EDUCATIVAS, { each: true, message: `Cada oferta debe ser una de: ${OFERTAS_EDUCATIVAS.join(', ')}.` })
  @ArrayMinSize(1, { message: 'Marque al menos una oferta educativa a la que aplica el formulario.' })
  ofertasAplicables: string[];

  // Opcional: si no se envía, queda en borrador
  @IsOptional()
  @IsIn(ESTADOS_FORMULARIO, { message: `El estado debe ser: ${ESTADOS_FORMULARIO.join(', ')}.` })
  estado?: string;

  // @ValidateNested + @Type: revisa cada pregunta con las reglas de PreguntaDto
  @IsArray({ message: 'Las preguntas deben enviarse como una lista.' })
  @ValidateNested({ each: true })
  @Type(() => PreguntaDto)
  @ArrayMinSize(1, { message: 'Agregue al menos una pregunta al formulario.' })
  preguntas: PreguntaDto[];
}
