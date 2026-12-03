import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Censo, CensoSchema } from './schemas/censo.schema';
import { RespuestaCenso, RespuestaCensoSchema } from '../respuestas-censo/schemas/respuesta-censo.schema';
import { Formulario, FormularioSchema } from '../formularios/schemas/formulario.schema';
import { CentroEducativo, CentroEducativoSchema } from '../centros-educativos/schemas/centro-educativo.schema';
import { CensosService } from './censos.service';
import { CensosController } from './censos.controller';

@Module({
  // El censo se relaciona con formularios, centros y respuestas: se registran los cuatro modelos
  imports: [
    MongooseModule.forFeature([
      { name: Censo.name, schema: CensoSchema },
      { name: RespuestaCenso.name, schema: RespuestaCensoSchema },
      { name: Formulario.name, schema: FormularioSchema },
      { name: CentroEducativo.name, schema: CentroEducativoSchema },
    ]),
  ],
  controllers: [CensosController],
  providers: [CensosService],
})
export class CensosModule {}
