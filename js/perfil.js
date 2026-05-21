/**
 * perfil.js
 * Visualización y edición del perfil del usuario autenticado.
 * Consume:
 *   GET  /api/auth/me          → cargar datos
 *   PUT  /api/auth/me          → guardar perfil
 *   PUT  /api/auth/me/password → cambiar contraseña
 */

document.addEventListener('DOMContentLoaded', async () => {
    // ── Protección de ruta 
    requireAuth();

    let user = getUser();

    //  Cerrar sesión     
    const btnLogout = document.getElementById('btnLogout');
    if (btnLogout) btnLogout.addEventListener('click', (e) => { e.preventDefault(); logout(); });

    //  Cargar datos frescos desde la API para evitar mostrar info desactualizada (ej. después de editar el perfil)
    try {
        const data = await apiFetch(API.ME, { headers: authHeaders() });
        user = data.data;
        localStorage.setItem('user', JSON.stringify(user));
    } catch (err) {
        console.warn('No se pudo sincronizar con la API:', err.message);
    }

    //  Renderizar datos en el formulario y el header lateral
    renderUserData(user);

    //  Foto de perfil 
    const photo = localStorage.getItem('user_photo');
    photo ? setProfilePic(photo) : updateInitials(user.full_name);

    setupPhotoMenu(user);

    //  Guardar perfil (PUT /api/auth/me) 
    const btnGuardar = document.getElementById('btnGuardar');
    if (btnGuardar) {
        btnGuardar.addEventListener('click', async () => {
            const payload = {
                full_name:  document.getElementById('inputName').value.trim(),
                email:      document.getElementById('inputEmail').value.trim(),
                birth_date: document.getElementById('inputBirth')?.value || undefined,
            };

            // Validación básica antes de enviar
            if (!payload.full_name || payload.full_name.length < 3) {
                showToast('El nombre debe tener al menos 3 caracteres.', 'error');
                return;
            }

            try {
                const data = await apiFetch(API.ME_UPDATE, {
                    method:  'PUT',
                    headers: authHeaders(),
                    body:    JSON.stringify(payload),
                });

                localStorage.setItem('user', JSON.stringify(data.data));
                document.getElementById('sideName').textContent  = data.data.full_name;
                document.getElementById('sideEmail').textContent = data.data.email;
                showToast('Perfil actualizado correctamente.');

            } catch (err) {
                showToast(err.message || 'Error al guardar el perfil.', 'error');
            }
        });
    }

    //  Cambiar contraseña (PUT /api/auth/me/password) 
    const btnPass = document.getElementById('btnPass');
    if (btnPass) {
        btnPass.addEventListener('click', async () => {
            const current_password = document.getElementById('currentPass')?.value || '';
            const new_password     = document.getElementById('newPass').value;
            const confirm_password = document.getElementById('confirmPass').value;

            // Validaciones cliente
            if (!current_password) {
                showToast('Ingresa tu contraseña actual.', 'error');
                return;
            }
            if (!new_password || new_password.length < 8) {
                showToast('La nueva contraseña debe tener mínimo 8 caracteres.', 'error');
                return;
            }
            if (new_password !== confirm_password) {
                showToast('Las contraseñas no coinciden.', 'error');
                return;
            }

            try {
                await apiFetch(API.ME_PASSWORD, {
                    method:  'PUT',
                    headers: authHeaders(),
                    body:    JSON.stringify({ current_password, new_password, confirm_password }),
                });

                showToast('Contraseña actualizada correctamente.');
                ['currentPass', 'newPass', 'confirmPass'].forEach(id => {
                    const el = document.getElementById(id);
                    if (el) el.value = '';
                });

            } catch (err) {
                showToast(err.message || 'Error al cambiar la contraseña.', 'error');
            }
        });
    }
});

// Helpers 

function renderUserData(user) {
    if (!user) return;
    const set = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
    const val = (id, v)   => { const el = document.getElementById(id); if (el) el.value = v; };

    set('sideName',  user.full_name || '');
    set('sideEmail', user.email || '');
    val('inputName',  user.full_name  || '');
    val('inputEmail', user.email      || '');
    val('inputBirth', user.birth_date || '');
}

function setProfilePic(src) {
    const div = document.getElementById('userInitials');
    if (div) div.innerHTML = `<img src="${src}" style="width:100%;height:100%;object-fit:cover;border-radius:50%;">`;
}

function updateInitials(name) {
    const ini = (name || 'U').split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2);
    const div = document.getElementById('userInitials');
    if (div) div.textContent = ini;
}

function setupPhotoMenu(user) {
    const btnMenu = document.getElementById('btnShowMenu');
    const menu    = document.getElementById('photoMenu');
    if (!btnMenu || !menu) return;

    btnMenu.addEventListener('click', (e) => {
        e.stopPropagation();
        menu.style.display = menu.style.display === 'block' ? 'none' : 'block';
    });
    document.addEventListener('click', () => (menu.style.display = 'none'));

    // Galería
    const fileInput  = document.createElement('input');
    fileInput.type   = 'file';
    fileInput.accept = 'image/*';
    document.getElementById('optionGallery')?.addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', (e) => {
        const reader = new FileReader();
        reader.onload = (ev) => savePhoto(ev.target.result);
        reader.readAsDataURL(e.target.files[0]);
    });

    // Cámara
    const modal = document.getElementById('cameraModal');
    const video = document.getElementById('video');
    document.getElementById('optionCamera')?.addEventListener('click', async () => {
        modal.style.display = 'flex';
        try {
            video.srcObject = await navigator.mediaDevices.getUserMedia({ video: true });
        } catch {
            showToast('No se pudo acceder a la cámara.', 'error');
            modal.style.display = 'none';
        }
    });
    document.getElementById('snap')?.addEventListener('click', () => {
        const canvas = document.createElement('canvas');
        canvas.width = video.videoWidth; canvas.height = video.videoHeight;
        canvas.getContext('2d').drawImage(video, 0, 0);
        savePhoto(canvas.toDataURL('image/png'));
        closeCam();
    });
    document.getElementById('closeCamera')?.addEventListener('click', closeCam);

    function closeCam() {
        if (video?.srcObject) video.srcObject.getTracks().forEach(t => t.stop());
        if (modal) modal.style.display = 'none';
    }

    // Eliminar foto
    document.getElementById('optionDelete')?.addEventListener('click', () => {
        localStorage.removeItem('user_photo');
        updateInitials(user.full_name);
        showToast('Foto eliminada.');
    });

    function savePhoto(base64) {
        localStorage.setItem('user_photo', base64);
        setProfilePic(base64);
        showToast('Foto actualizada.');
    }
}
/* perfil v1.0 */
