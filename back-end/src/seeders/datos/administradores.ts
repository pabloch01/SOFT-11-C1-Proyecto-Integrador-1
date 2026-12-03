// Primer administrador general (Jefatura de la DAE)
// Sin él, nadie podría entrar a registrar colaboradores, porque POST /colaboradores exige
// el token de un administrador. No tiene contraseña: entra con POST /auth/mep (RF-016).
// El correo es de ejemplo; puede cambiarse por el de la Jefatura.
export const ADMINISTRADORES = [
  {
    nombre: 'Jefatura DAE',
    correo: 'jefatura.dae@mep.go.cr',
    rol: 'administrador_general',
  },
];
