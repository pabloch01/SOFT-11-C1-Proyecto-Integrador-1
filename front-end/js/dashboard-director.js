// Vista del Director del centro educativo (RF-009, RF-012, RF-013, RF-014 y RF-015)
// El director elige uno de sus centros, ve los formularios que le asignaron en los censos,
// completa cada uno con los datos precargados del centro y lo remite al técnico.
// Las preguntas se crean con JS a partir del formulario que envía el servidor.
// API_URL, la sesión y las peticiones vienen de api.js. Solo para directores.


// 1. Selección de elementos del DOM

// Encabezado y selección de centro
const textoNombreUsuario = document.getElementById("nombreUsuario");
const textoInicialesUsuario = document.getElementById("inicialesUsuario");
const textoCentroUsuario = document.getElementById("centroUsuario");
const selectCentro = document.getElementById("selectCentro");
const textoCantidadCentros = document.getElementById("textoCantidadCentros");
const contenedorTarjetas = document.getElementById("contenedorTarjetas");
const contenedorCentros = document.getElementById("contenedorCentros");

// Formulario censal
const tituloFormularioCensal = document.getElementById("tituloFormularioCensal");
const contenedorBadgeEstado = document.getElementById("badgeEstadoFormulario");
const contenedorProgreso = document.getElementById("barraProgreso");
const barraProgreso = document.querySelector("#barraProgreso .progress-bar");
const textoPorcentaje = document.getElementById("porcentajeProgreso");
const avisoSubsane = document.getElementById("avisoSubsane");
const textoMotivoSubsane = document.getElementById("textoMotivoSubsane");
const avisoSoloLectura = document.getElementById("avisoSoloLectura");
const textoSoloLectura = document.getElementById("textoSoloLectura");
const listaDatosCentro = document.getElementById("listaDatosCentro");

const formCensal = document.getElementById("formCensal");
const camposFormulario = document.getElementById("camposFormulario");
const contenedorPreguntas = document.getElementById("contenedorPreguntas");
const btnGuardarBorrador = document.getElementById("btnGuardarBorrador");
const btnRemitir = document.getElementById("btnRemitir");


// 2. Datos (vienen del servidor)
const MAXIMO_TEXTO_ABIERTO = 500;      // igual que en el servidor

const nombresTipoCentro = {
    preescolar: "Preescolar",
    diurno: "Diurno",
    nocturno: "Nocturno"
};

let centros = [];               // centros del director (GET /centros-educativos/asignados)
let asignados = [];             // formularios asignados al centro elegido (GET /respuestas-censo?centro=)
let centroActual = null;
let formularioActual = null;    // respuesta completa (GET /respuestas-censo/:id)


// 3. Utilidades

function buscarCentro(id) {
    for (const centro of centros) {
        if (centro._id === id) {
            return centro;
        }
    }
    return null;
}

// Un formulario remitido o aceptado ya no se puede modificar, ni uno de un censo que no está abierto
function esSoloLectura(respuesta) {
    return respuesta.estado === "en_revision" || respuesta.estado === "aceptado" ||
        respuesta.censo.estado !== "abierto";
}

// "María Fernanda Rojas" → "MR" (primera y última palabra)
function obtenerIniciales(nombre) {
    const palabras = nombre.trim().split(" ");
    let iniciales = palabras[0].charAt(0);
    if (palabras.length > 1) {
        iniciales = iniciales + palabras[palabras.length - 1].charAt(0);
    }
    return iniciales.toUpperCase();
}


// 4. Selector de centro y tarjetas de formularios (elementos creados con JS)
function llenarSelectCentros() {
    selectCentro.innerHTML = "";
    for (const centro of centros) {
        const opcion = document.createElement("option");
        opcion.value = centro._id;
        opcion.textContent = centro.nombre + " (código " + centro.codigoPresupuestario + ")";
        selectCentro.appendChild(opcion);
    }

    textoCantidadCentros.textContent = "Usted administra " + centros.length +
        " centro(s) educativo(s). Puede cambiar de centro en el selector para completar su respectiva carga.";
}

function crearTarjetaFormulario(asignado) {
    const columna = document.createElement("div");
    columna.className = "col-12 col-md-6 col-xl-4";

    const tarjeta = document.createElement("article");
    tarjeta.className = "tarjeta-censo aparecer";
    if (formularioActual !== null && asignado._id === formularioActual._id) {
        tarjeta.classList.add("activa");
    }

    const titulo = document.createElement("h3");
    titulo.textContent = asignado.censo.nombre;

    const nombreFormulario = document.createElement("p");
    nombreFormulario.className = "small texto-secundario mb-2";
    nombreFormulario.textContent = asignado.formulario.nombre;

    // Progreso del formulario (lo calcula el servidor)
    const idTexto = "progresoTarjeta" + asignado._id;

    const filaProgreso = document.createElement("div");
    filaProgreso.className = "d-flex justify-content-between small mb-1";
    filaProgreso.innerHTML = '<span id="' + idTexto + '">Progreso general</span><span aria-hidden="true">' + asignado.progreso + ' %</span>';

    const barra = document.createElement("div");
    barra.className = "progress";
    barra.setAttribute("role", "progressbar");
    barra.setAttribute("aria-labelledby", idTexto);
    barra.setAttribute("aria-valuemin", "0");
    barra.setAttribute("aria-valuemax", "100");
    barra.setAttribute("aria-valuenow", asignado.progreso);
    const relleno = document.createElement("div");
    relleno.className = "progress-bar";
    relleno.style.width = asignado.progreso + "%";
    barra.appendChild(relleno);

    // Pie: fecha de cierre y botón según el estado
    const pie = document.createElement("div");
    pie.className = "pie-tarjeta";

    const vence = document.createElement("span");
    vence.className = "small texto-secundario";
    vence.textContent = "Vence: " + formatearFecha(asignado.censo.fechaCierre.slice(0, 10));

    const boton = document.createElement("button");
    boton.type = "button";
    boton.className = "btn btn-sm";

    if (asignado.estado === "en_subsane") {
        boton.classList.add("btn-correccion");
        boton.textContent = "Ver observaciones";
    } else if (esSoloLectura(asignado)) {
        boton.classList.add("btn-outline-secondary");
        boton.textContent = "Ver formulario";
    } else {
        boton.classList.add("btn-primary");
        boton.textContent = "Completar";
    }
    boton.setAttribute("aria-label", boton.textContent + ": " + asignado.censo.nombre + ", " + asignado.formulario.nombre);
    boton.addEventListener("click", function () {
        cargarFormulario(asignado._id, true);
    });

    pie.append(vence, boton);
    tarjeta.append(crearBadgeEstado(asignado.estado), titulo, nombreFormulario, filaProgreso, barra, pie);
    columna.appendChild(tarjeta);
    return columna;
}

function mostrarTarjetas() {
    contenedorTarjetas.innerHTML = "";

    if (asignados.length === 0) {
        const mensaje = document.createElement("p");
        mensaje.className = "texto-secundario";
        mensaje.textContent = "Este centro no tiene formularios asignados en los censos vigentes.";
        contenedorTarjetas.appendChild(mensaje);
        return;
    }

    for (const asignado of asignados) {
        contenedorTarjetas.appendChild(crearTarjetaFormulario(asignado));
    }
}

// Pide al servidor los formularios asignados al centro elegido
async function cargarAsignados() {
    const resultado = await pedirAlServidor("/respuestas-censo?centro=" + centroActual._id);
    if (resultado === null) {
        return false;
    }
    asignados = resultado;
    return true;
}

async function cambiarCentro() {
    centroActual = buscarCentro(selectCentro.value);
    textoCentroUsuario.textContent = centroActual.nombre;
    mostrarDatosCentro(centroActual);

    if (await cargarAsignados() === false) {
        return;
    }

    if (asignados.length > 0) {
        await cargarFormulario(asignados[0]._id, false);
    } else {
        mostrarSinFormulario();
    }
}


// 5. Datos precargados del centro (RF-015)
function mostrarDatosCentro(centro) {
    const direccion = centro.direccion;
    const datos = [
        ["Nombre oficial", centro.nombre],
        ["Código presupuestario", centro.codigoPresupuestario],
        ["Tipo de centro", nombresTipoCentro[centro.tipoCentro]],
        ["Cantidad de estudiantes registrada", centro.cantidadEstudiantes],
        ["Dirección", direccion.provincia + ", " + direccion.canton + ", " + direccion.distrito],
        ["Teléfono", centro.telefono || "No registrado"],          // || usa el segundo valor si el primero está vacío
        ["Correo electrónico", centro.correo || "No registrado"],
        ["Oferta educativa", centro.ofertaEducativa.join(", ")]
    ];

    listaDatosCentro.innerHTML = "";

    for (const dato of datos) {
        const columna = document.createElement("div");
        columna.className = "col-12 col-sm-6 col-lg-3";

        const termino = document.createElement("dt");
        termino.textContent = dato[0];

        const valor = document.createElement("dd");
        valor.textContent = dato[1];

        columna.append(termino, valor);
        listaDatosCentro.appendChild(columna);
    }
}


// 6. Preguntas del formulario (elementos creados con JS según el tipo de respuesta)

// Busca lo que el director ya respondió en una pregunta ([] si no la ha respondido)
function valorGuardado(pregunta) {
    for (const respuesta of formularioActual.respuestas) {
        if (respuesta.preguntaId === pregunta._id) {
            return respuesta.valor;
        }
    }
    return [];
}

// Texto de la etiqueta: "1. ¿Pregunta? *"
function crearTextoPregunta(elemento, pregunta, numero) {
    elemento.textContent = numero + ". " + pregunta.texto + " ";
    if (pregunta.obligatoria) {
        const asterisco = document.createElement("span");
        asterisco.className = "obligatorio";
        asterisco.setAttribute("aria-hidden", "true");
        asterisco.textContent = "*";
        elemento.appendChild(asterisco);
    }
}

// Abierta: una caja de texto
function crearPreguntaAbierta(pregunta, numero) {
    const contenedor = document.createElement("div");
    contenedor.className = "mb-4";

    const idCampo = "pregunta-" + pregunta._id;

    const etiqueta = document.createElement("label");
    etiqueta.className = "form-label";
    etiqueta.htmlFor = idCampo;
    crearTextoPregunta(etiqueta, pregunta, numero);

    const campo = document.createElement("textarea");
    campo.className = "form-control";
    campo.id = idCampo;
    campo.rows = 2;
    campo.maxLength = MAXIMO_TEXTO_ABIERTO;
    campo.required = pregunta.obligatoria;
    campo.setAttribute("aria-describedby", "error-" + idCampo);
    campo.value = valorGuardado(pregunta).join("");

    const divError = document.createElement("div");
    divError.className = "invalid-feedback";
    divError.id = "error-" + idCampo;

    contenedor.append(etiqueta, campo, divError);
    return contenedor;
}

// Única (radios) o múltiple (casillas): un grupo con su leyenda
function crearPreguntaSeleccion(pregunta, numero) {
    const idGrupo = "grupo-" + pregunta._id;
    const guardado = valorGuardado(pregunta);

    const fieldset = document.createElement("fieldset");
    fieldset.className = "mb-4";
    fieldset.setAttribute("aria-describedby", "error-" + idGrupo);

    const leyenda = document.createElement("legend");
    leyenda.className = "form-label";
    crearTextoPregunta(leyenda, pregunta, numero);

    const grupo = document.createElement("div");
    grupo.className = "d-flex flex-wrap gap-3";
    grupo.id = idGrupo;

    pregunta.opciones.forEach(function (opcion, indice) {
        const contenedor = document.createElement("div");
        contenedor.className = "form-check";

        const casilla = document.createElement("input");
        casilla.className = "form-check-input";
        casilla.type = pregunta.tipoRespuesta === "unica" ? "radio" : "checkbox";
        casilla.name = idGrupo;
        casilla.id = idGrupo + "-" + indice;
        casilla.value = opcion;
        casilla.checked = guardado.includes(opcion);

        const etiqueta = document.createElement("label");
        etiqueta.className = "form-check-label";
        etiqueta.htmlFor = casilla.id;
        etiqueta.textContent = opcion;

        contenedor.append(casilla, etiqueta);
        grupo.appendChild(contenedor);
    });

    const divError = document.createElement("div");
    divError.className = "invalid-feedback";
    divError.id = "error-" + idGrupo;

    fieldset.append(leyenda, grupo, divError);
    return fieldset;
}

function mostrarPreguntas() {
    contenedorPreguntas.innerHTML = "";

    formularioActual.formulario.preguntas.forEach(function (pregunta, indice) {
        if (pregunta.tipoRespuesta === "abierta") {
            contenedorPreguntas.appendChild(crearPreguntaAbierta(pregunta, indice + 1));
        } else {
            contenedorPreguntas.appendChild(crearPreguntaSeleccion(pregunta, indice + 1));
        }
    });
}


// 7. Cargar el formulario seleccionado (GET /respuestas-censo/:id)
async function cargarFormulario(id, enfocar) {
    const respuesta = await pedirAlServidor("/respuestas-censo/" + id);
    if (respuesta === null) {
        return;
    }

    formularioActual = respuesta;
    seIntentoEnviar = false;
    limpiarValidacion(formCensal);

    tituloFormularioCensal.textContent = respuesta.censo.nombre + " — " + respuesta.formulario.nombre;
    contenedorBadgeEstado.innerHTML = "";
    contenedorBadgeEstado.appendChild(crearBadgeEstado(respuesta.estado));
    mostrarDatosCentro(respuesta.centroEducativo);
    mostrarPreguntas();

    // Observaciones del técnico (solo en subsane)
    if (respuesta.estado === "en_subsane") {
        textoMotivoSubsane.textContent = respuesta.motivoSubsane;
        avisoSubsane.classList.remove("d-none");
    } else {
        avisoSubsane.classList.add("d-none");
    }

    // Solo lectura: remitido, aceptado o censo que no está abierto
    const bloqueado = esSoloLectura(respuesta);
    camposFormulario.disabled = bloqueado;
    btnGuardarBorrador.disabled = bloqueado;
    btnRemitir.disabled = bloqueado;

    if (bloqueado) {
        if (respuesta.estado === "aceptado") {
            textoSoloLectura.textContent = "El técnico de la DAE aceptó este formulario. Ya no se puede modificar.";
        } else if (respuesta.estado === "en_revision") {
            textoSoloLectura.textContent = "Este formulario fue remitido y está en revisión por el técnico de la DAE.";
        } else if (respuesta.censo.estado === "pausado") {
            textoSoloLectura.textContent = "La DAE pausó este censo. Podrá continuar cuando se reanude.";
        } else {
            textoSoloLectura.textContent = "Este censo ya cerró. El formulario no se puede modificar.";
        }
        avisoSoloLectura.classList.remove("d-none");
    } else {
        avisoSoloLectura.classList.add("d-none");
    }

    actualizarProgreso();
    mostrarTarjetas();

    if (enfocar) {
        tituloFormularioCensal.focus();     // el título tiene tabindex="-1" para recibir el foco
    }
}

// Centro sin formularios asignados: el formulario queda vacío y bloqueado
function mostrarSinFormulario() {
    formularioActual = null;
    limpiarValidacion(formCensal);
    tituloFormularioCensal.textContent = "Formulario censal";
    contenedorBadgeEstado.innerHTML = "";
    contenedorPreguntas.innerHTML = "";
    avisoSubsane.classList.add("d-none");
    textoSoloLectura.textContent = "Este centro no tiene formularios asignados en los censos vigentes.";
    avisoSoloLectura.classList.remove("d-none");
    camposFormulario.disabled = true;
    btnGuardarBorrador.disabled = true;
    btnRemitir.disabled = true;
    barraProgreso.style.width = "0%";
    textoPorcentaje.textContent = "0 %";
    contenedorProgreso.setAttribute("aria-valuenow", 0);
    mostrarTarjetas();
}


// 8. Elementos que cambian con JS

// Lee lo que está marcado o escrito en cada pregunta, con los nombres del DTO
function obtenerRespuestas() {
    const respuestas = [];

    for (const pregunta of formularioActual.formulario.preguntas) {
        const valor = [];

        if (pregunta.tipoRespuesta === "abierta") {
            const texto = document.getElementById("pregunta-" + pregunta._id).value.trim();
            if (texto !== "") {
                valor.push(texto);
            }
        } else {
            const marcadas = document.querySelectorAll("#grupo-" + pregunta._id + " input:checked");
            for (const casilla of marcadas) {
                valor.push(casilla.value);
            }
        }

        respuestas.push({ preguntaId: pregunta._id, valor: valor });
    }
    return respuestas;
}

// Porcentaje de preguntas obligatorias con respuesta (si no hay obligatorias, de todas),
// igual que lo calcula el servidor
function calcularProgreso(respuestas) {
    const preguntas = formularioActual.formulario.preguntas;
    let base = preguntas.filter(function (pregunta) {
        return pregunta.obligatoria;
    });
    if (base.length === 0) {
        base = preguntas;
    }
    if (base.length === 0) {
        return 0;
    }

    let completas = 0;
    for (const pregunta of base) {
        for (const respuesta of respuestas) {
            if (respuesta.preguntaId === pregunta._id && respuesta.valor.length > 0) {
                completas++;
            }
        }
    }
    return Math.round(completas / base.length * 100);
}

function actualizarProgreso() {
    if (formularioActual === null) {
        return;
    }
    const porcentaje = calcularProgreso(obtenerRespuestas());

    barraProgreso.style.width = porcentaje + "%";
    textoPorcentaje.textContent = porcentaje + " %";
    contenedorProgreso.setAttribute("aria-valuenow", porcentaje);
}


// 9. Validación: las preguntas obligatorias deben tener respuesta (igual que en el servidor)

// Radios: debe haber uno marcado
function validarSeleccionUnica(grupo, etiqueta, mensaje) {
    const radios = grupo.querySelectorAll("input");
    const divError = document.getElementById("error-" + grupo.id);

    if (grupo.querySelector("input:checked") === null) {
        for (const radio of radios) {
            radio.classList.add("is-invalid");
        }
        divError.textContent = mensaje;
        divError.classList.add("d-block");
        listaErrores.push({ campo: radios[0], etiqueta: etiqueta, mensaje: mensaje });
    } else {
        for (const radio of radios) {
            radio.classList.remove("is-invalid");
        }
        divError.textContent = "";
        divError.classList.remove("d-block");
    }
}

function validarFormulario() {
    listaErrores = [];

    formularioActual.formulario.preguntas.forEach(function (pregunta, indice) {
        if (pregunta.obligatoria === false) {
            return;                               // las opcionales no se validan
        }

        const etiqueta = "Pregunta " + (indice + 1);
        if (pregunta.tipoRespuesta === "abierta") {
            validarLargo(document.getElementById("pregunta-" + pregunta._id), etiqueta, 1,
                "Responda la pregunta " + (indice + 1) + ".");
        } else if (pregunta.tipoRespuesta === "unica") {
            validarSeleccionUnica(document.getElementById("grupo-" + pregunta._id), etiqueta,
                "Seleccione una opción en la pregunta " + (indice + 1) + ".");
        } else {
            validarGrupo(document.getElementById("grupo-" + pregunta._id), etiqueta, 1, pregunta.opciones.length,
                "Marque al menos una opción en la pregunta " + (indice + 1) + ".", "");
        }
    });

    return listaErrores.length === 0;
}


// 10. Guardar borrador y remitir (RF-009)

// Vuelve a pedir la lista y el formulario para mostrar lo que quedó guardado
async function recargarDespuesDeGuardar(id) {
    await cargarAsignados();
    await cargarFormulario(id, false);
}

// PATCH /respuestas-censo/:id: el borrador no exige todas las respuestas
async function guardarBorrador() {
    btnGuardarBorrador.disabled = true;
    const resultado = await enviarAlServidor("PATCH", "/respuestas-censo/" + formularioActual._id,
        { respuestas: obtenerRespuestas() });
    btnGuardarBorrador.disabled = false;

    if (resultado === null) {
        return;                                   // el error ya se mostró
    }

    await recargarDespuesDeGuardar(resultado._id);
    mostrarExito("Borrador guardado", "Puede continuar con el formulario más tarde. Avance: " +
        resultado.progreso + " %.");
}

// Primero se guardan las respuestas (PATCH /:id) y luego se remite (PATCH /:id/enviar)
async function remitirFormulario(evento) {
    evento.preventDefault();
    seIntentoEnviar = true;

    if (validarFormulario() === false) {
        mostrarErrores();
        return;
    }

    const confirmacion = await confirmarAccion("¿Remitir el formulario?",
        "Se enviará al técnico de la DAE para su revisión y ya no podrá modificarlo.", "Sí, remitir");
    if (confirmacion.isConfirmed === false) {
        return;
    }

    btnRemitir.disabled = true;
    const id = formularioActual._id;
    let resultado = await enviarAlServidor("PATCH", "/respuestas-censo/" + id, { respuestas: obtenerRespuestas() });
    if (resultado !== null) {
        resultado = await enviarAlServidor("PATCH", "/respuestas-censo/" + id + "/enviar", {});
    }
    btnRemitir.disabled = false;

    await recargarDespuesDeGuardar(id);
    if (resultado !== null) {
        mostrarExito("Formulario remitido", "El técnico de la DAE revisará la información de " +
            resultado.centroEducativo.nombre + ".");
    }
}


// 11. Mis centros (elementos creados con JS)
function mostrarMisCentros() {
    contenedorCentros.innerHTML = "";

    for (const centro of centros) {
        const columna = document.createElement("div");
        columna.className = "col-12 col-md-6";

        const tarjeta = document.createElement("article");
        tarjeta.className = "panel h-100";

        const titulo = document.createElement("h3");
        titulo.className = "h5";
        titulo.textContent = centro.nombre;

        const detalle = document.createElement("p");
        detalle.className = "texto-secundario small mb-3";
        detalle.textContent = "Código " + centro.codigoPresupuestario + " · " + nombresTipoCentro[centro.tipoCentro] +
            " · " + centro.ofertaEducativa.join(", ");

        const boton = document.createElement("button");
        boton.type = "button";
        boton.className = "btn btn-outline-primary btn-sm";
        boton.textContent = "Ver censos de este centro";
        boton.setAttribute("aria-label", "Ver censos de " + centro.nombre);
        boton.addEventListener("click", function () {
            selectCentro.value = centro._id;
            cambiarCentro();
            selectCentro.focus();
        });

        tarjeta.append(titulo, detalle, boton);
        columna.appendChild(tarjeta);
        contenedorCentros.appendChild(columna);
    }
}


// 12. Validación mientras se escribe
function revalidar() {
    if (seIntentoEnviar === true) {
        validarFormulario();
    }
    actualizarProgreso();
}


// 13. Eventos
selectCentro.addEventListener("change", cambiarCentro);
btnGuardarBorrador.addEventListener("click", guardarBorrador);
formCensal.addEventListener("submit", remitirFormulario);
formCensal.addEventListener("input", revalidar);
formCensal.addEventListener("change", revalidar);


// 14. Estado inicial: solo los directores pueden usar esta pantalla
async function iniciar() {
    if (verificarSesion(["director"]) === false) {
        return;
    }

    // Nombre de la sesión en el encabezado
    const nombre = sessionStorage.getItem("sicenNombre");
    textoNombreUsuario.textContent = "Dir. " + nombre;
    textoInicialesUsuario.textContent = obtenerIniciales(nombre);

    // Centros del director (RF-014)
    const resultado = await pedirAlServidor("/centros-educativos/asignados");
    if (resultado === null) {
        return;
    }
    centros = resultado;

    if (centros.length === 0) {
        textoCantidadCentros.textContent = "Todavía no tiene centros educativos asignados. Comuníquese con la DAE.";
        mostrarSinFormulario();
        return;
    }

    llenarSelectCentros();
    mostrarMisCentros();
    cambiarCentro();
}

iniciar();
