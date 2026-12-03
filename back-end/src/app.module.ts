// Módulo raíz: reúne la configuración y los módulos de SICEN
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { ColaboradoresModule } from './colaboradores/colaboradores.module';
import { CentrosEducativosModule } from './centros-educativos/centros-educativos.module';
import { AuthModule } from './auth/auth.module';
import { FormulariosModule } from './formularios/formularios.module';
import { CensosModule } from './censos/censos.module';
import { RespuestasCensoModule } from './respuestas-censo/respuestas-censo.module';

@Module({
  imports: [
    // Lee las variables del archivo .env y las deja disponibles en toda la aplicación
    ConfigModule.forRoot({ isGlobal: true }),

    // Conexión a MongoDB Atlas.
    // forRootAsync espera a que ConfigModule cargue el .env antes de leer la variable.
    MongooseModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        uri: config.get<string>('MONGODB_URI'),
      }),
    }),

    ColaboradoresModule,

    CentrosEducativosModule,

    AuthModule,

    FormulariosModule,

    CensosModule,

    RespuestasCensoModule,

    // Cada módulo de SICEN (colaboradores, centros-educativos, formularios, censos...)
    // se agrega aquí automáticamente al generarlo con: nest g resource <nombre> --no-spec
  ],
})
export class AppModule {}
