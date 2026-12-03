// Formularios precargados que sirven como plantillas en "Crear a partir de" (RF-001).
// Son las 2 plantillas que antes estaban escritas en formulario-registrar.js.
// creadoPor lo agrega el seeder: es el administrador general inicial.
export const FORMULARIOS = [
  {
    nombre: 'Censo Matrícula Inicial',
    descripcion: 'Instrumento para capturar el estado general de la matrícula al inicio del curso lectivo.',
    estado: 'publicado',
    ofertasAplicables: ['Preescolar', 'I y II Ciclo', 'III Ciclo y Diversificada'],
    preguntas: [
      { texto: '¿Cuántos estudiantes están matriculados en el curso lectivo actual?', tipoRespuesta: 'abierta', opciones: [], obligatoria: true },
      { texto: '¿Cuáles niveles educativos ofrece el centro?', tipoRespuesta: 'multiple', opciones: ['Preescolar', 'I y II Ciclo', 'III Ciclo'], obligatoria: true },
      { texto: '¿El centro cuenta con acceso a internet?', tipoRespuesta: 'unica', opciones: ['Sí', 'No'], obligatoria: true },
      { texto: 'Observaciones generales de la matrícula', tipoRespuesta: 'abierta', opciones: [], obligatoria: false },
    ],
  },
  {
    nombre: 'Infraestructura Física Escolar',
    descripcion: 'Instrumento para conocer el estado de las instalaciones físicas del centro educativo.',
    estado: 'publicado',
    ofertasAplicables: ['Preescolar', 'I y II Ciclo', 'III Ciclo y Diversificada', 'Educación de adultos'],
    preguntas: [
      { texto: '¿Cuál es el estado general de las aulas?', tipoRespuesta: 'unica', opciones: ['Bueno', 'Regular', 'Malo'], obligatoria: true },
      { texto: '¿Con cuáles espacios cuenta el centro?', tipoRespuesta: 'multiple', opciones: ['Comedor', 'Biblioteca', 'Laboratorio', 'Gimnasio'], obligatoria: true },
      { texto: 'Describa las condiciones de infraestructura del centro', tipoRespuesta: 'abierta', opciones: [], obligatoria: false },
    ],
  },
];
