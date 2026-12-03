import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Formulario, FormularioSchema } from './schemas/formulario.schema';
import { FormulariosService } from './formularios.service';
import { FormulariosController } from './formularios.controller';

@Module({
  // Registra el modelo para que el servicio lo pueda usar con @InjectModel
  imports: [MongooseModule.forFeature([{ name: Formulario.name, schema: FormularioSchema }])],
  controllers: [FormulariosController],
  providers: [FormulariosService],
})
export class FormulariosModule {}
