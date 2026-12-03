// Vista del Técnico de la DAE (RF-008, RF-010, RF-011 y RF-013)
// El técnico solo ve los centros de las provincias que le asignaron. Revisa los formularios
// remitidos y los acepta o los devuelve al centro con un motivo de corrección.
// API_URL, la sesión, las peticiones y obtenerIniciales vienen de api.js. Solo para técnicos.


// 1. Selección de elementos del DOM

// Encabezado
const textoNombreUsuario = document.getElementById("nombreUsuario");
const textoDetalleUsuario = document.getElementById("detalleUsuario");
const textoInicialesUsuario = document.getElementById("inicialesUsuario");

// Filtros y tabla
const selectFiltroEstado = document.getElementById("filtroEstado");
const selectFiltroCentro = document.getElementById("filtroCentro");
const selectFiltroCenso = document.getElementById("filtroCenso");
const inputBuscarCentro = document.getElementById("buscarCentro");
const cuerpoTablaRevision = document.getElementById("cuerpoTablaRevision");
const textoResumenRevision = document.getElementById("resumenRevision");

// Detalle y resolución
const tituloDetalle = document.getElementById("tituloDetalle");
const contenedorBadgeDetalle = document.getElementById("badgeEstadoDetalle");
const listaRespuestas = document.getElementById("listaRespuestas");
const formResolucion = document.getElementById("formResolucion");
const avisoResolucion = document.getElementById("avisoResolucion");
const textoAvisoResolucion = document.getElementById("textoAvisoResolucion");
const inputMotivoDevolucion = document.getElementById("motivoDevolucion");
const btnDevolver = document.getElementById("btnDevolver");
const btnAceptar = document.getElementById("btnAceptar");

// Centros asignados
const textoZonas = document.getElementById("textoZonas");
const listaCentros = document.getElementById("listaCentros");


// 2. Datos (vienen del servidor)
const MINIMO_MOTIVO = 20;      // igual que en el servidor (de 20 a 500 caracteres)

// El técnico solo trabaja con formularios que el director ya remitió
const ESTADOS_REMITIDOS = ["en_revision", "en_subsane", "aceptado"];

let zonasTecnico = [];          // provincias del técnico (GET /auth/perfil)
let centrosDelTecnico = [];     // centros de esas provincias (GET /centros-educativos/asignados)
let formulariosRemitidos = [];  // GET /respuestas-censo, sin los que todavía no se remiten
let formularioActual = null;    // formulario completo en revisión (GET /respuestas-censo/:id)


// 3. Centros de las zonas asignadas (RF-008)
function mostrarCentrosAsignados() {
    textoZonas.textContent = "Provincias asignadas: " + zonasTecnico.join(", ") +
        ". Solo se muestran los centros educativos de estas provincias.";

    listaCentros.innerHTML = "";
    for (const centro of centrosDelTecnico) {
        const item = document.createElement("li");

        const nombre = document.createElement("span");
        nombre.className = "fw-bold";
        nombre.textContent = centro.nombre;

        const ubicacion = document.createElement("span");
        ubicacion.className = "texto-secundario small";
        ubicacion.textContent = centro.direccion.provincia + ", " + centro.direccion.canton;

        item.append(nombre, ubicacion);
        listaCentros.appendChild(item);
    }

    if (centrosDelTecnico.length === 0) {
        const item = document.createElement("li");
        item.className = "texto-secundario";
        item.textContent = "No hay centros educativos registrados en sus provincias.";
        listaCentros.appendChild(item);
    }
}


// 4. Filtros (opciones creadas con JS)
function llenarFiltros() {
    for (const centro of centrosDelTecnico) {
        const opcion = document.createElement("option");
        opcion.value = centro._id;
        opcion.textContent = centro.nombre;
        selectFiltroCentro.appendChild(opcion);
    }

    // Censos sin repetir, a partir de los formularios remitidos
    const idsCensos = [];
    for (const formulario of formulariosRemitidos) {
        if (idsCensos.includes(formulario.censo._id) === false) {
            idsCensos.push(formulario.censo._id);

            const opcion = document.createElement("option");
            opcion.value = formulario.censo._id;
            opcion.textContent = formulario.censo.nombre;
            selectFiltroCenso.appendChild(opcion);
        }
    }
}

function cumpleFiltros(formulario) {
    const textoBuscado = inputBuscarCentro.value.trim().toLowerCase();

    const cumpleEstado = selectFiltroEstado.value === "" || formulario.estado === selectFiltroEstado.value;
    const cumpleCentro = selectFiltroCentro.value === "" || formulario.centroEducativo._id === selectFiltroCentro.value;
    const cumpleCenso = selectFiltroCenso.value === "" || formulario.censo._id === selectFiltroCenso.value;
    const cumpleTexto = formulario.centroEducativo.nombre.toLowerCase().includes(textoBuscado);

    return cumpleEstado && cumpleCentro && cumpleCenso && cumpleTexto;
}


// 5. Tabla de formularios (elementos creados con JS)
function crearFilaFormulario(formulario) {
    const fila = document.createElement("tr");
    if (formularioActual !== null && formulario._id === formularioActual._id) {
        fila.classList.add("fila-seleccionada");
    }

    const celdaCentro = document.createElement("th");
    celdaCentro.scope = "row";
    celdaCentro.textContent = formulario.centroEducativo.nombre;

    const celdaCenso = document.createElement("td");
    celdaCenso.textContent = formulario.censo.nombre;

    const celdaFormulario = document.createElement("td");
    celdaFormulario.textContent = formulario.formulario.nombre;

    const celdaEstado = document.createElement("td");
    celdaEstado.appendChild(crearBadgeEstado(formulario.estado));

    const celdaFecha = document.createElement("td");
    celdaFecha.textContent = formatearFecha(formulario.fechaEnvio.slice(0, 10));

    const celdaAccion = document.createElement("td");
    celdaAccion.className = "text-end";
    const btnRevisar = document.createElement("button");
    btnRevisar.type = "button";
    btnRevisar.className = "btn btn-sm btn-outline-primary";
    btnRevisar.textContent = "Revisar";
    btnRevisar.setAttribute("aria-label", "Revisar formulario de " + formulario.centroEducativo.nombre);
    btnRevisar.addEventListener("click", function () {
        cargarRevision(formulario._id, true);
    });
    celdaAccion.appendChild(btnRevisar);

    fila.append(celdaCentro, celdaCenso, celdaFormulario, celdaEstado, celdaFecha, celdaAccion);
    return fila;
}

// Muestra un mensaje en la tabla (sin formularios, sin resultados o error)
function mostrarMensajeTabla(texto) {
    cuerpoTablaRevision.innerHTML = "";
    const fila = document.createElement("tr");
    const celda = document.createElement("td");
    celda.colSpan = 6;
    celda.className = "text-center texto-secundario";
    celda.textContent = texto;
    fila.appendChild(celda);
    cuerpoTablaRevision.appendChild(fila);
}

function mostrarFormularios() {
    let cantidadMostrada = 0;

    cuerpoTablaRevision.innerHTML = "";

    for (const formulario of formulariosRemitidos) {
        if (cumpleFiltros(formulario)) {
            cuerpoTablaRevision.appendChild(crearFilaFormulario(formulario));
            cantidadMostrada++;
        }
    }

    if (formulariosRemitidos.length === 0) {
        mostrarMensajeTabla("Todavía no hay formularios remitidos por los centros de sus provincias.");
    } else if (cantidadMostrada === 0) {
        mostrarMensajeTabla("No hay formularios que coincidan con los filtros.");
    }

    textoResumenRevision.textContent = cantidadMostrada + " de " + formulariosRemitidos.length +
        " formularios de sus centros asignados";
}

// Pide al servidor los formularios de sus centros y deja solo los remitidos
async function cargarFormularios() {
    const resultado = await pedirAlServidor("/respuestas-censo");
    if (resultado === null) {
        mostrarMensajeTabla("No se pudo cargar la lista de formularios.");
        return false;
    }

    formulariosRemitidos = resultado.filter(function (formulario) {
        return ESTADOS_REMITIDOS.includes(formulario.estado);
    });

    // Los más recientes primero
    formulariosRemitidos.sort(function (a, b) {
        return b.fechaEnvio.localeCompare(a.fechaEnvio);
    });

    mostrarFormularios();
    return true;
}


// 6. Detalle de la revisión (GET /respuestas-censo/:id)

// Texto de una respuesta para mostrarla: "No respondida" si la pregunta quedó vacía
function textoRespuesta(formulario, pregunta) {
    for (const respuesta of formulario.respuestas) {
        if (respuesta.preguntaId === pregunta._id) {
            return respuesta.valor.join(", ");
        }
    }
    return "No respondida";
}

async function cargarRevision(id, enfocar) {
    const formulario = await pedirAlServidor("/respuestas-censo/" + id);
    if (formulario === null) {
        return;
    }
    formularioActual = formulario;

    tituloDetalle.textContent = "Revisión: " + formulario.censo.nombre + " — " + formulario.formulario.nombre +
        " — " + formulario.centroEducativo.nombre;
    contenedorBadgeDetalle.innerHTML = "";
    contenedorBadgeDetalle.appendChild(crearBadgeEstado(formulario.estado));

    // Respuestas declaradas, en el orden de las preguntas del formulario
    listaRespuestas.innerHTML = "";
    formulario.formulario.preguntas.forEach(function (pregunta, indice) {
        const item = document.createElement("li");

        const textoPregunta = document.createElement("p");
        textoPregunta.className = "pregunta-declarada";
        textoPregunta.textContent = (indice + 1) + ". " + pregunta.texto;

        const valor = document.createElement("p");
        valor.className = "respuesta-declarada";
        valor.textContent = textoRespuesta(formulario, pregunta);

        item.append(textoPregunta, valor);
        listaRespuestas.appendChild(item);
    });

    const declarado = document.createElement("li");
    declarado.className = "small texto-secundario";
    const director = formulario.completadoPor ? formulario.completadoPor.nombre : "el director";
    declarado.textContent = "Declarado por " + director + " el " + formatearFecha(formulario.fechaEnvio.slice(0, 10)) + ".";
    listaRespuestas.appendChild(declarado);

    // Solo los formularios "En revisión" de un censo que no está cerrado se pueden aceptar o devolver
    seIntentoEnviar = false;
    limpiarValidacion(formResolucion);
    inputMotivoDevolucion.value = formulario.estado === "en_subsane" ? formulario.motivoSubsane : "";

    const censoCerrado = formulario.censo.estado === "cerrado";
    const puedeResolver = formulario.estado === "en_revision" && censoCerrado === false;
    inputMotivoDevolucion.disabled = puedeResolver === false;
    btnDevolver.disabled = puedeResolver === false;
    btnAceptar.disabled = puedeResolver === false;

    if (formulario.estado === "aceptado") {
        textoAvisoResolucion.textContent = "Este formulario ya fue aceptado. No admite cambios.";
        avisoResolucion.classList.remove("d-none");
    } else if (formulario.estado === "en_subsane") {
        textoAvisoResolucion.textContent = "Se devolvió al centro para corrección. Podrá revisarlo otra vez cuando el director lo vuelva a remitir.";
        avisoResolucion.classList.remove("d-none");
    } else if (censoCerrado) {
        textoAvisoResolucion.textContent = "El censo está cerrado: ya no se pueden revisar sus formularios.";
        avisoResolucion.classList.remove("d-none");
    } else {
        avisoResolucion.classList.add("d-none");
    }

    mostrarFormularios();

    if (enfocar) {
        tituloDetalle.focus();     // el título tiene tabindex="-1" para recibir el foco
    }
}

// Sin formularios remitidos: el detalle queda vacío y bloqueado
function mostrarSinRevision() {
    formularioActual = null;
    tituloDetalle.textContent = "Revisión";
    contenedorBadgeDetalle.innerHTML = "";
    listaRespuestas.innerHTML = "";
    inputMotivoDevolucion.value = "";
    inputMotivoDevolucion.disabled = true;
    btnDevolver.disabled = true;
    btnAceptar.disabled = true;
    textoAvisoResolucion.textContent = "Seleccione un formulario remitido para revisarlo.";
    avisoResolucion.classList.remove("d-none");
}


// 7. Resolución técnica
// El motivo solo es obligatorio al devolver (RF-010)
function validarMotivo() {
    listaErrores = [];
    validarLargo(inputMotivoDevolucion, "Motivo de devolución", MINIMO_MOTIVO,
        "Para devolver el formulario, explique qué debe corregir el centro educativo.");
    return listaErrores.length === 0;
}

// Después de resolver, se actualizan la tabla y el detalle
async function recargarDespuesDeResolver(id) {
    await cargarFormularios();
    await cargarRevision(id, false);
}

// PATCH /respuestas-censo/:id/devolver
async function devolverFormulario() {
    seIntentoEnviar = true;

    if (validarMotivo() === false) {
        inputMotivoDevolucion.focus();
        return;
    }

    const confirmacion = await confirmarAccion("¿Devolver para corrección?",
        "El centro educativo recibirá el motivo y el formulario pasará a En subsane.", "Sí, devolver");
    if (confirmacion.isConfirmed === false) {
        return;
    }

    const id = formularioActual._id;
    const resultado = await enviarAlServidor("PATCH", "/respuestas-censo/" + id + "/devolver",
        { motivoSubsane: inputMotivoDevolucion.value.trim() });
    if (resultado === null) {
        return;                                // el error ya se mostró
    }

    await recargarDespuesDeResolver(id);
    mostrarExito("Formulario devuelto", resultado.centroEducativo.nombre + " verá el motivo de la devolución.");
}

// PATCH /respuestas-censo/:id/aceptar
async function aceptarFormulario() {
    const confirmacion = await confirmarAccion("¿Aceptar el formulario?",
        "Una vez aceptado, el centro educativo ya no podrá modificarlo.", "Sí, aceptar");
    if (confirmacion.isConfirmed === false) {
        return;
    }

    const id = formularioActual._id;
    const resultado = await enviarAlServidor("PATCH", "/respuestas-censo/" + id + "/aceptar", {});
    if (resultado === null) {
        return;
    }

    await recargarDespuesDeResolver(id);
    mostrarExito("Formulario aceptado", "Se concluyó la revisión del formulario de " + resultado.centroEducativo.nombre + ".");
}

// Después de intentar devolver, el mensaje se actualiza mientras se escribe
function revalidar() {
    if (seIntentoEnviar === true) {
        validarMotivo();
    }
}


// 8. Eventos
selectFiltroEstado.addEventListener("change", mostrarFormularios);
selectFiltroCentro.addEventListener("change", mostrarFormularios);
selectFiltroCenso.addEventListener("change", mostrarFormularios);
inputBuscarCentro.addEventListener("input", mostrarFormularios);
btnDevolver.addEventListener("click", devolverFormulario);
btnAceptar.addEventListener("click", aceptarFormulario);
inputMotivoDevolucion.addEventListener("input", revalidar);

// Menú lateral: marca la sección elegida y, en celular, cierra el panel deslizable
const enlacesMenu = document.querySelectorAll('.menu-lateral a[href^="#"]');
for (const enlace of enlacesMenu) {
    enlace.addEventListener("click", function () {
        for (const otroEnlace of enlacesMenu) {
            otroEnlace.removeAttribute("aria-current");
        }
        enlace.setAttribute("aria-current", "page");

        const menuLateral = bootstrap.Offcanvas.getInstance(document.getElementById("barraLateral"));
        if (menuLateral !== null) {
            menuLateral.hide();
        }
    });
}


// 9. Estado inicial: solo los técnicos pueden usar esta pantalla
async function iniciar() {
    if (verificarSesion(["tecnico"]) === false) {
        return;
    }

    // Perfil: nombre y provincias del técnico (RF-008)
    const perfil = await pedirAlServidor("/auth/perfil");
    if (perfil === null) {
        return;
    }
    zonasTecnico = perfil.zonas;
    textoNombreUsuario.textContent = perfil.nombre;
    textoDetalleUsuario.textContent = "Técnico de la DAE — " + zonasTecnico.join(", ");
    textoInicialesUsuario.textContent = obtenerIniciales(perfil.nombre);

    // Centros de sus provincias
    const centros = await pedirAlServidor("/centros-educativos/asignados");
    if (centros === null) {
        return;
    }
    centrosDelTecnico = centros;
    mostrarCentrosAsignados();

    if (await cargarFormularios() === false) {
        return;
    }
    llenarFiltros();

    if (formulariosRemitidos.length > 0) {
        cargarRevision(formulariosRemitidos[0]._id, false);
    } else {
        mostrarSinRevision();
    }
}

iniciar();
