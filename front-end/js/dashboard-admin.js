// Panel de Administración (RF-006 y RF-007)
// Muestra las métricas de los censos vigentes y permite pausar o reanudar un censo.
// Las métricas las calcula el servidor (GET /censos/metricas); API_URL y la sesión vienen de api.js.
// Solo el administrador general puede usar esta pantalla.


// 1. Selección de elementos del DOM
const cuerpoTablaCensos = document.getElementById("cuerpoTablaCensos");
const textoCifraCensosActivos = document.getElementById("cifraCensosActivos");
const textoDetalleCensosActivos = document.getElementById("detalleCensosActivos");
const textoCifraRespuestas = document.getElementById("cifraRespuestas");
const textoDetalleRespuestas = document.getElementById("detalleRespuestas");
const textoAnuncioEstado = document.getElementById("anuncioEstado");
const textoCifraFormularios = document.getElementById("cifraFormularios");
const textoDetalleFormularios = document.getElementById("detalleFormularios");
const textoCifraCentros = document.getElementById("cifraCentros");


// 2. Datos (vienen del servidor)
let censos = [];        // censos vigentes (todos menos los borradores), con sus días restantes y respuestas


// 3. Textos que dependen de los datos

// RF-007: los días restantes los calcula el servidor
function textoDiasRestantes(censo) {
    if (censo.estado === "cerrado") {
        return "Cerrado";
    }

    const dias = censo.diasRestantes;
    if (dias < 0) {
        return "Venció";
    } else if (dias === 0) {
        return "Cierra hoy";
    } else if (dias === 1) {
        return "1 día";
    }
    return dias + " días";
}

// El servidor guarda las fechas como "2026-12-10T00:00:00.000Z"; formatearFecha usa "2026-12-10"
function fechaCorta(fechaIso) {
    return fechaIso.slice(0, 10);
}


// 4. Métricas
function mostrarMetricas(metricas) {
    textoCifraCensosActivos.textContent = metricas.censosActivos;
    textoDetalleCensosActivos.textContent = metricas.cierranEstaSemana + " por cerrar esta semana";

    textoCifraRespuestas.textContent = metricas.respuestasRecibidas;
    textoDetalleRespuestas.textContent = metricas.porcentajeAvance + " % de avance en censos activos";

    textoCifraFormularios.textContent = metricas.formulariosCreados;
    textoDetalleFormularios.textContent = metricas.formulariosPublicados + " publicados";
    textoCifraCentros.textContent = metricas.centrosConCensoActivo;
}

// Pide las métricas al servidor y actualiza las tarjetas y la tabla
async function cargarMetricas() {
    try {
        const respuesta = await fetch(API_URL + "/censos/metricas", { headers: crearEncabezados(false) });
        const resultado = await respuesta.json();

        if (respuesta.ok === false) {
            mostrarErrorServidor(resultado);
            return;
        }

        censos = resultado.censos;
        mostrarMetricas(resultado);
        mostrarCensos();

    } catch (error) {
        mostrarErrorConexion();
        mostrarMensajeTabla("No se pudo conectar con el servidor.");
    }
}


// 5. Tabla de censos (elementos creados con JS)
function crearFilaCenso(censo) {
    const fila = document.createElement("tr");

    // Nombre: es el encabezado de la fila para los lectores de pantalla
    const celdaNombre = document.createElement("th");
    celdaNombre.scope = "row";
    celdaNombre.textContent = censo.nombre;

    const celdaEstado = document.createElement("td");
    celdaEstado.appendChild(crearBadgeEstado(censo.estado));

    const celdaApertura = document.createElement("td");
    celdaApertura.textContent = formatearFecha(fechaCorta(censo.fechaApertura));

    const celdaCierre = document.createElement("td");
    celdaCierre.textContent = formatearFecha(fechaCorta(censo.fechaCierre));

    const celdaDias = document.createElement("td");
    celdaDias.textContent = textoDiasRestantes(censo);

    const celdaRespuestas = document.createElement("td");
    // Formularios recibidos / formularios asignados (uno por cada centro y formulario que le aplica)
    celdaRespuestas.textContent = censo.respuestasRecibidas + " / " + censo.respuestasEsperadas;

    // Acciones: "Ver" lleva a la gestión de censos; "Pausar"/"Reanudar" cambia el estado
    const celdaAcciones = document.createElement("td");
    celdaAcciones.className = "text-end text-nowrap";

    const enlaceVer = document.createElement("a");
    // El id del censo viaja en la dirección: censo-listar.html abre directamente su configuración
    enlaceVer.href = "censo-listar.html?censo=" + censo._id;
    enlaceVer.className = "btn-enlace";
    enlaceVer.textContent = "Ver";
    enlaceVer.setAttribute("aria-label", "Ver " + censo.nombre);
    celdaAcciones.appendChild(enlaceVer);

    if (censo.estado !== "cerrado") {
        const btnEstado = document.createElement("button");
        btnEstado.type = "button";
        btnEstado.className = "btn-enlace ms-2";

        if (censo.estado === "abierto") {
            btnEstado.textContent = "Pausar";
            btnEstado.setAttribute("aria-label", "Pausar " + censo.nombre);
        } else {
            btnEstado.textContent = "Reanudar";
            btnEstado.setAttribute("aria-label", "Reanudar " + censo.nombre);
        }

        btnEstado.addEventListener("click", function () {
            cambiarEstadoCenso(censo);
        });
        celdaAcciones.appendChild(btnEstado);
    }

    fila.append(celdaNombre, celdaEstado, celdaApertura, celdaCierre, celdaDias, celdaRespuestas, celdaAcciones);
    return fila;
}

function mostrarCensos() {
    cuerpoTablaCensos.innerHTML = "";        // se borran las filas anteriores

    if (censos.length === 0) {
        mostrarMensajeTabla("No hay censos vigentes. Los censos en borrador se configuran en Gestionar censos.");
        return;
    }

    for (const censo of censos) {
        cuerpoTablaCensos.appendChild(crearFilaCenso(censo));
    }
}

// Muestra un mensaje en la tabla (sin censos o error de conexión)
function mostrarMensajeTabla(texto) {
    cuerpoTablaCensos.innerHTML = "";
    const fila = document.createElement("tr");
    const celda = document.createElement("td");
    celda.colSpan = 7;
    celda.className = "text-center texto-secundario";
    celda.textContent = texto;
    fila.appendChild(celda);
    cuerpoTablaCensos.appendChild(fila);
}


// 6. Control manual del censo (RF-006): PATCH /censos/:id/estado
function cambiarEstadoCenso(censo) {
    let estadoNuevo = "pausado";
    let accion = "pausar";

    if (censo.estado === "pausado") {
        estadoNuevo = "abierto";
        accion = "reanudar";
    }

    confirmarAccion(
        "¿Desea " + accion + " este censo?",
        censo.nombre + ". Los centros educativos verán el cambio de inmediato.",
        "Sí, " + accion
    ).then(async function (resultado) {
        if (resultado.isConfirmed === false) {
            return;
        }

        try {
            const respuesta = await fetch(API_URL + "/censos/" + censo._id + "/estado", {
                method: "PATCH",
                headers: crearEncabezados(true),
                body: JSON.stringify({ estado: estadoNuevo })
            });
            const datos = await respuesta.json();

            if (respuesta.ok === false) {
                mostrarErrorServidor(datos);     // 409: por ejemplo, la fecha de cierre ya pasó
                return;
            }

            await cargarMetricas();            // las cifras cambian con el estado
            textoAnuncioEstado.textContent = "El censo " + datos.nombre + " ahora está " + nombresEstados[datos.estado].toLowerCase() + ".";

        } catch (error) {
            mostrarErrorConexion();
        }
    });
}


// 7. Estado inicial: solo el administrador general puede usar esta pantalla
if (verificarSesion(["administrador_general"]) === true) {
    cargarMetricas();
}
