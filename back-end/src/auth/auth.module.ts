import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { JwtModule, JwtSignOptions } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { Colaborador, ColaboradorSchema } from '../colaboradores/schemas/colaborador.schema';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';

@Module({
  imports: [
    // auth no tiene schema propio: registra el modelo de colaboradores
    MongooseModule.forFeature([{ name: Colaborador.name, schema: ColaboradorSchema }]),

    // Configuración del JWT. global: true → JwtService queda disponible para JwtGuard
    // en todos los módulos (colaboradores, centros educativos...).
    JwtModule.registerAsync({
      global: true,
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const secreto = config.get<string>('JWT_SECRET');
        if (!secreto) {
          throw new Error('Falta JWT_SECRET en el archivo .env.');
        }
        return {
          secret: secreto,
          // Tiempo de vida del token, por ejemplo 8h
          signOptions: { expiresIn: (config.get<string>('JWT_EXPIRES_IN') ?? '8h') as JwtSignOptions['expiresIn'] },
        };
      },
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService],
})
export class AuthModule {}
