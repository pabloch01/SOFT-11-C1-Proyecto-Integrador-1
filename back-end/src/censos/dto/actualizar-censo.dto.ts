// Datos para modificar la configuración de un censo (PATCH /censos/:id): todos opcionales.
// El estado se cambia aparte, con PATCH /censos/:id/estado.
import { PartialType } from '@nestjs/mapped-types';
import { CrearCensoDto } from './crear-censo.dto';

export class ActualizarCensoDto extends PartialType(CrearCensoDto) {}
