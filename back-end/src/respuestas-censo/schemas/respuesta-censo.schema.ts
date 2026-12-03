// Esquema "RespuestaCenso": un formulario asignado a un centro dentro de un censo (sección 2.5 del diseño).
// Se crea al configurar el censo (un documento por cada centro y formulario aplicable) y luego
// el director lo completa y el técnico lo revisa (RF-009 a RF-012).
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
// Schema de mongoose (renombrado para no chocar con el decorador @Schema de NestJS).
// En @Prop se usa MongooseSchema.Types.ObjectId: con Types.ObjectId, Mongoose 9 guarda el campo
// como "Mixed" y no convierte los textos de las búsquedas en ObjectId (las búsquedas no encuentran nada).
import { HydratedDocument, Schema as MongooseSchema, Types } from 'mongoose';

// Estados de la respuesta (RF-012)
export const ESTADOS_RESPUESTA = ['borrador', 'en_registro', 'en_revision', 'en_subsane', 'aceptado'];

// Respuesta a una pregunta del formulario (subdocumento sin _id propio)
@Schema({ _id: false })
export class RespuestaPregunta {
  // _id de la pregunta dentro del formulario
  @Prop({ type: MongooseSchema.Types.ObjectId, required: true })
  preguntaId: Types.ObjectId;

  // 1 valor en preguntas abiertas y de selección única; 1 o más en selección múltiple
  @Prop({ type: [String], default: [] })
  valor: string[];
}

export const RespuestaPreguntaSchema = SchemaFactory.createForClass(RespuestaPregunta);

@Schema()
export class RespuestaCenso {
  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'Censo', required: true })
  censo: Types.ObjectId;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'Formulario', required: true })
  formulario: Types.ObjectId;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'CentroEducativo', required: true })
  centroEducativo: Types.ObjectId;

  // Vacío al asignar el censo
  @Prop({ type: [RespuestaPreguntaSchema], default: [] })
  respuestas: RespuestaPregunta[];

  @Prop({ type: String, enum: ESTADOS_RESPUESTA, default: 'borrador' })
  estado: string;

  // Motivo con el que el técnico devuelve el formulario (RF-010): de 20 a 500 caracteres
  @Prop({ trim: true, minlength: 20, maxlength: 500 })
  motivoSubsane?: string;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'Colaborador' })
  completadoPor?: Types.ObjectId;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'Colaborador' })
  revisadoPor?: Types.ObjectId;

  @Prop()
  fechaEnvio?: Date;

  @Prop()
  fechaRevision?: Date;
}

export type RespuestaCensoDocument = HydratedDocument<RespuestaCenso>;
export const RespuestaCensoSchema = SchemaFactory.createForClass(RespuestaCenso);

// Índice único compuesto: un centro tiene una sola respuesta por formulario en cada censo
RespuestaCensoSchema.index({ censo: 1, formulario: 1, centroEducativo: 1 }, { unique: true });
