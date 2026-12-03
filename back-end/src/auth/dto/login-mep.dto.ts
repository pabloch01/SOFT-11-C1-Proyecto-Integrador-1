// Datos del acceso de la Jefatura (POST /auth/mep): solo el correo institucional
import { IsEmail, Matches } from 'class-validator';

export class LoginMepDto {
  @Matches(/@mep\.go\.cr$/i, { message: 'El correo debe terminar en @mep.go.cr.' })
  @IsEmail({}, { message: 'Revise el correo: debe tener el formato nombre@mep.go.cr.' })
  correo: string;
}
