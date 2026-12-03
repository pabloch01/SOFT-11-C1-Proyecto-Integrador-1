// Validadores propios para los DTO.
// Las reglas de class-validator para arreglos (ArrayUnique, ArrayMaxSize) también fallan
// cuando el campo NO se envía, y producen mensajes que no tienen sentido en ese caso
// ("Hay provincias repetidas." sin haber enviado provincias).
// Estas versiones solo revisan el arreglo cuando llega; si no llega, lo reportan las demás reglas.
import { ValidateBy, ValidationOptions } from 'class-validator';

// El arreglo no tiene valores repetidos.
// Se compara sin espacios a los lados y sin distinguir mayúsculas: "Sí" y " sí" cuentan como repetidos
// (igual que en el front-end).
export function SinRepetidos(opciones?: ValidationOptions) {
  return ValidateBy(
    {
      name: 'sinRepetidos',
      validator: {
        validate: (valor: unknown) =>
          !Array.isArray(valor) ||
          new Set(valor.map((elemento) => String(elemento).trim().toLowerCase())).size === valor.length,
      },
    },
    opciones,
  );
}

// El arreglo tiene como máximo "maximo" elementos
export function MaximoElementos(maximo: number, opciones?: ValidationOptions) {
  return ValidateBy(
    {
      name: 'maximoElementos',
      constraints: [maximo],
      validator: {
        validate: (valor: unknown) => !Array.isArray(valor) || valor.length <= maximo,
      },
    },
    opciones,
  );
}
