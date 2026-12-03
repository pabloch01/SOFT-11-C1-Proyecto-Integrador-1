// Punto de entrada de la aplicación: crea el servidor de NestJS y lo pone a escuchar
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { setServers } from 'node:dns/promises';
import { AppModule } from './app.module';

async function bootstrap() {
  // Para el error querySrv ECONNREFUSED al conectarse a MongoDB Atlas.
  // Debe ejecutarse ANTES de crear la aplicación, porque ahí se abre la conexión.
  setServers(['1.1.1.1', '8.8.8.8']);

  const app = await NestFactory.create(AppModule);

  // Permite que el front-end (Live Server, puerto 5500) consulte la API (puerto 3000)
  app.enableCors();

  // Valida AUTOMÁTICAMENTE los datos que llegan, usando las reglas de los DTO.
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,            // elimina los campos que no están en el DTO
      forbidNonWhitelisted: true, // y responde 400 si alguien envía campos de más
      transform: true,            // convierte los datos a los tipos del DTO
    }),
  );

  const port = process.env.PORT ?? 3000;
  await app.listen(port);
  console.log('Servidor corriendo en http://localhost:' + port);
}

bootstrap();
