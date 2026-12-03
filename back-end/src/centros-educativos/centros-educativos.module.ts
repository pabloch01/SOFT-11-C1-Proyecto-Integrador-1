import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { CentroEducativo, CentroEducativoSchema } from './schemas/centro-educativo.schema';
import { CentrosEducativosService } from './centros-educativos.service';
import { CentrosEducativosController } from './centros-educativos.controller';

@Module({
  // Registra el modelo para que el servicio lo pueda usar con @InjectModel
  imports: [MongooseModule.forFeature([{ name: CentroEducativo.name, schema: CentroEducativoSchema }])],
  controllers: [CentrosEducativosController],
  providers: [CentrosEducativosService],
  // Se exporta el servicio para que el módulo de colaboradores pueda verificar los centros
  exports: [CentrosEducativosService],
})
export class CentrosEducativosModule {}
