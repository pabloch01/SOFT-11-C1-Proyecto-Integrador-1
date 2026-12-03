// Esquema "Colaborador": define cómo se guarda el documento en MongoDB
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

// Valores permitidos (los mismos que usa el formulario del front-end)
export const ROLES = ['administrador_general', 'tecnico', 'director'];
export const PROVINCIAS = ['San José', 'Alajuela', 'Cartago', 'Heredia', 'Guanacaste', 'Puntarenas', 'Limón'];
export const MAXIMO_CENTROS_DIRECTOR = 3;

@Schema()
export class Colaborador {
  // Solo letras (con tildes y ñ) y espacios, de 3 a 60 caracteres
  @Prop({ required: true, trim: true, match: /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ ]{3,60}$/ })
  nombre: string;

  // Único y en minúscula. La regla de @mep.go.cr para el administrador la revisa el servicio.
  @Prop({ required: true, unique: true, trim: true, lowercase: true })
  correo: string;

  @Prop({ type: String, required: true, enum: ROLES })
  rol: string;

  // Se guarda el hash de bcrypt, nunca la contraseña.
  // select: false → no se devuelve en las consultas.
  // Obligatoria para técnico y director: la Jefatura entra con el sistema del MEP (RF-016).
  @Prop({
    select: false,
    required: function (this: Colaborador) {
      return this.rol !== 'administrador_general';
    },
  })
  contrasenaHash?: string;

  // Solo técnico: provincias que puede ver (RF-008)
  @Prop({ type: [String], enum: PROVINCIAS, default: [] })
  zonas: string[];

  // Solo director: de 1 a 3 centros educativos (relación "administrar")
  @Prop({ type: [{ type: Types.ObjectId, ref: 'CentroEducativo' }], default: [] })
  centrosAsignados: Types.ObjectId[];

  @Prop({ default: Date.now })
  fechaRegistro: Date;
}

export type ColaboradorDocument = HydratedDocument<Colaborador>;
export const ColaboradorSchema = SchemaFactory.createForClass(Colaborador);
