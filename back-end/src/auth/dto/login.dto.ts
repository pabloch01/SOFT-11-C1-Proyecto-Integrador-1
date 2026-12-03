// Datos del inicio de sesión de técnicos y directores (POST /auth/login)
import { IsEmail, IsNotEmpty, IsString } from 'class-validator';

export class LoginDto {
  @IsEmail({}, { message: 'Revise el correo: debe tener el formato nombre@dominio.com.' })
  correo: string;

  @IsString({ message: 'Escriba su contraseña.' })
  @IsNotEmpty({ message: 'Escriba su contraseña.' })
  contrasena: string;
}
