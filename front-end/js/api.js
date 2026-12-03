// Conexión con la API de SICEN
// Se carga ANTES del archivo propio de cada pantalla que usa el servidor.
// La dirección del servidor se define una sola vez, aquí.


// 1. Dirección del servidor
const API_URL = "http://localhost:3000";


// 2. Sesión (token JWT)
// El token se guarda en sessionStorage: se borra solo al cerrar la pestaña.
// Nunca se guarda la contraseña, solo el token que entrega el servidor.

// Pantalla de inicio de cada rol
const paginasInicioPorRol = {
    administrador_general: "dashboard-admin.html",
    tecnico: "dashboard-tecnico.html",
    director: "dashboard-director.html"
};

// Guarda lo que devuelve POST /auth/login o POST /auth/mep: { token, nombre, rol }
function guardarSesion(datos) {
    sessionStorage.setItem("sicenToken", datos.token);
    sessionStorage.setItem("sicenNombre", datos.nombre);
    sessionStorage.setItem("sicenRol", datos.rol);
}

function obtenerToken() {
    return sessionStorage.getItem("sicenToken");     // null si no hay sesión
}

function borrarSesion() {
    sessionStorage.removeItem("sicenToken");
    sessionStorage.removeItem("sicenNombre");
    sessionStorage.removeItem("sicenRol");
}

function cerrarSesion() {
    borrarSesion();
    window.location.href = "index.html";
}

// Revisa que haya sesión y que el rol pueda usar esta pantalla.
// Si no, vuelve al inicio. Devuelve true si se puede seguir.
// La protección real está en el servidor (guards); esto solo evita mostrar una pantalla vacía.
function verificarSesion(rolesPermitidos) {
    const rol = sessionStorage.getItem("sicenRol");
    if (obtenerToken() === null || rolesPermitidos.includes(rol) === false) {
        // replace: no deja esta pantalla en el historial (así "Atrás" no vuelve a ella)
        window.location.replace("index.html");
        return false;
    }
    return true;
}

// Iniciales para el avatar del encabezado: "María Fernanda Rojas" → "MR" (primera y última palabra)
function obtenerIniciales(nombre) {
    const palabras = nombre.trim().split(" ");
    let iniciales = palabras[0].charAt(0);
    if (palabras.length > 1) {
        iniciales = iniciales + palabras[palabras.length - 1].charAt(0);
    }
    return iniciales.toUpperCase();
}

// Encabezados de cada petición: el token y, si se envía un cuerpo, el tipo JSON
function crearEncabezados(conCuerpo) {
    const encabezados = { Authorization: "Bearer " + obtenerToken() };
    if (conCuerpo === true) {
        encabezados["Content-Type"] = "application/json";
    }
    return encabezados;
}


// 3. Mensajes de error del servidor y de conexión

// Muestra los mensajes que devuelve el servidor cuando rechaza una solicitud.
// El servidor responde { message, error, statusCode }; "message" puede ser
// un texto o una lista de textos (uno por cada regla que no se cumplió).
function mostrarErrorServidor(datos) {
    // 401 con una sesión abierta: el token venció o no es válido → volver a iniciar sesión
    if (datos.statusCode === 401 && obtenerToken() !== null) {
        return mostrarSesionVencida(datos.message);
    }

    let mensajes = ["El servidor no pudo procesar la solicitud."];
    if (Array.isArray(datos.message)) {
        mensajes = datos.message;
    } else if (typeof datos.message === "string") {
        mensajes = [datos.message];
    }

    const lista = document.createElement("ul");
    lista.className = "text-start mb-0";
    for (const mensaje of mensajes) {
        const item = document.createElement("li");
        item.textContent = mensaje;          // textContent: el texto nunca se interpreta como HTML
        lista.appendChild(item);
    }

    return Swal.fire({
        icon: "error",
        title: "El servidor rechazó la solicitud",
        html: lista,
        confirmButtonText: "Aceptar",
        buttonsStyling: false,
        customClass: estiloBotonesAlerta
    });
}

// Se usa en el catch: el servidor está apagado o no se pudo llegar a él
function mostrarErrorConexion() {
    return Swal.fire({
        icon: "error",
        title: "Sin conexión con el servidor",
        text: "No se pudo conectar con el servidor de SICEN. Verifique que esté encendido e intente de nuevo.",
        confirmButtonText: "Aceptar",
        buttonsStyling: false,
        customClass: estiloBotonesAlerta
    });
}

// La sesión venció: se avisa, se borra el token y se vuelve al inicio
function mostrarSesionVencida(mensaje) {
    return Swal.fire({
        icon: "warning",
        title: "Sesión vencida",
        text: mensaje,
        confirmButtonText: "Iniciar sesión",
        buttonsStyling: false,
        customClass: estiloBotonesAlerta
    }).then(cerrarSesion);
}


// 4. Peticiones con el token
// Las usan las pantallas que hacen varias consultas, para no repetir el mismo fetch en cada una.

// GET con el token. Devuelve los datos, o null si hubo un error (ya mostrado al usuario).
async function pedirAlServidor(ruta) {
    try {
        const respuesta = await fetch(API_URL + ruta, { headers: crearEncabezados(false) });
        const resultado = await respuesta.json();

        if (respuesta.ok === false) {
            mostrarErrorServidor(resultado);
            return null;
        }
        return resultado;

    } catch (error) {
        mostrarErrorConexion();
        return null;
    }
}

// POST o PATCH con el token. Devuelve los datos, o null si hubo un error (ya mostrado al usuario).
async function enviarAlServidor(metodo, ruta, datos) {
    try {
        const respuesta = await fetch(API_URL + ruta, {
            method: metodo,
            headers: crearEncabezados(true),
            body: JSON.stringify(datos)
        });
        const resultado = await respuesta.json();

        if (respuesta.ok === false) {
            mostrarErrorServidor(resultado);
            return null;
        }
        return resultado;

    } catch (error) {
        mostrarErrorConexion();
        return null;
    }
}


// 5. Enlace "Cerrar sesión" (en las pantallas que lo tienen con este id)
const enlaceCerrarSesion = document.getElementById("enlaceCerrarSesion");
if (enlaceCerrarSesion !== null) {
    enlaceCerrarSesion.addEventListener("click", function (evento) {
        evento.preventDefault();
        cerrarSesion();
    });
}


// 6. Botón "Atrás" del navegador
// Al volver con "Atrás", el navegador puede mostrar la página guardada en memoria
// sin ejecutar otra vez el JavaScript (y sin revisar la sesión). evento.persisted
// indica ese caso: se recarga la página para que vuelva a revisar la sesión.
window.addEventListener("pageshow", function (evento) {
    if (evento.persisted === true) {
        window.location.reload();
    }
});
