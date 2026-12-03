// Centros educativos precargados (RF-015)
// Son los mismos 9 centros de datos-ejemplo.js del front-end (nombre, provincia, cantón y oferta).
// Los códigos presupuestarios, distritos, cantidades, teléfonos y correos son ficticios, de ejemplo.
import { CentroEducativo } from '../../centros-educativos/schemas/centro-educativo.schema';

export const CENTROS_EDUCATIVOS: CentroEducativo[] = [
  {
    nombre: 'Liceo de Costa Rica',
    codigoPresupuestario: '4001',
    tipoCentro: 'diurno',
    ofertaEducativa: ['III Ciclo y Diversificada'],
    cantidadEstudiantes: 1850,
    direccion: { provincia: 'San José', canton: 'Central', distrito: 'Catedral' },
    telefono: '2222-0001',
    correo: 'liceo.costarica@mep.go.cr',
  },
  {
    nombre: 'Escuela Ermida Blanco González',
    codigoPresupuestario: '4002',
    tipoCentro: 'diurno',
    ofertaEducativa: ['I y II Ciclo'],
    cantidadEstudiantes: 620,
    direccion: { provincia: 'Cartago', canton: 'Central', distrito: 'Oriental' },
    telefono: '2551-0002',
  },
  {
    nombre: 'Liceo Experimental Bilingüe de Palmares',
    codigoPresupuestario: '4003',
    tipoCentro: 'diurno',
    ofertaEducativa: ['III Ciclo y Diversificada'],
    cantidadEstudiantes: 940,
    direccion: { provincia: 'Alajuela', canton: 'Palmares', distrito: 'Palmares' },
  },
  {
    nombre: 'Escuela República de Chile',
    codigoPresupuestario: '4004',
    tipoCentro: 'diurno',
    ofertaEducativa: ['Preescolar', 'I y II Ciclo'],
    cantidadEstudiantes: 480,
    direccion: { provincia: 'San José', canton: 'Central', distrito: 'Carmen' },
    telefono: '2222-0004',
  },
  {
    nombre: 'Escuela Buenaventura Corrales',
    codigoPresupuestario: '4005',
    tipoCentro: 'diurno',
    ofertaEducativa: ['I y II Ciclo'],
    cantidadEstudiantes: 710,
    direccion: { provincia: 'San José', canton: 'Central', distrito: 'Hospital' },
  },
  {
    nombre: 'CINDEA Santa Ana',
    codigoPresupuestario: '4006',
    tipoCentro: 'nocturno',
    ofertaEducativa: ['Educación de adultos'],
    cantidadEstudiantes: 350,
    direccion: { provincia: 'San José', canton: 'Santa Ana', distrito: 'Santa Ana' },
  },
  {
    nombre: 'Escuela La Paz',
    codigoPresupuestario: '4007',
    tipoCentro: 'diurno',
    ofertaEducativa: ['I y II Ciclo'],
    cantidadEstudiantes: 210,
    direccion: { provincia: 'Alajuela', canton: 'San Carlos', distrito: 'Quesada' },
  },
  {
    nombre: 'Liceo de Heredia',
    codigoPresupuestario: '4008',
    tipoCentro: 'diurno',
    ofertaEducativa: ['III Ciclo y Diversificada'],
    cantidadEstudiantes: 1500,
    direccion: { provincia: 'Heredia', canton: 'Central', distrito: 'Heredia' },
    telefono: '2260-0008',
  },
  {
    nombre: 'CINDEA Santo Domingo',
    codigoPresupuestario: '4009',
    tipoCentro: 'nocturno',
    ofertaEducativa: ['Educación de adultos'],
    cantidadEstudiantes: 300,
    direccion: { provincia: 'Heredia', canton: 'Santo Domingo', distrito: 'Santo Domingo' },
  },
];
