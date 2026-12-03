// Conexión con la API de SICEN
// Se carga ANTES del archivo propio de cada pantalla que usa el servidor.
// La dirección del servidor se define una sola vez, aquí.


// 1. Dirección del servidor
const API_URL = "http://localhost:3000";


// 2. Mensajes de error del servidor y de conexión

// Muestra los mensajes que devuelve el servidor cuando rechaza una solicitud.
// El servidor responde { message, error, statusCode }; "message" puede ser
// un texto o una lista de textos (uno por cada regla que no se cumplió).
function mostrarErrorServidor(datos) {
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
