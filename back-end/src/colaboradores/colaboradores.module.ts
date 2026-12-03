import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Colaborador, ColaboradorSchema } from './schemas/colaborador.schema';
import { ColaboradoresService } from './colaboradores.service';
import { ColaboradoresController } from './colaboradores.controller';
import { CentrosEducativosModule } from '../centros-educativos/centros-educativos.module';

@Module({
  imports: [
    // Registra el modelo para que el servicio lo pueda usar con @InjectModel
    MongooseModule.forFeature([{ name: Colaborador.name, schema: ColaboradorSchema }]),
    // Da acceso a CentrosEducativosService (relación con la colección CentroEducativo)
    CentrosEducativosModule,
  ],
  controllers: [ColaboradoresController],
  providers: [ColaboradoresService],
})
export class ColaboradoresModule {}
