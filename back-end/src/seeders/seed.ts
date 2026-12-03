// Seeder: carga los datos iniciales en MongoDB Atlas (RF-015).
// Se ejecuta aparte del servidor, con: npm run seed
// Carga los centros educativos y el primer administrador general.
// Se puede correr varias veces sin duplicar: cada centro se busca por su código presupuestario
// y cada administrador por su correo; se actualiza y solo se crea si no existe. Así su _id no cambia.
import { NestFactory } from '@nestjs/core';
import { getModelToken } from '@nestjs/mongoose';
import { setServers } from 'node:dns/promises';
import { Model } from 'mongoose';
import { AppModule } from '../app.module';
import { CentroEducativo } from '../centros-educativos/schemas/centro-educativo.schema';
import { CENTROS_EDUCATIVOS } from './datos/centros-educativos';
import { Colaborador } from '../colaboradores/schemas/colaborador.schema';
import { ADMINISTRADORES } from './datos/administradores';

async function sembrar() {
  setServers(['1.1.1.1', '8.8.8.8']);      // igual que en main.ts, para encontrar Atlas

  // Contexto de la aplicación: carga los módulos y la conexión, pero no abre el puerto 3000
  const app = await NestFactory.createApplicationContext(AppModule, { logger: ['error', 'warn'] });
  const centroModel = app.get<Model<CentroEducativo>>(getModelToken(CentroEducativo.name));

  for (const centro of CENTROS_EDUCATIVOS) {
    await centroModel.findOneAndUpdate({ codigoPresupuestario: centro.codigoPresupuestario }, centro, {
      upsert: true,           // si no existe, lo crea
      runValidators: true,    // aplica las reglas del esquema
    });
  }

  const total = await centroModel.countDocuments();
  console.log(`Centros educativos cargados: ${CENTROS_EDUCATIVOS.length}. Total en la colección: ${total}.`);

  // Primer administrador general
  const colaboradorModel = app.get<Model<Colaborador>>(getModelToken(Colaborador.name));
  for (const administrador of ADMINISTRADORES) {
    await colaboradorModel.findOneAndUpdate({ correo: administrador.correo }, administrador, {
      upsert: true,
      runValidators: true,
    });
    console.log(`Administrador general listo: ${administrador.correo}`);
  }
  await app.close();
}

sembrar().catch((error) => {
  console.error('No se pudieron cargar los datos:', error.message);
  process.exit(1);
});
