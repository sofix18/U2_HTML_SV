/**
 * register.js
 * Registro de nuevos usuarios (rol: user).
 * Consume POST /api/auth/register → redirige al login.
 * 
 * el endpoint /api/auth/register solo permite crear rol 'user'.
 * Para crear coach o admin, el administrador usa el panel de gestión
 * (POST /api/users con token Bearer de admin).
 */

document.addEventListener('DOMContentLoaded', () => {
    const form    = document.getElementById('registerForm');
    const errorEl = document.getElementById('error-message');

    if (!form) return;

    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        //  Leer campos 
        const full_name        = document.getElementById('reg-name').value.trim();
        const email            = document.getElementById('reg-email').value.trim();
        const password         = document.getElementById('reg-password').value;
        const confirm_password = document.getElementById('reg-password-confirm').value;
        const btn              = form.querySelector('button[type="submit"]');

        // Limpiar errores previos
        if (errorEl) { errorEl.style.display = 'none'; errorEl.textContent = ''; }
        form.querySelectorAll('.field-error').forEach(el => el.remove());

        //  Validaciones en el cliente 
        const clientErrors = {};

        if (!full_name || full_name.length < 3) {
            clientErrors['reg-name'] = 'El nombre debe tener al menos 3 caracteres.';
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!email || !emailRegex.test(email)) {
            clientErrors['reg-email'] = 'Ingresa un correo electrónico válido.';
        }

        if (!password || password.length < 8) {
            clientErrors['reg-password'] = 'La contraseña debe tener mínimo 8 caracteres.';
        }

        if (password !== confirm_password) {
            clientErrors['reg-password-confirm'] = 'Las contraseñas no coinciden.';
        }

        // Mostrar errores de validación inline
        if (Object.keys(clientErrors).length > 0) {
            Object.entries(clientErrors).forEach(([fieldId, msg]) => {
                const input = document.getElementById(fieldId);
                if (input) {
                    const span = document.createElement('span');
                    span.className = 'field-error';
                    span.style.cssText = 'color:#ff4d4d; font-size:12px; display:block; margin-top:4px;';
                    span.textContent = msg;
                    input.parentNode.appendChild(span);
                }
            });
            return;
        }

        //  Llamada a la API 
        btn.disabled    = true;
        btn.textContent = 'Registrando...';

        try {
            await apiFetch(API.REGISTER, {
                method:  'POST',
                headers: authHeaders(),
                body:    JSON.stringify({ full_name, email, password }),
            });

            // Registro exitoso → ir al login
            window.location.href = 'login.html';

        } catch (err) {
            // Mostrar errores del servidor
            const serverErrors = err.errors || {};

            if (Object.keys(serverErrors).length > 0) {
                showFieldErrors(serverErrors, form);
            } else if (errorEl) {
                errorEl.textContent   = err.message || 'Error al registrar. Intenta de nuevo.';
                errorEl.style.display = 'block';
            }

            btn.disabled    = false;
            btn.textContent = 'Crear Cuenta';
        }
    });
});
