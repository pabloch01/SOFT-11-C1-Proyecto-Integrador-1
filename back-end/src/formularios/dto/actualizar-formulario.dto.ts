// Datos para modificar un formulario (PATCH /formularios/:id): todos los campos son opcionales.
// Si llega "preguntas", la lista completa reemplaza a la anterior.
import { PartialType } from '@nestjs/mapped-types';
import { CrearFormularioDto } from './crear-formulario.dto';

export class ActualizarFormularioDto extends PartialType(CrearFormularioDto) {}
