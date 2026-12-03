// Esquema "Censo" (sección 2.4 del diseño, RF-005 y RF-006)
// Los centros asignados NO se guardan aquí: se obtienen de los documentos de RespuestaCenso.
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

// Valores permitidos
export const ESTADOS_CENSO = ['borrador', 'abierto', 'pausado', 'cerrado'];
export const MAXIMO_FORMULARIOS_CENSO = 14;

// Cambios de estado permitidos (tabla 5.7 del diseño): nuevo estado → estados desde los que se puede llegar
export const TRANSICIONES_CENSO: Record<string, string[]> = {
  abierto: ['borrador', 'pausado'],
  pausado: ['abierto'],
  cerrado: ['abierto', 'pausado'],
};

// Un elemento por cada cambio de estado (subdocumento sin _id propio)
@Schema({ _id: false })
export class HistorialEstado {
  @Prop({ type: String, required: true, enum: ESTADOS_CENSO })
  estado: string;

  @Prop({ default: Date.now })
  fecha: Date;
}

export const HistorialEstadoSchema = SchemaFactory.createForClass(HistorialEstado);

@Schema()
export class Censo {
  @Prop({ required: true, trim: true, minlength: 5, maxlength: 120 })
  nombre: string;

  @Prop({ required: true })
  fechaApertura: Date;

  // Posterior a la fecha de apertura
  @Prop({
    required: true,
    validate: {
      validator: function (this: Censo, fechaCierre: Date) {
        return fechaCierre > this.fechaApertura;
      },
      message: 'La fecha de cierre debe ser posterior a la de apertura.',
    },
  })
  fechaCierre: Date;

  @Prop({ type: String, enum: ESTADOS_CENSO, default: 'borrador' })
  estado: string;

  @Prop({ type: [HistorialEstadoSchema], default: [] })
  historialEstados: HistorialEstado[];

  // De 1 a 14 formularios publicados (relación "incluir")
  @Prop({
    type: [{ type: Types.ObjectId, ref: 'Formulario' }],
    validate: {
      validator: (formularios: Types.ObjectId[]) =>
        formularios.length > 0 && formularios.length <= MAXIMO_FORMULARIOS_CENSO,
      message: `El censo debe tener de 1 a ${MAXIMO_FORMULARIOS_CENSO} formularios.`,
    },
  })
  formularios: Types.ObjectId[];
}

export type CensoDocument = HydratedDocument<Censo>;
export const CensoSchema = SchemaFactory.createForClass(Censo);
