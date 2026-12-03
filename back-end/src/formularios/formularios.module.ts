import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Formulario, FormularioSchema } from './schemas/formulario.schema';
import { FormulariosService } from './formularios.service';
import { FormulariosController } from './formularios.controller';
import { Censo, CensoSchema } from '../censos/schemas/censo.schema';

@Module({
  // Registra los modelos para que el servicio los pueda usar con @InjectModel.
  // Censo se usa para no eliminar ni alterar un formulario que ya está en un censo.
  imports: [
    MongooseModule.forFeature([
      { name: Formulario.name, schema: FormularioSchema },
      { name: Censo.name, schema: CensoSchema },
    ]),
  ],
  controllers: [FormulariosController],
  providers: [FormulariosService],
})
export class FormulariosModule {}
