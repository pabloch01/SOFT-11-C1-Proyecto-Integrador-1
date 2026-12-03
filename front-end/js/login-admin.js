// Acceso de la Jefatura de la DAE (RF-016 / HU-016)
// La Jefatura no usa contraseña de SICEN: se valida que el correo sea @mep.go.cr
// y se "redirige" al sistema del MEP. La redirección se simula; el servidor
// (POST /auth/mep) revisa que el correo sea de un administrador general y devuelve el token.
// API_URL y las funciones de sesión vienen de api.js.


// 1. Selección de elementos del DOM
const formAccesoMep = document.getElementById("formAccesoMep");
const inputCorreoInstitucional = document.getElementById("correoInstitucional");


// 2. Validación
// regexCorreoMep viene de validaciones.js: solo acepta nombre@mep.go.cr
function validarFormulario() {
    listaErrores = [];     // se vacía la lista antes de validar otra vez

    validarConRegex(inputCorreoInstitucional, "Correo institucional", regexCorreoMep,
        "Escriba su correo institucional.",
        "El correo debe terminar en @mep.go.cr. Ej.: nombre.apellido@mep.go.cr.");

    return listaErrores.length === 0;
}


// 3. Envío del formulario
async function continuarAlMep(evento) {
    evento.preventDefault();               // evita que la página se recargue
    seIntentoEnviar = true;

    if (validarFormulario() === false) {
        inputCorreoInstitucional.focus();  // con un solo campo no hace falta un resumen
        return;
    }

    try {
        const respuesta = await fetch(API_URL + "/auth/mep", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ correo: inputCorreoInstitucional.value.trim().toLowerCase() })
        });
        const resultado = await respuesta.json();

        if (respuesta.ok === false) {
            mostrarErrorServidor(resultado);     // 401: no es un administrador general de SICEN
            return;
        }

        guardarSesion(resultado);

        // Simulación de la redirección al sistema del MEP
        await Swal.fire({
            icon: "info",
            title: "Redirigiendo al sistema del MEP",
            text: "En el sistema real, aquí se abriría la autenticación del MEP.",
            timer: 2000,
            timerProgressBar: true,
            showConfirmButton: false
        });
        window.location.href = paginasInicioPorRol[resultado.rol];

    } catch (error) {
        mostrarErrorConexion();
    }
}


// 4. Validación mientras se escribe (solo después del primer intento)
function revalidar() {
    if (seIntentoEnviar === true) {
        validarFormulario();
    }
}


// 5. Eventos
formAccesoMep.addEventListener("submit", continuarAlMep);
inputCorreoInstitucional.addEventListener("input", revalidar);


// 6. Estado inicial: entrar al acceso cierra cualquier sesión anterior
borrarSesion();
