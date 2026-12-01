window.onload = function () {
    comprobarSesion();                                               // Lo primero: ¿quién está logueado?
};

function comprobarSesion() {
    var url  = '../../BackEnd/sw/auth_sw.php';
    var data = { action: 'sesion' };

    fetch(url, {
        method: 'POST',
        body: JSON.stringify(data),
        headers: { 'Content-Type': 'application/json' }
    })
    .then(function (res) { return res.json(); })
    .then(function (response) {
        if (!response.success || response.data[0].rol != 'Mecanico') {  // Sin sesión, o no es Mecánico
            window.location.href = 'login.html';
            return;
        }
        document.getElementById('nombreUsuario').innerHTML = response.data[0].nombre;
        cargarCitas();                                               // Con la sesión OK, su hoja de trabajo
    })
    .catch(function (error) {
        console.error('Error:', error);
    });
}

function logout() {
    var url  = '../../BackEnd/sw/auth_sw.php';
    var data = { action: 'logout' };

    fetch(url, {
        method: 'POST',
        body: JSON.stringify(data),
        headers: { 'Content-Type': 'application/json' }
    })
    .then(function (res) { return res.json(); })
    .then(function () {
        window.location.href = 'login.html';
    });
}

var citas   = [];                                                    // Para ver el detalle sin otro fetch
var ESTADOS = ['Pendiente', 'Asignada', 'En reparacion', 'Finalizada'];   // Como en la BD
var TEXTOS  = ['Pendiente', 'Asignada', 'En reparación', 'Finalizada'];   // Como se ven
var CLASES  = ['pendiente', 'asignada', 'reparacion', 'finalizada'];      // Color del cuadradito

function cargarCitas() {
    var url  = '../../BackEnd/sw/cita_sw.php';
    var data = { action: 'get' };                                    // Sin id: el servidor filtra por SU id_mecanico

    fetch(url, {
        method: 'POST',
        body: JSON.stringify(data),
        headers: { 'Content-Type': 'application/json' }
    })
    .then(function (res) { return res.json(); })
    .then(function (response) {
        if (!response.success) {
            document.getElementById('listaCitas').innerHTML = '<p class="msg error">' + response.msg + '</p>';
            return;
        }
        citas = response.data;
        pintarCitas();                                               // Pinta solo la página actual
    })
    .catch(function (error) {
        console.error('Error:', error);
    });
}

var POR_PAGINA  = 5;                                                 // Tarjetas que se ven en cada página
var paginaCitas = 1;                                                 // Página en la que está la lista

function pintarCitas() {                                             // Pinta la página actual con el array ya guardado (sin fetch)
    var lista = document.getElementById('listaCitas');
    lista.innerHTML = '';

    var totalPaginas = Math.ceil(citas.length / POR_PAGINA);         // Ej.: 12 / 5 = 2,4 → redondea arriba a 3
    if (totalPaginas == 0) totalPaginas = 1;                         // Sin citas seguimos en "página 1 de 1"
    if (paginaCitas > totalPaginas) paginaCitas = totalPaginas;

    var inicio = (paginaCitas - 1) * POR_PAGINA;                     // Página 2 → empieza en la posición 5
    var fin    = Math.min(inicio + POR_PAGINA, citas.length);        // Sin pasarse del final del array

    if (citas.length == 0) {
        lista.innerHTML = '<p>No tienes reparaciones asignadas.</p>';
    }
    for (var i = inicio; i < fin; i++) {                             // Solo las tarjetas de esta página
        var c   = citas[i];
        var pos = ESTADOS.indexOf(c.estado);
        lista.innerHTML +=
            '<div class="tarjeta" id="tarjeta' + c.id_cita + '" onclick="verCita(' + c.id_cita + ')">' +
                '<div class="info">' +
                    '<span class="placa">' + c.matricula + '</span>' +
                    '<div>' +
                        '<strong>' + c.marca + ' ' + c.modelo + '</strong>' +
                        '<p class="detalle">' + c.descripcion + '</p>' +
                    '</div>' +
                '</div>' +
                '<span><span class="cuadro ' + CLASES[pos] + '"></span>' + TEXTOS[pos] + '</span>' +
            '</div>';
    }
    var elegida = document.getElementById('id_cita').value;          // Volver a marcar la que está abierta (si está en esta página)
    if (elegida != '' && document.getElementById('tarjeta' + elegida)) {
        document.getElementById('tarjeta' + elegida).classList.add('elegida');
    }
    pintarPaginador(paginaCitas, totalPaginas);                      // Actualiza "Página X de Y" y los botones
}

function cambiarPaginaCitas(salto) {                                 // salto = -1 (Anterior) o 1 (Siguiente)
    paginaCitas = paginaCitas + salto;
    pintarCitas();
}

function pintarPaginador(pagina, totalPaginas) {                     // Aquí solo hay una lista: no hace falta el nombre
    document.getElementById('textoPaginaCitas').innerHTML = 'Página ' + pagina + ' de ' + totalPaginas;
    document.getElementById('anteriorCitas').disabled  = (pagina == 1);              // En la primera no se puede ir atrás
    document.getElementById('siguienteCitas').disabled = (pagina == totalPaginas);   // En la última no se puede avanzar
}

function verCita(id) {                                               // Al pulsar una tarjeta
    var c = null;
    for (var i = 0; i < citas.length; i++) {                         // Buscamos la cita en la lista guardada
        var tarjeta = document.getElementById('tarjeta' + citas[i].id_cita);
        if (tarjeta) tarjeta.classList.remove('elegida');            // Las de otras páginas no existen en pantalla
        if (citas[i].id_cita == id) c = citas[i];
    }
    document.getElementById('tarjeta' + id).classList.add('elegida');      // Borde azul en la elegida

    document.getElementById('id_cita').value            = c.id_cita;
    document.getElementById('detPlaca').innerHTML       = c.matricula;
    document.getElementById('detCoche').innerHTML       = c.marca + ' ' + c.modelo;
    document.getElementById('detCliente').innerHTML     = 'Cliente: ' + c.cliente + ' · Kilómetros: ' + (c.kilometraje ? c.kilometraje : '-');
    document.getElementById('detDescripcion').innerHTML = c.descripcion;
    document.getElementById('horas').value              = c.horas;
    document.getElementById('importe_repuesto').value   = c.importe_repuesto;
    document.getElementById('piezas').value             = c.piezas ? c.piezas : '';   // NULL → vacío
    elegirEstado(ESTADOS.indexOf(c.estado));                         // Pinta los 3 botones según su estado

    document.getElementById('msg').innerHTML = '';                   // Sin mensajes de la cita anterior
    document.getElementById('detalleCita').classList.remove('oculto');
}

function elegirEstado(pos) {                                         // 1 = Asignada, 2 = En reparación, 3 = Finalizada
    document.getElementById('estado').value = ESTADOS[pos];          // Lo que se mandará al guardar
    for (var i = 1; i <= 3; i++) {
        var clase = 'paso';
        if (i < pos)  clase += ' hecho';                             // Anteriores: azul
        if (i == pos) clase += ' actual';                            // Elegido: amarillo
        document.getElementById('estado' + i).className = clase;
    }
}

function guardarCambios() {                                          // Botón "Guardar cambios"
    var msg  = document.getElementById('msg');
    var url  = '../../BackEnd/sw/cita_sw.php';
    var data = {
        action: 'update',
        data: {
            id_cita:          document.getElementById('id_cita').value,
            estado:           document.getElementById('estado').value,            // El del botón elegido
            horas:            document.getElementById('horas').value,
            importe_repuesto: document.getElementById('importe_repuesto').value,
            piezas:           document.getElementById('piezas').value
        }                                                            // Ni fecha, ni vehículo, ni mecánico
    };

    fetch(url, {
        method: 'POST',
        body: JSON.stringify(data),
        headers: { 'Content-Type': 'application/json' }
    })
    .then(function (res) { return res.json(); })
    .then(function (response) {
        if (response.success) {
            msg.className = 'msg ok';
            cargarCitas();                                           // La tarjeta muestra el estado nuevo
        } else {
            msg.className = 'msg error';
        }
        msg.innerHTML = response.msg;                                // "Cambios guardados." o el error del servidor
    })
    .catch(function (error) {
        console.error('Error:', error);
    });
}
