// Datos para crear un censo (POST /censos). El estado no se envía: todo censo nuevo empieza en borrador.
// "centros" no se guarda en el censo: con él se crean los documentos de RespuestaCenso.
import { ArrayMinSize, IsArray, IsDateString, IsMongoId, IsString, Length, Matches } from 'class-validator';
import { MAXIMO_FORMULARIOS_CENSO } from '../schemas/censo.schema';
import { MaximoElementos, SinRepetidos } from '../../common/validadores';

// Formato de los input type="date": AAAA-MM-DD
const FORMATO_FECHA = /^\d{4}-\d{2}-\d{2}$/;

export class CrearCensoDto {
  @Length(5, 120, { message: 'El nombre del censo debe tener de 5 a 120 caracteres.' })
  @IsString({ message: 'Escriba el nombre del censo.' })
  nombre: string;

  @IsDateString({}, { message: 'La fecha de apertura no es una fecha válida.' })
  @Matches(FORMATO_FECHA, { message: 'Escriba la fecha de apertura con el formato AAAA-MM-DD.' })
  fechaApertura: string;

  @IsDateString({}, { message: 'La fecha de cierre no es una fecha válida.' })
  @Matches(FORMATO_FECHA, { message: 'Escriba la fecha de cierre con el formato AAAA-MM-DD.' })
  fechaCierre: string;

  @IsArray({ message: 'Los formularios deben enviarse como una lista.' })
  @SinRepetidos({ message: 'Hay formularios repetidos.' })
  @MaximoElementos(MAXIMO_FORMULARIOS_CENSO, { message: `Un censo admite como máximo ${MAXIMO_FORMULARIOS_CENSO} formularios.` })
  @IsMongoId({ each: true, message: 'Cada formulario debe ser un identificador válido.' })
  @ArrayMinSize(1, { message: 'Vincule al menos un formulario al censo.' })
  formularios: string[];

  @IsArray({ message: 'Los centros deben enviarse como una lista.' })
  @SinRepetidos({ message: 'Hay centros repetidos.' })
  @IsMongoId({ each: true, message: 'Cada centro debe ser un identificador válido.' })
  @ArrayMinSize(1, { message: 'Marque al menos un centro educativo para asignarle el censo.' })
  centros: string[];
}
