// Esquema "Formulario": un formulario censal con sus preguntas embebidas (RF-001 a RF-003)
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
// Schema de mongoose (renombrado para no chocar con el decorador @Schema de NestJS).
// En @Prop se usa MongooseSchema.Types.ObjectId: con Types.ObjectId, Mongoose 9 guarda el campo
// como "Mixed" y no convierte los textos de las búsquedas en ObjectId (las búsquedas no encuentran nada).
import { HydratedDocument, Schema as MongooseSchema, Types } from 'mongoose';
import { OFERTAS_EDUCATIVAS } from '../../centros-educativos/schemas/centro-educativo.schema';

// Valores permitidos
export const TIPOS_RESPUESTA = ['unica', 'multiple', 'abierta'];
export const ESTADOS_FORMULARIO = ['borrador', 'publicado'];
export const MINIMO_OPCIONES = 2;

// Subdocumento embebido: cada pregunta tiene su propio _id (Mongoose lo crea solo)
@Schema()
export class Pregunta {
  @Prop({ required: true, trim: true, minlength: 5, maxlength: 200 })
  texto: string;

  @Prop({ type: String, required: true, enum: TIPOS_RESPUESTA })
  tipoRespuesta: string;

  // Única y múltiple: al menos 2 opciones. Abierta: ninguna.
  @Prop({
    type: [String],
    default: [],
    validate: {
      validator: function (this: Pregunta, opciones: string[]) {
        return this.tipoRespuesta === 'abierta' ? opciones.length === 0 : opciones.length >= MINIMO_OPCIONES;
      },
      message: `Las preguntas de selección necesitan al menos ${MINIMO_OPCIONES} opciones; las abiertas no llevan opciones.`,
    },
  })
  opciones: string[];

  @Prop({ default: true })
  obligatoria: boolean;
}

export const PreguntaSchema = SchemaFactory.createForClass(Pregunta);

@Schema()
export class Formulario {
  @Prop({ required: true, trim: true, minlength: 5, maxlength: 100 })
  nombre: string;

  @Prop({ required: true, trim: true, minlength: 15, maxlength: 500 })
  descripcion: string;

  // Al menos una pregunta
  @Prop({
    type: [PreguntaSchema],
    validate: {
      validator: (preguntas: Pregunta[]) => preguntas.length > 0,
      message: 'El formulario debe tener al menos una pregunta.',
    },
  })
  preguntas: Pregunta[];

  // Mismas ofertas que CentroEducativo: el formulario se asigna a los centros con alguna de ellas (RF-005)
  @Prop({
    type: [String],
    enum: OFERTAS_EDUCATIVAS,
    validate: {
      validator: (ofertas: string[]) => ofertas.length > 0,
      message: 'El formulario debe aplicar al menos a una oferta educativa.',
    },
  })
  ofertasAplicables: string[];

  @Prop({ type: String, enum: ESTADOS_FORMULARIO, default: 'borrador' })
  estado: string;

  // Administrador que lo creó (relación "crear"). Se toma del token, no del cuerpo de la petición.
  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'Colaborador', required: true })
  creadoPor: Types.ObjectId;

  @Prop({ default: Date.now })
  fechaCreacion: Date;
}

export type FormularioDocument = HydratedDocument<Formulario>;
export const FormularioSchema = SchemaFactory.createForClass(Formulario);
