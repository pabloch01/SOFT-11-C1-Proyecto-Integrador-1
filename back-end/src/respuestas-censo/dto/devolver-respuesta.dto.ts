// Motivo con el que el técnico devuelve un formulario al centro (PATCH /respuestas-censo/:id/devolver, RF-010)
import { IsString, Length } from 'class-validator';

export class DevolverRespuestaDto {
  @Length(20, 500, { message: 'El motivo de devolución debe tener de 20 a 500 caracteres.' })
  @IsString({ message: 'Escriba el motivo de devolución.' })
  motivoSubsane: string;
}
