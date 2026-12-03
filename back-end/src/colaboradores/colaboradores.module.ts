import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Colaborador, ColaboradorSchema } from './schemas/colaborador.schema';
import { ColaboradoresService } from './colaboradores.service';
import { ColaboradoresController } from './colaboradores.controller';

@Module({
  // Registra el modelo para que el servicio lo pueda usar con @InjectModel
  imports: [MongooseModule.forFeature([{ name: Colaborador.name, schema: ColaboradorSchema }])],
  controllers: [ColaboradoresController],
  providers: [ColaboradoresService],
})
export class ColaboradoresModule {}
