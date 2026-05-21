/**
 * api.js
 * Configuración central: URLs, helpers de autenticación y fetch wrapper.
 * Todos los demás archivos JS importan desde aquí.
 */

const API_BASE = 'http://localhost:3000/api';

//  Endpoints     
const API = {
    LOGIN:        `${API_BASE}/auth/login`,
    REGISTER:     `${API_BASE}/auth/register`,
    ME:           `${API_BASE}/auth/me`,
    ME_UPDATE:    `${API_BASE}/auth/me`,
    ME_PASSWORD:  `${API_BASE}/auth/me/password`,
    USERS:        `${API_BASE}/users`,
    USER_BY_ID:   (id) => `${API_BASE}/users/${id}`,
};

//  Token y sesión 
function getToken() {
    return localStorage.getItem('token');
}

function getUser() {
    try {
        return JSON.parse(localStorage.getItem('user'));
    } catch {
        return null;
    }
}

function saveSession(token, user) {
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(user));
}

function logout() {
    localStorage.clear();
    window.location.href = 'login.html';
}

// Protección de ruta: redirige al login si no hay sesión 
function requireAuth() {
    if (!getToken() || !getUser()) {
        window.location.href = 'login.html';
    }
}

//  Redirige al dashboard según rol 
function redirectByRole(role) {
    const routes = {
        admin: 'dashboard_administrador.html',
        coach: 'dashboard_coach.html',
        user:  'dashboard_usuario.html',
    };
    window.location.href = routes[role] || 'dashboard_usuario.html';
}

//  Headers con Content-Type y Bearer token 
function authHeaders() {
    const headers = { 'Content-Type': 'application/json' };
    const token = getToken();
    if (token) headers['Authorization'] = `Bearer ${token}`;
    return headers;
}

/**
 * apiFetch — wrapper de fetch con manejo de errores centralizado.
 * Lanza un Error con .message y .errors si la API responde ok:false.
 */
async function apiFetch(url, options = {}) {
    const res  = await fetch(url, options);
    const data = await res.json();

    if (!res.ok || !data.ok) {
        const err = new Error(data.message || 'Error en la solicitud.');
        err.errors = data.errors || {};
        err.status = res.status;
        throw err;
    }
    return data;
}

// Toast de notificaciones reutilizable 
function showToast(msg, type = 'success') {
    let container = document.getElementById('toastContainer');
    if (!container) {
        container = document.createElement('div');
        container.id = 'toastContainer';
        container.style.cssText = 'position:fixed;bottom:20px;right:20px;z-index:9999;';
        document.body.appendChild(container);
    }
    const toast = document.createElement('div');
    toast.style.cssText = `
        background:${type === 'success' ? '#28a745' : '#dc3545'};
        color:white; padding:12px 20px; border-radius:8px;
        margin-top:8px; font-family:sans-serif; font-size:14px;
        opacity:0; transition:opacity .3s; box-shadow:0 4px 12px rgba(0,0,0,.2);
    `;
    toast.textContent = (type === 'success' ? '✅ ' : '❌ ') + msg;
    container.appendChild(toast);
    setTimeout(() => (toast.style.opacity = '1'), 50);
    setTimeout(() => {
        toast.style.opacity = '0';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

//  Mostrar errores de validación en el DOM 
function showFieldErrors(errors, formEl) {
    // Limpiar errores previos
    formEl.querySelectorAll('.field-error').forEach(el => el.remove());

    Object.entries(errors).forEach(([field, msg]) => {
        const input = formEl.querySelector(`#${field}, [name="${field}"]`);
        if (input) {
            const span = document.createElement('span');
            span.className = 'field-error';
            span.style.cssText = 'color:#ff4d4d; font-size:12px; display:block; margin-top:4px;';
            span.textContent = Array.isArray(msg) ? msg.join(', ') : msg;
            input.parentNode.appendChild(span);
        }
    });
}
/* api v1.0 */
