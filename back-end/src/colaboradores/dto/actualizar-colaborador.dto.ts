// DTO para actualizar un colaborador (PATCH /colaboradores/:id).
// PartialType copia TODAS las reglas de CrearColaboradorDto,
// pero vuelve OPCIONALES todos los campos: se envía solo lo que se quiere cambiar.
// Las reglas que dependen del rol se revisan en el servicio con el documento completo.
import { PartialType } from '@nestjs/mapped-types';
import { CrearColaboradorDto } from './crear-colaborador.dto';

export class ActualizarColaboradorDto extends PartialType(CrearColaboradorDto) {}

/*
PATCH http://localhost:3000/colaboradores/<id>
{
  "zonas": ["Alajuela", "Heredia", "Guanacaste"]
}
*/
