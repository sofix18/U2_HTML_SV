/**
 * login.js
 * Maneja el formulario de inicio de sesión.
 * Consume POST /api/auth/login, guarda token + usuario, redirige por rol.
 */

document.addEventListener('DOMContentLoaded', () => {
    const form    = document.getElementById('loginForm');
    const errorEl = document.getElementById('error-message');
    const btn     = form.querySelector('button[type="submit"]');

    // Mostrar mensaje de registro exitoso si viene del register
    const successMsg = sessionStorage.getItem('registerSuccess');
    if (successMsg) {
        const successEl = document.getElementById('success-message');
        if (successEl) {
            successEl.textContent   = successMsg;
            successEl.style.display = 'block';
        }
        sessionStorage.removeItem('registerSuccess');
    }

    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        const email    = document.getElementById('email').value.trim();
        const password = document.getElementById('password').value;

        errorEl.style.display = 'none';
        errorEl.textContent   = '';

        if (!email || !password) {
            errorEl.textContent   = 'Por favor completa todos los campos.';
            errorEl.style.display = 'block';
            return;
        }

        btn.disabled    = true;
        btn.textContent = 'Ingresando...';

        try {
            const data = await apiFetch(API.LOGIN, {
                method:  'POST',
                headers: authHeaders(),
                body:    JSON.stringify({ email, password }),
            });

            // Guardar token JWT y datos del usuario
            saveSession(data.data.token, data.data.user);

            // Redirigir al dashboard según rol
            redirectByRole(data.data.user.role);

        } catch (err) {
            errorEl.textContent   = err.message || 'Credenciales incorrectas.';
            errorEl.style.display = 'block';
            btn.disabled    = false;
            btn.textContent = 'Ingresar';
        }
    });
});
/* auth v1.0 */
