/**
 * dashboards.js
 * Lógica compartida de todos los dashboards.
 * - Protección de ruta (requireAuth)
 * - Mostrar nombre del usuario
 * - Cerrar sesión
 * - CRUD completo de usuarios (solo visible en dashboard_administrador.html)
 *   Consume GET/POST/PUT/DELETE /api/users con token Bearer
 */

// Protección de ruta 
requireAuth();

const currentUser = getUser();

//  Mostrar nombre en el header si existe el elemento
document.addEventListener('DOMContentLoaded', () => {
    const nameEl = document.getElementById('userNameDisplay');
    if (nameEl && currentUser) {
        nameEl.textContent = currentUser.full_name || currentUser.email;
    }

    //  Cerrar sesión
    const btnLogout = document.getElementById('btnLogout');
    if (btnLogout) {
        btnLogout.addEventListener('click', (e) => { e.preventDefault(); logout(); });
    }

    //  CRUD solo aplica si existe la tabla 
    if (document.getElementById('tablaUsuariosBody')) {
        initAdminCRUD();
    }
});

// ══════════════════════════════════════════════════════════════
//  CRUD de Usuarios — Panel Administrador
// ══════════════════════════════════════════════════════════════

async function cargarTabla() {
    const tabla = document.getElementById('tablaUsuariosBody');
    if (!tabla) return;

    tabla.innerHTML = '<tr><td colspan="6" style="text-align:center;padding:20px;">Cargando...</td></tr>';

    try {
        // GET /api/users — requiere token Bearer (solo admin)
        const data = await apiFetch(API.USERS, { headers: authHeaders() });
        const lista = data.data || [];

        if (lista.length === 0) {
            tabla.innerHTML = '<tr><td colspan="6" style="text-align:center;padding:20px;">Sin usuarios registrados.</td></tr>';
            return;
        }

        // Renderizar filas dinámicamente
        tabla.innerHTML = lista.map(u => `
            <tr>
                <td>${u.id}</td>
                <td style="padding:12px;">${u.full_name}</td>
                <td>${u.email}</td>
                <td><strong>${u.role}</strong></td>
                <td>${u.createdAt ? new Date(u.createdAt).toLocaleDateString('es-CL') : '-'}</td>
                <td>
                    <button
                        onclick="prepararEdicion(${u.id})"
                        style="background:#f39c12;color:white;border:none;padding:7px 12px;border-radius:5px;cursor:pointer;margin-right:4px;">
                        Editar
                    </button>
                    <button
                        onclick="prepararBorrado(${u.id})"
                        style="background:#dc3545;color:white;border:none;padding:7px 12px;border-radius:5px;cursor:pointer;">
                        Borrar
                    </button>
                </td>
            </tr>
        `).join('');

    } catch (err) {
        tabla.innerHTML = `<tr><td colspan="6" style="color:red;text-align:center;padding:20px;">
            Error al cargar: ${err.message}
        </td></tr>`;
    }
}

window.prepararEdicion = async (id) => {
    try {
        const data = await apiFetch(API.USER_BY_ID(id), { headers: authHeaders() });
        const u = data.data;
        document.getElementById('editId').value     = u.id;
        document.getElementById('editNombre').value = u.full_name;
        document.getElementById('editEmail').value  = u.email;
        document.getElementById('editRol').value    = u.role;
        // Limpiar errores previos
        ['errEditNombre','errEditEmail','errEditGeneral'].forEach(id => {
            const el = document.getElementById(id);
            if (el) { el.textContent = ''; el.style.display = 'none'; }
        });
        document.getElementById('modalEditar').style.display = 'flex';
    } catch (err) {
        showToast('No se pudo cargar el usuario: ' + err.message, 'error');
    }
};

// Guardar id para borrar
window.prepararBorrado = (id) => {
    window.idParaBorrar = id;
    document.getElementById('modalEliminar').style.display = 'flex';
};

function initAdminCRUD() {
    cargarTabla();

    const UI = {
        btnNuevo:        document.getElementById('btnNuevoUsuario'),
        modalNuevo:      document.getElementById('modalUsuario'),
        btnCerrarNuevo:  document.getElementById('btnCerrarModal'),
        formNuevo:       document.getElementById('formNuevoUsuario'),
        modalEditar:     document.getElementById('modalEditar'),
        formEditar:      document.getElementById('formEditarUsuario'),
        btnCerrarEditar: document.getElementById('btnCerrarEditar'),
        modalBorrar:     document.getElementById('modalEliminar'),
        btnSiBorrar:     document.getElementById('confirmarBorradoBtn'),
        btnNoBorrar:     document.getElementById('cancelarBorradoBtn'),
    };

    // Abrir/cerrar modal Nuevo
    UI.btnNuevo?.addEventListener('click',       () => UI.modalNuevo.style.display = 'flex');
    UI.btnCerrarNuevo?.addEventListener('click', () => UI.modalNuevo.style.display = 'none');
    UI.btnCerrarEditar?.addEventListener('click',() => UI.modalEditar.style.display = 'none');
    UI.btnNoBorrar?.addEventListener('click',    () => UI.modalBorrar.style.display = 'none');

    // POST /api/users — crear usuario (admin puede asignar rol)
    UI.formNuevo?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = UI.formNuevo.querySelector('button[type="submit"]');
        btn.disabled = true;

        const payload = {
            full_name: document.getElementById('inputNombre').value.trim(),
            email:     document.getElementById('inputEmail').value.trim(),
            password:  document.getElementById('inputPassword')?.value || '12345678',
            role:      document.getElementById('selectRol').value,
        };

        try {
            await apiFetch(API.USERS, {
                method:  'POST',
                headers: authHeaders(),   // ← token Bearer requerido
                body:    JSON.stringify(payload),
            });
            UI.modalNuevo.style.display = 'none';
            UI.formNuevo.reset();
            showToast('Usuario creado correctamente.');
            cargarTabla();
        } catch (err) {
            showToast(err.message || 'Error al crear usuario.', 'error');
        } finally {
            btn.disabled = false;
        }
    });

    // PUT /api/users/:id — editar usuario
    UI.formEditar?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const id  = document.getElementById('editId').value;
        const btn = UI.formEditar.querySelector('button[type="submit"]');
        btn.disabled = true;

        const payload = {
            full_name: document.getElementById('editNombre').value.trim(),
            email:     document.getElementById('editEmail').value.trim(),
            role:      document.getElementById('editRol').value,
        };

        try {
            await apiFetch(API.USER_BY_ID(id), {
                method:  'PUT',
                headers: authHeaders(),   // ← token Bearer requerido
                body:    JSON.stringify(payload),
            });
            UI.modalEditar.style.display = 'none';
            showToast('Usuario actualizado.');
            cargarTabla();
        } catch (err) {
            showToast(err.message || 'Error al editar.', 'error');
        } finally {
            btn.disabled = false;
        }
    });

    // DELETE /api/users/:id — eliminar usuario
    UI.btnSiBorrar?.addEventListener('click', async () => {
        try {
            await apiFetch(API.USER_BY_ID(window.idParaBorrar), {
                method:  'DELETE',
                headers: authHeaders(),   // ← token Bearer requerido
            });
            UI.modalBorrar.style.display = 'none';
            showToast('Usuario eliminado.');
            cargarTabla();
        } catch (err) {
            showToast(err.message || 'Error al eliminar.', 'error');
            UI.modalBorrar.style.display = 'none';
        }
    });
}
/* dashboard v1.0 */
