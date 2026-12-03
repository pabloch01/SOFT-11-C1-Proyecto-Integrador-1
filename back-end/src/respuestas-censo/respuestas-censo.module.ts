import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { RespuestaCenso, RespuestaCensoSchema } from './schemas/respuesta-censo.schema';
import { RespuestasCensoService } from './respuestas-censo.service';
import { RespuestasCensoController } from './respuestas-censo.controller';

@Module({
  // Registra el modelo. Por ahora los documentos los crea el módulo de censos al configurar un censo;
  // los endpoints de respuestas (RF-009 a RF-013) se agregan en el siguiente ciclo.
  imports: [MongooseModule.forFeature([{ name: RespuestaCenso.name, schema: RespuestaCensoSchema }])],
  controllers: [RespuestasCensoController],
  providers: [RespuestasCensoService],
})
export class RespuestasCensoModule {}
