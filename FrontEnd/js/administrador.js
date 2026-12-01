window.onload = function () {
    comprobarSesion();
};

var idSesion = null;                                                 // Mi id: en mi fila no se puede cambiar el rol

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
        if (!response.success || response.data[0].rol != 'Administrador') {
            window.location.href = 'login.html';
            return;
        }
        document.getElementById('nombreUsuario').innerHTML = response.data[0].nombre;
        idSesion = response.data[0].id_usuario;
        cargarUsuarios();
        cargarMetricas();                                            // Números del taller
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

// ===== USUARIOS =====
var ROLES       = ['Administrador', 'Oficina', 'Mecanico', 'Cliente'];   // Como en la BD
var TEXTOS_ROL  = ['Administrador', 'Oficina', 'Mecánico', 'Cliente'];   // Como se ven

function cargarUsuarios() {
    var url  = '../../BackEnd/sw/usuario_sw.php';
    var data = { action: 'get' };                                    // Sin filtro: todos

    fetch(url, {
        method: 'POST',
        body: JSON.stringify(data),
        headers: { 'Content-Type': 'application/json' }
    })
    .then(function (res) { return res.json(); })
    .then(function (response) {
        if (!response.success) {
            document.getElementById('tablaUsuarios').innerHTML = '<tr><td colspan="4">' + response.msg + '</td></tr>';
            return;
        }
        usuarios = response.data;                                    // Guardamos la lista para paginar sin otro fetch
        pintarUsuarios();                                            // Pinta solo la página actual
    })
    .catch(function (error) {
        console.error('Error:', error);
    });
}

var usuarios       = [];                                             // Lista de usuarios del JSON
var POR_PAGINA     = 5;                                              // Filas que se ven en cada página
var paginaUsuarios = 1;                                              // Página en la que está la tabla

function pintarUsuarios() {                                          // Pinta la página actual con el array ya guardado (sin fetch)
    var tbody = document.getElementById('tablaUsuarios');
    tbody.innerHTML = '';

    var totalPaginas = Math.ceil(usuarios.length / POR_PAGINA);      // Ej.: 12 / 5 = 2,4 → redondea arriba a 3
    if (totalPaginas == 0) totalPaginas = 1;
    if (paginaUsuarios > totalPaginas) paginaUsuarios = totalPaginas;     // Por si se borró el último de la página

    var inicio = (paginaUsuarios - 1) * POR_PAGINA;                  // Página 2 → empieza en la posición 5
    var fin    = Math.min(inicio + POR_PAGINA, usuarios.length);     // Sin pasarse del final del array

    for (var i = inicio; i < fin; i++) {                             // Solo las filas de esta página
        var u = usuarios[i];
        var celdaRol, boton;
        if (u.id_usuario == idSesion) {                              // Mi fila: solo texto
            celdaRol = TEXTOS_ROL[ROLES.indexOf(u.rol)] + ' (tú)';
            boton    = '';
        } else {
            celdaRol = selectRol(u.id_usuario, u.rol);
            boton    = '<button type="button" class="btn-sec" onclick="guardarRol(' + u.id_usuario + ')">Guardar</button>' +
                       '<button type="button" class="btn-borrar" onclick="borrarUsuario(' + u.id_usuario + ')">Borrar</button>';
        }
        tbody.innerHTML += '<tr>' +
            '<td>' + u.nombre + '</td>' +
            '<td>' + u.email + '</td>' +
            '<td>' + celdaRol + '</td>' +
            '<td>' + boton + '</td>' +
        '</tr>';
    }
    pintarPaginador(paginaUsuarios, totalPaginas);                   // Actualiza "Página X de Y" y los botones
}

function cambiarPaginaUsuarios(salto) {                              // salto = -1 (Anterior) o 1 (Siguiente)
    paginaUsuarios = paginaUsuarios + salto;
    pintarUsuarios();
}

function pintarPaginador(pagina, totalPaginas) {                     // Aquí solo hay una tabla: no hace falta el nombre
    document.getElementById('textoPaginaUsuarios').innerHTML = 'Página ' + pagina + ' de ' + totalPaginas;
    document.getElementById('anteriorUsuarios').disabled  = (pagina == 1);              // En la primera no se puede ir atrás
    document.getElementById('siguienteUsuarios').disabled = (pagina == totalPaginas);   // En la última no se puede avanzar
}

function selectRol(id, rol) {                                        // <select id="rol6"> con su rol elegido
    var html = '<select id="rol' + id + '">';
    for (var i = 0; i < ROLES.length; i++) {
        var marcado = (ROLES[i] == rol) ? ' selected' : '';
        html += '<option value="' + ROLES[i] + '"' + marcado + '>' + TEXTOS_ROL[i] + '</option>';
    }
    return html + '</select>';
}

function guardarRol(id) {                                            // Botón "Guardar" de cada fila
    var msg  = document.getElementById('msgUsuario');
    var url  = '../../BackEnd/sw/usuario_sw.php';
    var data = { action: 'update', data: { id_usuario: id, rol: document.getElementById('rol' + id).value } };

    fetch(url, {
        method: 'POST',
        body: JSON.stringify(data),
        headers: { 'Content-Type': 'application/json' }
    })
    .then(function (res) { return res.json(); })
    .then(function (response) {
        msg.className = response.success ? 'msg ok' : 'msg error';
        msg.innerHTML = response.msg;
        cargarUsuarios();                                            // Si falla, el select vuelve al rol real
    })
    .catch(function (error) {
        console.error('Error:', error);
    });
}

function mostrarFormUsuario() {                                      // Botón "Nuevo usuario"
    document.getElementById('nombre').value   = '';
    document.getElementById('email').value    = '';
    document.getElementById('password').value = '';
    document.getElementById('rol').value      = 'Mecanico';
    document.getElementById('formUsuario').classList.remove('oculto');
}

function ocultarFormUsuario() {                                      // Botón "Cancelar"
    document.getElementById('formUsuario').classList.add('oculto');
}

function guardarUsuario() {                                          // Botón "Guardar" del formulario
    var msg  = document.getElementById('msgUsuario');
    var url  = '../../BackEnd/sw/usuario_sw.php';
    var data = {
        action: 'insert',
        data: {
            nombre:   document.getElementById('nombre').value,
            email:    document.getElementById('email').value,
            password: document.getElementById('password').value,
            rol:      document.getElementById('rol').value
        }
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
            ocultarFormUsuario();
            cargarUsuarios();                                        // El nuevo aparece en la tabla
        } else {
            msg.className = 'msg error';
        }
        msg.innerHTML = response.msg;
    })
    .catch(function (error) {
        console.error('Error:', error);
    });
}

// ===== MÉTRICAS =====
function cargarMetricas() {
    var url  = '../../BackEnd/sw/cita_sw.php';
    var data = { action: 'get' };                                    // Admin: todas las citas

    fetch(url, {
        method: 'POST',
        body: JSON.stringify(data),
        headers: { 'Content-Type': 'application/json' }
    })
    .then(function (res) { return res.json(); })
    .then(function (response) {
        if (!response.success) return;
        var pendiente = 0, asignada = 0, reparacion = 0, finalizada = 0;
        for (var i = 0; i < response.data.length; i++) {             // Contamos cuántas hay de cada estado
            var estado = response.data[i].estado;
            if (estado == 'Pendiente')     pendiente++;
            if (estado == 'Asignada')      asignada++;
            if (estado == 'En reparacion') reparacion++;
            if (estado == 'Finalizada')    finalizada++;
        }
        document.getElementById('numPendiente').innerHTML  = pendiente;
        document.getElementById('numAsignada').innerHTML   = asignada;
        document.getElementById('numReparacion').innerHTML = reparacion;
        document.getElementById('numFinalizada').innerHTML = finalizada;
    })
    .catch(function (error) {
        console.error('Error:', error);
    });

    fetch('../../BackEnd/sw/factura_sw.php', {                      // Segunda petición: las facturas
        method: 'POST',
        body: JSON.stringify({ action: 'get' }),
        headers: { 'Content-Type': 'application/json' }
    })
    .then(function (res) { return res.json(); })
    .then(function (response) {
        if (!response.success) return;
        var facturado = 0;
        for (var i = 0; i < response.data.length; i++) {
            facturado += Number(response.data[i].total);             // El total de cada factura ya viene de la BD
        }
        document.getElementById('numFacturas').innerHTML  = response.data.length;
        document.getElementById('numFacturado').innerHTML = euros(facturado);
    })
    .catch(function (error) {
        console.error('Error:', error);
    });
}

function euros(cantidad) {                                           // 1234.5 → "1.234,50 €"
    var partes = Number(cantidad).toFixed(2).split('.');             // ["1234", "50"]
    var entero = partes[0];
    var miles  = '';
    while (entero.length > 3) {                                      // De 3 en 3 cifras, desde la derecha
        miles  = '.' + entero.slice(-3) + miles;                     // Últimas 3 cifras con su punto delante
        entero = entero.slice(0, -3);                                // Quitamos esas 3 cifras
    }
    return entero + miles + ',' + partes[1] + ' €';
}

function borrarUsuario(id) {                                         // Botón "Borrar" de cada fila
    if (!confirm('¿Seguro que quieres borrar este usuario?')) return;

    var msg  = document.getElementById('msgUsuario');
    var url  = '../../BackEnd/sw/usuario_sw.php';
    var data = { action: 'delete', data: { id_usuario: id } };

    fetch(url, {
        method: 'POST',
        body: JSON.stringify(data),
        headers: { 'Content-Type': 'application/json' }
    })
    .then(function (res) { return res.json(); })
    .then(function (response) {
        msg.className = response.success ? 'msg ok' : 'msg error';
        msg.innerHTML = response.msg;
        if (response.success) cargarUsuarios();                      // Desaparece de la tabla
    })
    .catch(function (error) {
        console.error('Error:', error);
    });
}
