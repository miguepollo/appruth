// ===== ESTADO DE LA APLICACIÓN =====
const state = {
    file: null,
    copies: 1,
    color: false,
    duplex: false,
    paperSize: 'A4',
    maxCopies: 100,
    userCode: '',
    staples: false
};

// ===== ELEMENTOS DEL DOM =====
const elements = {
    dropZone: document.getElementById('dropZone'),
    fileInput: document.getElementById('fileInput'),
    fileInfo: document.getElementById('fileInfo'),
    fileName: document.getElementById('fileName'),
    fileSize: document.getElementById('fileSize'),
    removeFile: document.getElementById('removeFile'),
    copies: document.getElementById('copies'),
    decreaseCopies: document.getElementById('decreaseCopies'),
    increaseCopies: document.getElementById('increaseCopies'),
    btnBn: document.getElementById('btnBn'),
    btnColor: document.getElementById('btnColor'),
    btnSimplex: document.getElementById('btnSimplex'),
    btnDuplex: document.getElementById('btnDuplex'),
    btnA4: document.getElementById('btnA4'),
    btnA3: document.getElementById('btnA3'),
    btnDarkMode: document.getElementById('btnDarkMode'),
    btnNoStaples: document.getElementById('btnNoStaples'),
    btnStaples: document.getElementById('btnStaples'),
    staplesGroup: document.getElementById('staplesGroup'),
    userCode: document.getElementById('userCode'),
    btnPrint: document.getElementById('btnPrint'),
    toast: document.getElementById('toast'),
    toastIcon: document.getElementById('toastIcon'),
    toastMessage: document.getElementById('toastMessage')
};

// ===== UTILIDADES =====
function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
}

function showToast(message, type = 'success') {
    elements.toastMessage.textContent = message;
    elements.toast.className = `toast show ${type}`;
    elements.toastIcon.textContent = type === 'success' ? '' : '';

    setTimeout(() => {
        elements.toast.classList.remove('show');
    }, 4000);
}

function updatePrintButton() {
    elements.btnPrint.disabled = !state.file;
}

// ===== MANEJO DE ARCHIVOS =====
function handleFile(file) {
    if (!file) return;

    const validTypes = ['application/pdf', 'text/plain', 'image/png', 'image/jpeg', 'image/jpg', 'image/gif'];
    const validExtensions = ['.pdf', '.txt', '.png', '.jpg', '.jpeg', '.gif'];
    const fileExtension = '.' + file.name.split('.').pop().toLowerCase();

    if (!validExtensions.includes(fileExtension)) {
        showToast('Tipo de archivo no permitido', 'error');
        return;
    }

    const maxFileSize = parseInt(elements.dropZone.querySelector('.drop-hint').textContent.match(/(\d+)/)?.[1] || '100');
    if (file.size > maxFileSize * 1024 * 1024) {
        showToast(`El archivo excede los ${maxFileSize}MB`, 'error');
        return;
    }

    state.file = file;

    elements.fileName.textContent = file.name;
    elements.fileSize.textContent = formatFileSize(file.size);
    elements.dropZone.style.display = 'none';
    elements.fileInfo.style.display = 'block';

    updatePrintButton();
}

function clearFile() {
    state.file = null;
    elements.fileInput.value = '';
    elements.dropZone.style.display = 'block';
    elements.fileInfo.style.display = 'none';
    updatePrintButton();
}

// ===== EVENT LISTENERS - DROP ZONE =====
elements.dropZone.addEventListener('click', () => elements.fileInput.click());

elements.fileInput.addEventListener('change', (e) => {
    if (e.target.files.length > 0) {
        handleFile(e.target.files[0]);
    }
});

elements.dropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    elements.dropZone.classList.add('dragover');
});

elements.dropZone.addEventListener('dragleave', () => {
    elements.dropZone.classList.remove('dragover');
});

elements.dropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    elements.dropZone.classList.remove('dragover');

    if (e.dataTransfer.files.length > 0) {
        handleFile(e.dataTransfer.files[0]);
    }
});

elements.removeFile.addEventListener('click', (e) => {
    e.stopPropagation();
    clearFile();
});

// ===== EVENT LISTENERS - COPIAS =====
elements.decreaseCopies.addEventListener('click', () => {
    if (state.copies > 1) {
        state.copies--;
        elements.copies.value = state.copies;
    }
});

elements.increaseCopies.addEventListener('click', () => {
    const maxCopies = parseInt(elements.copies.getAttribute('max')) || 100;
    if (state.copies < maxCopies) {
        state.copies++;
        elements.copies.value = state.copies;
    }
});

// ===== EVENT LISTENERS - COLOR =====
function updateColorButtons() {
    if (state.color) {
        elements.btnColor.classList.add('active');
        elements.btnBn.classList.remove('active');
        if (elements.staplesGroup) {
            elements.staplesGroup.style.opacity = '0.5';
            elements.staplesGroup.style.pointerEvents = 'none';
            state.staples = false;
            updateStaplesButtons();
        }
    } else {
        elements.btnBn.classList.add('active');
        elements.btnColor.classList.remove('active');
        if (elements.staplesGroup) {
            elements.staplesGroup.style.opacity = '1';
            elements.staplesGroup.style.pointerEvents = 'auto';
        }
    }
}

elements.btnBn.addEventListener('click', () => {
    state.color = false;
    updateColorButtons();
});

elements.btnColor.addEventListener('click', () => {
    state.color = true;
    updateColorButtons();
});

// ===== EVENT LISTENERS - DUPLEX =====
function updateDuplexButtons() {
    if (state.duplex) {
        elements.btnDuplex.classList.add('active');
        elements.btnSimplex.classList.remove('active');
    } else {
        elements.btnSimplex.classList.add('active');
        elements.btnDuplex.classList.remove('active');
    }
}

elements.btnSimplex.addEventListener('click', () => {
    state.duplex = false;
    updateDuplexButtons();
});

elements.btnDuplex.addEventListener('click', () => {
    state.duplex = true;
    updateDuplexButtons();
});

// ===== EVENT LISTENERS - GRAPAS =====
function updateStaplesButtons() {
    if (elements.btnStaples && elements.btnNoStaples) {
        if (state.staples) {
            elements.btnStaples.classList.add('active');
            elements.btnNoStaples.classList.remove('active');
        } else {
            elements.btnNoStaples.classList.add('active');
            elements.btnStaples.classList.remove('active');
        }
    }
}

if (elements.btnStaples && elements.btnNoStaples) {
    elements.btnNoStaples.addEventListener('click', () => {
        state.staples = false;
        updateStaplesButtons();
    });

    elements.btnStaples.addEventListener('click', () => {
        state.staples = true;
        updateStaplesButtons();
    });
}

// ===== EVENT LISTENERS - TAMAÑO DE PAPEL =====
function updatePaperSizeButtons() {
    if (state.paperSize === 'A3') {
        elements.btnA3.classList.add('active');
        elements.btnA4.classList.remove('active');
    } else {
        elements.btnA4.classList.add('active');
        elements.btnA3.classList.remove('active');
    }
}

if (elements.btnA4 && elements.btnA3) {
    elements.btnA4.addEventListener('click', () => {
        state.paperSize = 'A4';
        updatePaperSizeButtons();
    });

    elements.btnA3.addEventListener('click', () => {
        state.paperSize = 'A3';
        updatePaperSizeButtons();
    });
}

// ===== EVENT LISTENERS - MODO OSCURO =====
function toggleDarkMode() {
    const isDark = document.body.classList.toggle('dark-mode');
    localStorage.setItem('darkMode', isDark ? 'true' : 'false');
    
    // Cambiar icono
    if (elements.btnDarkMode) {
        const icon = elements.btnDarkMode.querySelector('svg');
        if (isDark) {
            icon.innerHTML = '<circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line>';
        } else {
            icon.innerHTML = '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>';
        }
    }
}

if (elements.btnDarkMode) {
    elements.btnDarkMode.addEventListener('click', toggleDarkMode);
    
    // Restaurar preferencia guardada
    if (localStorage.getItem('darkMode') === 'true') {
        toggleDarkMode();
    }
}

// ===== CÓDIGO DE USUARIO =====
// El código de usuario es fijo (0312) y no se puede modificar
// El input es readonly, el valor se usa solo para visualización
state.userCode = elements.userCode.value || '0312';

// ===== IMPRIMIR =====
async function printDocument() {
    if (!state.file) {
        showToast('Selecciona un archivo para imprimir', 'error');
        return;
    }

    const formData = new FormData();
    formData.append('file', state.file);
    formData.append('copies', state.copies);
    formData.append('color', state.color);
    formData.append('duplex', state.duplex);
    formData.append('staples', state.staples);
    formData.append('paper_size', state.paperSize);
    formData.append('user_code', state.userCode);

    elements.btnPrint.classList.add('loading');
    elements.btnPrint.disabled = true;
    elements.btnPrint.querySelector('span').textContent = 'Imprimiendo...';

    try {
        const response = await fetch('/print', {
            method: 'POST',
            body: formData
        });

        const result = await response.json();

        if (result.success) {
            showToast('Archivo enviado a imprimir correctamente', 'success');
        } else {
            showToast(result.error || 'Error al imprimir', 'error');
        }
    } catch (error) {
        showToast('Error de conexión con el servidor', 'error');
        console.error('Error:', error);
    } finally {
        elements.btnPrint.classList.remove('loading');
        elements.btnPrint.disabled = false;
        elements.btnPrint.querySelector('span').textContent = 'Imprimir';
        updatePrintButton();
    }
}

elements.btnPrint.addEventListener('click', printDocument);

// ===== PREVENIR DRAG & DROP GLOBAL =====
['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
    document.body.addEventListener(eventName, (e) => {
        e.preventDefault();
    });
});

// ===== INICIALIZACIÓN =====
updateColorButtons();
updateDuplexButtons();
updateStaplesButtons();
if (elements.btnA4) updatePaperSizeButtons();
updatePrintButton();
