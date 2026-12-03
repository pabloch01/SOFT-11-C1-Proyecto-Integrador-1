// Seeder: carga los datos iniciales en MongoDB Atlas (RF-015).
// Se ejecuta aparte del servidor, con: npm run seed
// Carga los centros educativos, el primer administrador general y los formularios plantilla.
// Se puede correr varias veces sin duplicar: cada centro se busca por su código presupuestario,
// cada administrador por su correo y cada formulario por su nombre. Los centros y administradores
// se actualizan; los formularios solo se crean si no existen. Así ningún _id cambia.
import { NestFactory } from '@nestjs/core';
import { getModelToken } from '@nestjs/mongoose';
import { setServers } from 'node:dns/promises';
import { Model } from 'mongoose';
import { AppModule } from '../app.module';
import { CentroEducativo } from '../centros-educativos/schemas/centro-educativo.schema';
import { CENTROS_EDUCATIVOS } from './datos/centros-educativos';
import { Colaborador } from '../colaboradores/schemas/colaborador.schema';
import { ADMINISTRADORES } from './datos/administradores';
import { Formulario } from '../formularios/schemas/formulario.schema';
import { FORMULARIOS } from './datos/formularios';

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
  const administradoresListos: string[] = [];
  for (const administrador of ADMINISTRADORES) {
    const guardado = await colaboradorModel.findOneAndUpdate({ correo: administrador.correo }, administrador, {
      upsert: true,
      runValidators: true,
      returnDocument: 'after',     // devuelve el documento ya guardado (para usar su _id)
    });
    administradoresListos.push(guardado._id.toString());
    console.log(`Administrador general listo: ${administrador.correo}`);
  }

  // Formularios plantilla, creados por el primer administrador.
  // Solo se crean si no existen: no se actualizan, para que sus preguntas conserven su _id
  // (las respuestas de los censos guardarán el _id de cada pregunta).
  const formularioModel = app.get<Model<Formulario>>(getModelToken(Formulario.name));
  let formulariosNuevos = 0;
  for (const formulario of FORMULARIOS) {
    const existe = await formularioModel.exists({ nombre: formulario.nombre });
    if (!existe) {
      await formularioModel.create({ ...formulario, creadoPor: administradoresListos[0] });
      formulariosNuevos++;
    }
  }
  console.log(`Formularios plantilla nuevos: ${formulariosNuevos} de ${FORMULARIOS.length}.`);
  await app.close();
}

sembrar().catch((error) => {
  console.error('No se pudieron cargar los datos:', error.message);
  process.exit(1);
});
