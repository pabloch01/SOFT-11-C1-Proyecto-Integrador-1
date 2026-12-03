// Formularios censales (RF-001, RF-002 y RF-003)
// Lista los formularios creados y permite crear uno nuevo (desde cero o a partir de una plantilla),
// modificarlo o eliminarlo. Las preguntas se arman en pantalla; al guardar se envía el formulario
// completo al servidor (POST o PATCH /formularios). Las plantillas son los formularios ya creados.
// Un formulario incluido en un censo solo puede cambiar su nombre y su descripción.
// API_URL, la sesión y las peticiones vienen de api.js. Solo para el administrador general.


// 1. Selección de elementos del DOM

// Lista de formularios
const inputBuscarFormulario = document.getElementById("buscarFormulario");
const selectFiltroEstado = document.getElementById("filtroEstadoFormulario");
const btnNuevoFormulario = document.getElementById("btnNuevoFormulario");
const cuerpoTablaFormularios = document.getElementById("cuerpoTablaFormularios");
const textoResumenFormularios = document.getElementById("resumenFormularios");
const tituloConstructor = document.getElementById("tituloConstructor");
const avisoEnUso = document.getElementById("avisoEnUso");

// Datos generales
const formFormulario = document.getElementById("formFormulario");
const selectPlantilla = document.getElementById("plantilla");
const inputNombreFormulario = document.getElementById("nombreFormulario");
const selectEstadoFormulario = document.getElementById("estadoFormulario");
const inputDescripcionFormulario = document.getElementById("descripcionFormulario");
const grupoOfertas = document.getElementById("grupoOfertas");
const btnCancelar = document.getElementById("btnCancelar");
const btnGuardarFormulario = document.getElementById("btnGuardarFormulario");

// Lista de preguntas
const listaPreguntas = document.getElementById("listaPreguntas");
const textoCantidadPreguntas = document.getElementById("cantidadPreguntas");
const textoSinPreguntas = document.getElementById("sinPreguntas");
const divErrorPreguntas = document.getElementById("error-listaPreguntas");
const textoAnuncioPreguntas = document.getElementById("anuncioPreguntas");

// Nueva pregunta
const formPregunta = document.getElementById("formPregunta");
const tituloNuevaPregunta = document.getElementById("tituloNuevaPregunta");
const inputTextoPregunta = document.getElementById("textoPregunta");
const selectTipoRespuesta = document.getElementById("tipoRespuesta");
const contenedorOpciones = document.getElementById("contenedorOpciones");
const inputOpcionesPregunta = document.getElementById("opcionesPregunta");
const switchObligatoria = document.getElementById("preguntaObligatoria");
const btnAgregarPregunta = document.getElementById("btnAgregarPregunta");
const btnCancelarEdicion = document.getElementById("btnCancelarEdicion");


// 2. Datos y variables generales
const nombresTipos = {
    unica: "Selección única",
    multiple: "Selección múltiple",
    abierta: "Descripción abierta"
};

// Formularios creados (GET /formularios): se usan en la tabla y como plantillas
let formularios = [];
let formularioEnEdicion = null;  // formulario cargado desde la tabla (null = formulario nuevo)

const MINIMO_OPCIONES = 2;

let preguntas = [];             // preguntas del formulario que se está construyendo
let siguienteId = 1;            // id único para cada pregunta nueva
let idEnEdicion = null;         // id de la pregunta que se está editando (null = ninguna)
let plantillaActual = "";       // _id de la plantilla aplicada ("" = formulario en blanco)
let nombreAutocompletado = "";  // nombre que puso la plantilla (para saber si el usuario lo cambió)
let descripcionAutocompletada = "";


// 3. Lista de preguntas (elementos creados con JS)

function crearTarjetaPregunta(pregunta, numero) {
    const tarjeta = document.createElement("article");
    tarjeta.className = "tarjeta-pregunta aparecer";
    if (pregunta.id === idEnEdicion) {
        tarjeta.classList.add("en-edicion");
    }

    // Contenido: número, tipo, texto y opciones
    const contenido = document.createElement("div");
    contenido.className = "flex-grow-1";

    const encabezado = document.createElement("div");
    encabezado.className = "d-flex flex-wrap align-items-center gap-1";

    const numeroPregunta = document.createElement("h3");
    numeroPregunta.className = "numero-pregunta mb-0";
    numeroPregunta.textContent = "Pregunta " + numero;

    const badgeTipo = document.createElement("span");
    badgeTipo.className = "badge-estado badge-tipo";
    badgeTipo.textContent = nombresTipos[pregunta.tipo];

    encabezado.append(numeroPregunta, badgeTipo);

    if (pregunta.obligatoria) {
        const badgeObligatoria = document.createElement("span");
        badgeObligatoria.className = "badge-estado badge-rol";
        badgeObligatoria.textContent = "Obligatoria";
        encabezado.appendChild(badgeObligatoria);
    }

    const texto = document.createElement("p");
    texto.className = "texto-pregunta";
    texto.textContent = pregunta.texto;

    contenido.append(encabezado, texto);

    if (pregunta.tipo !== "abierta") {
        const opciones = document.createElement("p");
        opciones.className = "opciones-pregunta";
        opciones.textContent = "Opciones: " + pregunta.opciones.join(", ");
        contenido.appendChild(opciones);
    }

    // Acciones: editar y eliminar
    const acciones = document.createElement("div");
    acciones.className = "d-flex gap-1";

    const btnEditar = document.createElement("button");
    btnEditar.type = "button";
    btnEditar.className = "btn-icono";
    btnEditar.setAttribute("aria-label", "Editar pregunta " + numero);
    btnEditar.innerHTML = '<i class="fa-regular fa-pen-to-square" aria-hidden="true"></i>';
    btnEditar.addEventListener("click", function () {
        editarPregunta(pregunta.id);
    });

    const btnEliminar = document.createElement("button");
    btnEliminar.type = "button";
    btnEliminar.className = "btn-icono btn-icono-eliminar";
    btnEliminar.setAttribute("aria-label", "Eliminar pregunta " + numero);
    btnEliminar.innerHTML = '<i class="fa-regular fa-trash-can" aria-hidden="true"></i>';
    btnEliminar.addEventListener("click", function () {
        eliminarPregunta(pregunta.id);
    });

    acciones.append(btnEditar, btnEliminar);

    // Si el formulario está en un censo, sus preguntas no se pueden editar ni eliminar
    if (preguntasBloqueadas()) {
        tarjeta.appendChild(contenido);
    } else {
        tarjeta.append(contenido, acciones);
    }
    return tarjeta;
}

function mostrarPreguntas() {
    listaPreguntas.innerHTML = "";

    let numero = 1;
    for (const pregunta of preguntas) {
        listaPreguntas.appendChild(crearTarjetaPregunta(pregunta, numero));
        numero++;
    }

    textoCantidadPreguntas.textContent = preguntas.length;

    // El mensaje "Todavía no hay preguntas" solo se ve si la lista está vacía
    if (preguntas.length === 0) {
        textoSinPreguntas.classList.remove("d-none");
    } else {
        textoSinPreguntas.classList.add("d-none");
    }
}


// 4. Nueva pregunta: elementos que cambian con JS

// Las preguntas abiertas no llevan opciones: el campo se oculta y deja de ser obligatorio
function mostrarCampoOpciones() {
    if (selectTipoRespuesta.value === "abierta") {
        contenedorOpciones.classList.add("d-none");
        inputOpcionesPregunta.required = false;
        inputOpcionesPregunta.value = "";
        quitarMarca(inputOpcionesPregunta);
    } else {
        contenedorOpciones.classList.remove("d-none");
        inputOpcionesPregunta.required = true;
    }
}

// Convierte "Sí, No , ,Tal vez" en ["Sí", "No", "Tal vez"]
function obtenerOpciones() {
    const partes = inputOpcionesPregunta.value.split(",");
    const opciones = [];

    for (const parte of partes) {
        const opcion = parte.trim();
        if (opcion !== "") {
            opciones.push(opcion);
        }
    }
    return opciones;
}

function validarOpciones() {
    if (selectTipoRespuesta.value === "abierta") {
        return;
    }

    const opciones = obtenerOpciones();

    // Set guarda valores sin repetir: si su tamaño es menor, había opciones repetidas
    const opcionesSinRepetir = new Set();
    for (const opcion of opciones) {
        opcionesSinRepetir.add(opcion.toLowerCase());
    }

    if (opciones.length === 0) {
        marcarError(inputOpcionesPregunta, "Opciones de respuesta", "Escriba las opciones separadas por comas. Ej.: Sí, No.");
    } else if (opciones.length < MINIMO_OPCIONES) {
        marcarError(inputOpcionesPregunta, "Opciones de respuesta", "Agregue al menos " + MINIMO_OPCIONES + " opciones separadas por comas.");
    } else if (opcionesSinRepetir.size < opciones.length) {
        marcarError(inputOpcionesPregunta, "Opciones de respuesta", "Hay opciones repetidas. Deje cada opción una sola vez.");
    } else {
        marcarCorrecto(inputOpcionesPregunta);
    }
}

function validarPregunta() {
    listaErrores = [];

    validarLargo(inputTextoPregunta, "Texto de la pregunta", 5, "Escriba el texto de la pregunta.");
    validarSeleccion(selectTipoRespuesta, "Tipo de respuesta", "Seleccione el tipo de respuesta.");
    validarOpciones();

    return listaErrores.length === 0;
}

// Agrega una pregunta nueva o guarda los cambios de la que se está editando
function guardarPregunta(evento) {
    evento.preventDefault();

    if (validarPregunta() === false) {
        listaErrores[0].campo.focus();
        return;
    }

    const datosPregunta = {
        texto: inputTextoPregunta.value.trim(),
        tipo: selectTipoRespuesta.value,
        opciones: obtenerOpciones(),
        obligatoria: switchObligatoria.checked
    };

    if (idEnEdicion === null) {
        datosPregunta.id = siguienteId;
        siguienteId++;
        preguntas.push(datosPregunta);
        textoAnuncioPreguntas.textContent = "Se agregó la pregunta " + preguntas.length + ".";
    } else {
        // Se busca la pregunta editada y se reemplazan sus datos
        for (const pregunta of preguntas) {
            if (pregunta.id === idEnEdicion) {
                pregunta.texto = datosPregunta.texto;
                pregunta.tipo = datosPregunta.tipo;
                pregunta.opciones = datosPregunta.opciones;
                pregunta.obligatoria = datosPregunta.obligatoria;
            }
        }
        textoAnuncioPreguntas.textContent = "Se guardaron los cambios de la pregunta.";
    }

    limpiarFormularioPregunta();
    mostrarPreguntas();
    revalidar();
    inputTextoPregunta.focus();
}

// Carga una pregunta en el formulario para editarla (RF-002)
function editarPregunta(id) {
    let numero = 1;

    for (const pregunta of preguntas) {
        if (pregunta.id === id) {
            inputTextoPregunta.value = pregunta.texto;
            selectTipoRespuesta.value = pregunta.tipo;
            inputOpcionesPregunta.value = pregunta.opciones.join(", ");
            switchObligatoria.checked = pregunta.obligatoria;
            tituloNuevaPregunta.textContent = "Editar pregunta " + numero;
        }
        numero++;
    }

    idEnEdicion = id;
    limpiarValidacion(formPregunta);
    mostrarCampoOpciones();
    btnAgregarPregunta.innerHTML = '<i class="fa-solid fa-floppy-disk me-1" aria-hidden="true"></i> Guardar cambios';
    btnCancelarEdicion.classList.remove("d-none");
    mostrarPreguntas();
    inputTextoPregunta.focus();
}

function eliminarPregunta(id) {
    confirmarAccion("¿Eliminar esta pregunta?", "La pregunta se quitará del formulario.", "Sí, eliminar")
        .then(function (resultado) {
            if (resultado.isConfirmed) {
                // filter() crea una lista nueva sin la pregunta eliminada
                preguntas = preguntas.filter(function (pregunta) {
                    return pregunta.id !== id;
                });

                if (idEnEdicion === id) {
                    limpiarFormularioPregunta();
                }

                mostrarPreguntas();
                revalidar();
                textoAnuncioPreguntas.textContent = "Se eliminó la pregunta. Quedan " + preguntas.length + ".";
                inputTextoPregunta.focus();
            }
        });
}

function limpiarFormularioPregunta() {
    formPregunta.reset();
    limpiarValidacion(formPregunta);
    idEnEdicion = null;
    tituloNuevaPregunta.textContent = "Nueva pregunta";
    btnAgregarPregunta.innerHTML = '<i class="fa-solid fa-plus me-1" aria-hidden="true"></i> Agregar pregunta';
    btnCancelarEdicion.classList.add("d-none");
    mostrarCampoOpciones();
    mostrarPreguntas();
}


// 5. Lista de formularios (RF-002) y plantillas (RF-001)

// true si el formulario cargado ya está en un censo
function preguntasBloqueadas() {
    return formularioEnEdicion !== null && formularioEnEdicion.enUso === true;
}

function crearFilaFormulario(formulario) {
    const fila = document.createElement("tr");
    if (formularioEnEdicion !== null && formulario._id === formularioEnEdicion._id) {
        fila.classList.add("fila-seleccionada");
    }

    const celdaNombre = document.createElement("th");
    celdaNombre.scope = "row";
    celdaNombre.textContent = formulario.nombre;

    // Estado: "En uso en un censo" reemplaza a "Publicado", porque un censo solo incluye
    // formularios publicados. Si no está en uso, se muestra su estado (borrador o publicado).
    const celdaEstado = document.createElement("td");
    if (formulario.enUso) {
        const badgeEnUso = document.createElement("span");
        badgeEnUso.className = "badge-estado badge-en-uso";
        badgeEnUso.textContent = "En uso en un censo";
        celdaEstado.appendChild(badgeEnUso);
    } else {
        celdaEstado.appendChild(crearBadgeEstado(formulario.estado));
    }

    const celdaOfertas = document.createElement("td");
    celdaOfertas.textContent = formulario.ofertasAplicables.join(", ");

    const celdaPreguntas = document.createElement("td");
    celdaPreguntas.textContent = formulario.cantidadPreguntas;

    const celdaFecha = document.createElement("td");
    celdaFecha.textContent = formatearFecha(formulario.fechaCreacion.slice(0, 10));

    const celdaAcciones = document.createElement("td");
    celdaAcciones.className = "text-end text-nowrap";

    const btnGestionar = document.createElement("button");
    btnGestionar.type = "button";
    btnGestionar.className = "btn-enlace";
    btnGestionar.textContent = "Ver y editar";
    btnGestionar.setAttribute("aria-label", "Ver y editar " + formulario.nombre);
    btnGestionar.addEventListener("click", function () {
        editarFormulario(formulario._id, true);
    });
    celdaAcciones.appendChild(btnGestionar);

    // Un formulario en uso no se puede eliminar: el botón no se muestra
    if (formulario.enUso === false) {
        const btnEliminarFormulario = document.createElement("button");
        btnEliminarFormulario.type = "button";
        btnEliminarFormulario.className = "btn-enlace ms-2";
        btnEliminarFormulario.textContent = "Eliminar";
        btnEliminarFormulario.setAttribute("aria-label", "Eliminar " + formulario.nombre);
        btnEliminarFormulario.addEventListener("click", function () {
            eliminarFormulario(formulario);
        });
        celdaAcciones.appendChild(btnEliminarFormulario);
    }

    fila.append(celdaNombre, celdaEstado, celdaOfertas, celdaPreguntas, celdaFecha, celdaAcciones);
    return fila;
}

// Muestra un mensaje en la tabla (sin formularios, sin resultados o error)
function mostrarMensajeTabla(texto) {
    cuerpoTablaFormularios.innerHTML = "";
    const fila = document.createElement("tr");
    const celda = document.createElement("td");
    celda.colSpan = 6;
    celda.className = "text-center texto-secundario";
    celda.textContent = texto;
    fila.appendChild(celda);
    cuerpoTablaFormularios.appendChild(fila);
}

// Muestra los formularios que cumplen la búsqueda y el filtro de estado
function mostrarFormularios() {
    const textoBuscado = inputBuscarFormulario.value.trim().toLowerCase();
    const estadoFiltrado = selectFiltroEstado.value;
    let cantidadMostrada = 0;

    cuerpoTablaFormularios.innerHTML = "";

    for (const formulario of formularios) {
        const coincideTexto = formulario.nombre.toLowerCase().includes(textoBuscado);
        const coincideEstado = estadoFiltrado === "" || formulario.estado === estadoFiltrado;
        if (coincideTexto && coincideEstado) {
            cuerpoTablaFormularios.appendChild(crearFilaFormulario(formulario));
            cantidadMostrada++;
        }
    }

    if (formularios.length === 0) {
        mostrarMensajeTabla("Todavía no hay formularios. Cree el primero con el constructor de abajo.");
    } else if (cantidadMostrada === 0) {
        mostrarMensajeTabla("No hay formularios que coincidan con la búsqueda.");
    }

    textoResumenFormularios.textContent = cantidadMostrada + " de " + formularios.length + " formularios en este listado";
}

// Pide la lista al servidor (GET /formularios) y actualiza la tabla y el menú de plantillas
async function cargarFormularios() {
    const resultado = await pedirAlServidor("/formularios");
    if (resultado === null) {
        mostrarMensajeTabla("No se pudo cargar la lista de formularios.");
        return;
    }

    formularios = resultado;
    mostrarFormularios();

    // Menú "Crear a partir de": se deja la primera opción ("Formulario en blanco") y se agregan los formularios
    while (selectPlantilla.options.length > 1) {
        selectPlantilla.remove(1);
    }
    for (const formulario of formularios) {
        const opcion = document.createElement("option");
        opcion.value = formulario._id;
        opcion.textContent = "Plantilla: " + formulario.nombre;
        selectPlantilla.appendChild(opcion);
    }
    selectPlantilla.value = plantillaActual;
}

// Bloquea o desbloquea lo que no se puede cambiar en un formulario que está en un censo
function aplicarBloqueo() {
    const bloqueado = preguntasBloqueadas();

    selectEstadoFormulario.disabled = bloqueado;
    for (const casilla of grupoOfertas.querySelectorAll("input")) {
        casilla.disabled = bloqueado;
    }
    for (const campo of formPregunta.elements) {      // elements: todos los campos y botones del formulario
        campo.disabled = bloqueado;
    }

    if (bloqueado) {
        avisoEnUso.classList.remove("d-none");
    } else {
        avisoEnUso.classList.add("d-none");
    }
}

// Carga un formulario de la tabla en el constructor (GET /formularios/:id)
async function editarFormulario(id, enfocar) {
    const formulario = await pedirAlServidor("/formularios/" + id);
    if (formulario === null) {
        return;
    }

    formularioEnEdicion = formulario;
    seIntentoEnviar = false;
    limpiarValidacion(formFormulario);
    divErrorPreguntas.textContent = "";
    divErrorPreguntas.classList.remove("d-block");

    // La plantilla solo se usa para formularios nuevos
    plantillaActual = "";
    selectPlantilla.value = "";
    selectPlantilla.disabled = true;

    inputNombreFormulario.value = formulario.nombre;
    inputDescripcionFormulario.value = formulario.descripcion;
    selectEstadoFormulario.value = formulario.estado;
    for (const casilla of grupoOfertas.querySelectorAll("input")) {
        casilla.checked = formulario.ofertasAplicables.includes(casilla.value);
    }

    // En el servidor el campo se llama tipoRespuesta; en pantalla, tipo
    preguntas = [];
    for (const pregunta of formulario.preguntas) {
        preguntas.push({
            id: siguienteId,
            texto: pregunta.texto,
            tipo: pregunta.tipoRespuesta,
            opciones: pregunta.opciones.slice(),
            obligatoria: pregunta.obligatoria
        });
        siguienteId++;
    }

    tituloConstructor.textContent = "Editar formulario: " + formulario.nombre;
    btnGuardarFormulario.innerHTML = '<i class="fa-solid fa-floppy-disk me-1" aria-hidden="true"></i> Guardar cambios';
    aplicarBloqueo();
    limpiarFormularioPregunta();
    mostrarFormularios();

    if (enfocar) {
        tituloConstructor.focus();          // el título tiene tabindex="-1" para recibir el foco
    }
}

// Deja el constructor listo para un formulario nuevo
function nuevoFormulario() {
    reiniciarPantalla();
}

// RF-002: DELETE /formularios/:id, con confirmación
async function eliminarFormulario(formulario) {
    const confirmacion = await confirmarAccion("¿Eliminar este formulario?",
        "\"" + formulario.nombre + "\" se eliminará con sus preguntas. Esta acción no se puede deshacer.", "Sí, eliminar");
    if (confirmacion.isConfirmed === false) {
        return;
    }

    const resultado = await enviarAlServidor("DELETE", "/formularios/" + formulario._id);
    if (resultado === null) {
        return;                              // 409 si ya está en un censo: el mensaje ya se mostró
    }

    if (formularioEnEdicion !== null && formularioEnEdicion._id === formulario._id) {
        reiniciarPantalla();
    }
    await cargarFormularios();
    mostrarExito("Formulario eliminado", resultado.mensaje);
}

// clave = "" significa "Formulario en blanco"; si no, es el _id de la plantilla
function cargarPlantilla() {
    const clave = selectPlantilla.value;

    // Si ya hay preguntas, se pide confirmación antes de reemplazarlas o quitarlas
    if (preguntas.length > 0) {
        let titulo = "¿Reemplazar las preguntas?";
        let mensaje = "Las preguntas actuales se sustituirán por las de la plantilla.";
        let textoBoton = "Sí, reemplazar";

        if (clave === "") {
            titulo = "¿Comenzar un formulario en blanco?";
            mensaje = "Se quitarán las preguntas actuales del formulario.";
            textoBoton = "Sí, comenzar en blanco";
        }

        confirmarAccion(titulo, mensaje, textoBoton)
            .then(function (resultado) {
                if (resultado.isConfirmed) {
                    aplicarPlantilla(clave);
                } else {
                    // Se vuelve a mostrar la opción que sigue aplicada
                    selectPlantilla.value = plantillaActual;
                }
            });
    } else {
        aplicarPlantilla(clave);
    }
}

// Pide la plantilla completa (con sus preguntas) al servidor: GET /formularios/:id
// Devuelve el formulario, o null si no se pudo cargar.
async function obtenerPlantilla(id) {
    try {
        const respuesta = await fetch(API_URL + "/formularios/" + id, { headers: crearEncabezados(false) });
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

async function aplicarPlantilla(clave) {
    let plantilla = null;
    if (clave !== "") {
        plantilla = await obtenerPlantilla(clave);
        if (plantilla === null) {
            selectPlantilla.value = plantillaActual;     // se mantiene la opción anterior
            return;
        }
    }

    preguntas = [];
    let nuevoNombre = "";
    let nuevaDescripcion = "";

    if (plantilla !== null) {
        // Se copian las preguntas: el formulario nuevo no modifica la plantilla.
        // En el servidor el campo se llama tipoRespuesta; en pantalla, tipo.
        for (const preguntaPlantilla of plantilla.preguntas) {
            preguntas.push({
                id: siguienteId,
                texto: preguntaPlantilla.texto,
                tipo: preguntaPlantilla.tipoRespuesta,
                opciones: preguntaPlantilla.opciones.slice(),     // slice() copia el arreglo
                obligatoria: preguntaPlantilla.obligatoria
            });
            siguienteId++;
        }

        nuevoNombre = plantilla.nombre + " (copia)";
        nuevaDescripcion = plantilla.descripcion;
    }

    // El nombre y la descripción solo se cambian si están vacíos o si los puso la plantilla anterior.
    // Si el usuario los escribió o los editó, se respetan.
    const nombreActual = inputNombreFormulario.value.trim();
    if (nombreActual === "" || nombreActual === nombreAutocompletado) {
        inputNombreFormulario.value = nuevoNombre;
        nombreAutocompletado = nuevoNombre;
    }

    const descripcionActual = inputDescripcionFormulario.value.trim();
    if (descripcionActual === "" || descripcionActual === descripcionAutocompletada) {
        inputDescripcionFormulario.value = nuevaDescripcion;
        descripcionAutocompletada = nuevaDescripcion;
    }

    plantillaActual = clave;
    limpiarFormularioPregunta();
    revalidar();

    if (clave === "") {
        textoAnuncioPreguntas.textContent = "Se cambió a un formulario en blanco.";
    } else {
        textoAnuncioPreguntas.textContent = "Se cargaron " + preguntas.length + " preguntas de la plantilla.";
    }
}


// 6. Validación del formulario completo
function validarListaPreguntas() {
    if (preguntas.length === 0) {
        divErrorPreguntas.textContent = "Agregue al menos una pregunta al formulario.";
        divErrorPreguntas.classList.add("d-block");
        listaErrores.push({ campo: inputTextoPregunta, etiqueta: "Preguntas", mensaje: "Agregue al menos una pregunta." });
    } else {
        divErrorPreguntas.textContent = "";
        divErrorPreguntas.classList.remove("d-block");
    }
}

function validarFormulario() {
    listaErrores = [];

    validarLargo(inputNombreFormulario, "Nombre del formulario", 5, "Escriba el nombre del formulario.");
    validarSeleccion(selectEstadoFormulario, "Estado", "Seleccione el estado del formulario.");
    validarLargo(inputDescripcionFormulario, "Descripción", 15, "Escriba una descripción del formulario.");
    validarGrupo(grupoOfertas, "Ofertas educativas", 1, 4,
        "Marque al menos una oferta educativa a la que aplica el formulario.", "");
    validarListaPreguntas();

    return listaErrores.length === 0;
}

// Ofertas educativas marcadas en el grupo de casillas
function obtenerOfertasMarcadas() {
    const ofertas = [];
    const marcadas = grupoOfertas.querySelectorAll('input[type="checkbox"]:checked');
    for (const casilla of marcadas) {
        ofertas.push(casilla.value);
    }
    return ofertas;
}

// Arma los datos con los mismos nombres del DTO (CrearFormularioDto)
function armarDatosFormulario() {
    const preguntasParaEnviar = [];
    for (const pregunta of preguntas) {
        preguntasParaEnviar.push({
            texto: pregunta.texto,
            tipoRespuesta: pregunta.tipo,
            opciones: pregunta.opciones,
            obligatoria: pregunta.obligatoria
        });
    }

    return {
        nombre: inputNombreFormulario.value.trim(),
        descripcion: inputDescripcionFormulario.value.trim(),
        estado: selectEstadoFormulario.value,
        ofertasAplicables: obtenerOfertasMarcadas(),
        preguntas: preguntasParaEnviar
    };
}

// Envía el formulario al servidor: POST /formularios (nuevo) o PATCH /formularios/:id (existente).
// Si el formulario está en un censo, solo se envían el nombre y la descripción.
async function guardarFormulario(evento) {
    evento.preventDefault();
    seIntentoEnviar = true;

    if (validarFormulario() === false) {
        mostrarErrores();
        return;
    }

    btnGuardarFormulario.disabled = true;      // evita enviar dos veces el mismo formulario

    let datos = armarDatosFormulario();
    if (preguntasBloqueadas()) {
        datos = { nombre: datos.nombre, descripcion: datos.descripcion };
    }

    let resultado;
    if (formularioEnEdicion === null) {
        resultado = await enviarAlServidor("POST", "/formularios", datos);
    } else {
        resultado = await enviarAlServidor("PATCH", "/formularios/" + formularioEnEdicion._id, datos);
    }
    btnGuardarFormulario.disabled = false;

    if (resultado === null) {
        return;                                // el error ya se mostró
    }

    // El mensaje usa lo que devolvió el servidor
    await mostrarExito("Formulario guardado",
        "\"" + resultado.nombre + "\" se guardó con " + resultado.preguntas.length + " pregunta(s).");
    await cargarFormularios();                 // el formulario aparece en la tabla y como plantilla
    editarFormulario(resultado._id, false);    // queda cargado para seguir revisándolo
}

// Formulario nuevo: se limpia. Formulario existente: vuelve a los datos guardados.
function cancelarFormulario() {
    confirmarAccion("¿Descartar los cambios?", "Se perderán los datos y las preguntas que no ha guardado.", "Sí, descartar")
        .then(function (resultado) {
            if (resultado.isConfirmed === false) {
                return;
            }
            if (formularioEnEdicion === null) {
                reiniciarPantalla();
            } else {
                editarFormulario(formularioEnEdicion._id, true);
            }
        });
}

function reiniciarPantalla() {
    formularioEnEdicion = null;
    formFormulario.reset();
    limpiarValidacion(formFormulario);
    seIntentoEnviar = false;
    selectPlantilla.disabled = false;
    tituloConstructor.textContent = "Nuevo formulario";
    btnGuardarFormulario.innerHTML = '<i class="fa-solid fa-floppy-disk me-1" aria-hidden="true"></i> Guardar formulario';
    aplicarBloqueo();
    mostrarFormularios();
    preguntas = [];
    plantillaActual = "";
    nombreAutocompletado = "";
    descripcionAutocompletada = "";
    divErrorPreguntas.textContent = "";
    divErrorPreguntas.classList.remove("d-block");
    limpiarFormularioPregunta();
    inputNombreFormulario.focus();
}


// 7. Validación mientras se escribe (solo después del primer intento de guardar)
function revalidar() {
    if (seIntentoEnviar === true) {
        validarFormulario();
    }
}


// 8. Eventos
inputBuscarFormulario.addEventListener("input", mostrarFormularios);
selectFiltroEstado.addEventListener("change", mostrarFormularios);
btnNuevoFormulario.addEventListener("click", nuevoFormulario);

formFormulario.addEventListener("submit", guardarFormulario);
formFormulario.addEventListener("input", revalidar);
formFormulario.addEventListener("change", revalidar);
selectPlantilla.addEventListener("change", cargarPlantilla);
btnCancelar.addEventListener("click", cancelarFormulario);

formPregunta.addEventListener("submit", guardarPregunta);
selectTipoRespuesta.addEventListener("change", mostrarCampoOpciones);
btnCancelarEdicion.addEventListener("click", limpiarFormularioPregunta);


// 9. Estado inicial: solo el administrador general puede usar esta pantalla
if (verificarSesion(["administrador_general"]) === true) {
    mostrarCampoOpciones();
    mostrarPreguntas();
    cargarFormularios();
}
