// Esquema "CentroEducativo": define cómo se guarda el documento en MongoDB.
// Los centros son datos del MEP: no se registran desde SICEN, los carga el seeder (RF-015).
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import { PROVINCIAS } from '../../colaboradores/schemas/colaborador.schema';

// Valores permitidos
export const TIPOS_CENTRO = ['preescolar', 'diurno', 'nocturno'];
export const OFERTAS_EDUCATIVAS = ['Preescolar', 'I y II Ciclo', 'III Ciclo y Diversificada', 'Educación de adultos'];

// Subdocumento embebido 1:1. _id: false → no necesita identificador propio.
@Schema({ _id: false })
export class Direccion {
  @Prop({ type: String, required: true, enum: PROVINCIAS })
  provincia: string;

  @Prop({ required: true, trim: true })
  canton: string;

  @Prop({ required: true, trim: true })
  distrito: string;

  // Otras señas (opcional)
  @Prop({ trim: true, maxlength: 250 })
  senas?: string;
}

export const DireccionSchema = SchemaFactory.createForClass(Direccion);

@Schema()
export class CentroEducativo {
  @Prop({ required: true, trim: true, minlength: 3, maxlength: 150 })
  nombre: string;

  // Código que asigna el MEP: único y solo dígitos
  @Prop({ required: true, unique: true, trim: true, match: /^\d+$/ })
  codigoPresupuestario: string;

  @Prop({ type: String, required: true, enum: TIPOS_CENTRO })
  tipoCentro: string;

  // Al menos una oferta (RF-014: los censos se asignan según la oferta)
  @Prop({
    type: [String],
    enum: OFERTAS_EDUCATIVAS,
    validate: {
      validator: (ofertas: string[]) => ofertas.length > 0,
      message: 'El centro debe tener al menos una oferta educativa.',
    },
  })
  ofertaEducativa: string[];

  // Número entero, mínimo 0
  @Prop({
    required: true,
    min: 0,
    validate: { validator: Number.isInteger, message: 'La cantidad de estudiantes debe ser un número entero.' },
  })
  cantidadEstudiantes: number;

  @Prop({ type: DireccionSchema, required: true })
  direccion: Direccion;

  // 8 dígitos, con guion opcional: 2222-2222
  @Prop({ trim: true, match: /^\d{4}-?\d{4}$/ })
  telefono?: string;

  @Prop({ trim: true, lowercase: true, match: /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/ })
  correo?: string;
}

export type CentroEducativoDocument = HydratedDocument<CentroEducativo>;
export const CentroEducativoSchema = SchemaFactory.createForClass(CentroEducativo);
