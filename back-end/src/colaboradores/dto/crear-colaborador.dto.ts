// DTO para registrar un colaborador (POST /colaboradores).
// Sus reglas son las mismas del formulario de colaborador-listar.js.
import {
  ArrayMaxSize, ArrayMinSize, ArrayUnique, IsArray, IsEmail, IsIn, IsMongoId, IsString, Matches, ValidateIf,
} from 'class-validator';
import { MAXIMO_CENTROS_DIRECTOR, PROVINCIAS, ROLES } from '../schemas/colaborador.schema';

export class CrearColaboradorDto {
  @IsString()
  @Matches(/^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ ]{3,60}$/, {
    message: 'El nombre solo puede tener letras y espacios (de 3 a 60 caracteres).',
  })
  nombre: string;

  @IsEmail({}, { message: 'Revise el correo: debe tener el formato nombre@dominio.com.' })
  correo: string;

  @IsIn(ROLES, { message: `El rol debe ser: ${ROLES.join(', ')}.` })
  rol: string;

  // Contraseña temporal: solo para técnico y director
  @ValidateIf((datos: CrearColaboradorDto) => datos.rol !== 'administrador_general')
  @IsString({ message: 'Escriba una contraseña temporal.' })
  @Matches(/^(?=.*[A-Za-z])(?=.*\d).{8,}$/, {
    message: 'La contraseña necesita mínimo 8 caracteres, al menos una letra y un número.',
  })
  contrasena?: string;

  // Zonas: solo para técnico
  @ValidateIf((datos: CrearColaboradorDto) => datos.rol === 'tecnico')
  @IsArray({ message: 'Las zonas deben enviarse como una lista.' })
  @ArrayMinSize(1, { message: 'Marque al menos una provincia para el técnico.' })
  @ArrayUnique({ message: 'Hay provincias repetidas.' })
  @IsIn(PROVINCIAS, { each: true, message: `Cada zona debe ser una de las provincias: ${PROVINCIAS.join(', ')}.` })
  zonas?: string[];

  // Centros: solo para director, de 1 a 3
  @ValidateIf((datos: CrearColaboradorDto) => datos.rol === 'director')
  @IsArray({ message: 'Los centros deben enviarse como una lista.' })
  @ArrayMinSize(1, { message: 'Marque al menos un centro educativo para el director.' })
  @ArrayMaxSize(MAXIMO_CENTROS_DIRECTOR, {
    message: `Un director puede tener como máximo ${MAXIMO_CENTROS_DIRECTOR} centros.`,
  })
  @ArrayUnique({ message: 'Hay centros repetidos.' })
  @IsMongoId({ each: true, message: 'Cada centro debe ser un identificador válido.' })
  centrosAsignados?: string[];
}

/*
POST http://localhost:3000/colaboradores
{
  "nombre": "Carlos Mora Solís",
  "correo": "carlos.mora@mep.go.cr",
  "rol": "tecnico",
  "contrasena": "Temporal2026",
  "zonas": ["Alajuela", "Heredia"]
}
*/
