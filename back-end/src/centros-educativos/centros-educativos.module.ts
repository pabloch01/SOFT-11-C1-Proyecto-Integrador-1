import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { CentroEducativo, CentroEducativoSchema } from './schemas/centro-educativo.schema';
import { CentrosEducativosService } from './centros-educativos.service';
import { CentrosEducativosController } from './centros-educativos.controller';
import { Colaborador, ColaboradorSchema } from '../colaboradores/schemas/colaborador.schema';

@Module({
  // Registra los modelos para que el servicio los pueda usar con @InjectModel.
  // Colaborador se usa para saber las zonas o los centros del usuario de la sesión.
  imports: [
    MongooseModule.forFeature([
      { name: CentroEducativo.name, schema: CentroEducativoSchema },
      { name: Colaborador.name, schema: ColaboradorSchema },
    ]),
  ],
  controllers: [CentrosEducativosController],
  providers: [CentrosEducativosService],
  // Se exporta el servicio para que el módulo de colaboradores pueda verificar los centros
  exports: [CentrosEducativosService],
})
export class CentrosEducativosModule {}
