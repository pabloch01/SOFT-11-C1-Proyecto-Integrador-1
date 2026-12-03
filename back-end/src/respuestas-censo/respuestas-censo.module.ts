import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { RespuestaCenso, RespuestaCensoSchema } from './schemas/respuesta-censo.schema';
import { Censo, CensoSchema } from '../censos/schemas/censo.schema';
import { Formulario, FormularioSchema } from '../formularios/schemas/formulario.schema';
import { CentroEducativo, CentroEducativoSchema } from '../centros-educativos/schemas/centro-educativo.schema';
import { Colaborador, ColaboradorSchema } from '../colaboradores/schemas/colaborador.schema';
import { RespuestasCensoService } from './respuestas-censo.service';
import { RespuestasCensoController } from './respuestas-censo.controller';

@Module({
  // La respuesta se relaciona con el censo, el formulario, el centro y el colaborador de la sesión
  imports: [
    MongooseModule.forFeature([
      { name: RespuestaCenso.name, schema: RespuestaCensoSchema },
      { name: Censo.name, schema: CensoSchema },
      { name: Formulario.name, schema: FormularioSchema },
      { name: CentroEducativo.name, schema: CentroEducativoSchema },
      { name: Colaborador.name, schema: ColaboradorSchema },
    ]),
  ],
  controllers: [RespuestasCensoController],
  providers: [RespuestasCensoService],
})
export class RespuestasCensoModule {}
