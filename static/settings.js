// ===== ELEMENTOS DEL DOM =====
const elements = {
    printerName: document.getElementById('printerName'),
    btnRefreshPrinters: document.getElementById('btnRefreshPrinters'),
    printersList: document.getElementById('printersList'),
    btnTestPrinter: document.getElementById('btnTestPrinter'),
    userCode: document.getElementById('userCode'),
    maxCopies: document.getElementById('maxCopies'),
    maxFileSize: document.getElementById('maxFileSize'),
    serverHost: document.getElementById('serverHost'),
    serverPort: document.getElementById('serverPort'),
    debugMode: document.getElementById('debugMode'),
    btnSave: document.getElementById('btnSave'),
    toast: document.getElementById('toast'),
    toastMessage: document.getElementById('toastMessage')
};

// ===== ESTADO ===== */
let config = {};
let printers = [];

// ===== UTILIDADES =====
function showToast(message, type = 'success') {
    elements.toastMessage.textContent = message;
    elements.toast.className = `toast show ${type}`;

    setTimeout(() => {
        elements.toast.classList.remove('show');
    }, 4000);
}

function setLoading(button, loading) {
    if (loading) {
        button.classList.add('loading');
        button.disabled = true;
    } else {
        button.classList.remove('loading');
        button.disabled = false;
    }
}

// ===== CARGAR CONFIGURACIÓN =====
async function loadConfig() {
    try {
        const response = await fetch('/api/config');
        const data = await response.json();

        if (data.success) {
            config = data.config;
            updateForm();
        }
    } catch (error) {
        console.error('Error cargando configuración:', error);
    }
}

function updateForm() {
    elements.printerName.value = config.printer_name || 'RicohLinux';
    elements.userCode.value = config.default_user_code || '0312';
    elements.maxCopies.value = config.max_copies || 100;
    elements.maxFileSize.value = config.max_file_size_mb || 100;
    elements.serverHost.value = config.server_host || '0.0.0.0';
    elements.serverPort.value = config.server_port || 5000;
    elements.debugMode.checked = config.debug || false;
}

// ===== CARGAR IMPRESORAS =====
async function loadPrinters() {
    elements.printersList.innerHTML = '<div class="printers-loading">Cargando impresoras...</div>';

    try {
        const response = await fetch('/api/printers');
        const data = await response.json();

        if (data.success) {
            printers = data.printers;
            renderPrinters(data.printers, data.current);
        } else {
            elements.printersList.innerHTML = '<div class="printers-loading">Error al cargar impresoras</div>';
        }
    } catch (error) {
        elements.printersList.innerHTML = '<div class="printers-loading">Error al cargar impresoras</div>';
    }
}

function renderPrinters(printersList, currentPrinter) {
    if (printersList.length === 0) {
        elements.printersList.innerHTML = '<div class="printers-loading">No se encontraron impresoras</div>';
        return;
    }

    elements.printersList.innerHTML = printersList.map(printer => `
        <div class="printer-item ${printer.name === currentPrinter ? 'selected' : ''}"
             data-printer="${printer.name}">
            <div>
                <div class="printer-name">${printer.name}</div>
                <div class="printer-status">${printer.status}</div>
            </div>
            <span class="printer-badge ${printer.enabled ? 'enabled' : 'disabled'}">
                ${printer.enabled ? 'Activa' : 'Inactiva'}
            </span>
        </div>
    `).join('');

    // Agregar evento click
    elements.printersList.querySelectorAll('.printer-item').forEach(item => {
        item.addEventListener('click', () => {
            elements.printerName.value = item.dataset.printer;
            elements.printersList.querySelectorAll('.printer-item').forEach(i => i.classList.remove('selected'));
            item.classList.add('selected');
        });
    });
}

// ===== PROBAR IMPRESORA =====
async function testPrinter() {
    const printer = elements.printerName.value.trim();

    if (!printer) {
        showToast('Ingresa el nombre de una impresora', 'error');
        return;
    }

    setLoading(elements.btnTestPrinter, true);

    try {
        const response = await fetch('/api/test-print', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ printer_name: printer })
        });

        const data = await response.json();

        if (data.success) {
            showToast(data.message, 'success');
        } else {
            showToast(data.error || 'Error de conexión', 'error');
        }
    } catch (error) {
        showToast('Error al probar conexión', 'error');
    } finally {
        setLoading(elements.btnTestPrinter, false);
    }
}

// ===== GUARDAR CONFIGURACIÓN =====
async function saveConfig() {
    const newConfig = {
        printer_name: elements.printerName.value.trim(),
        default_user_code: elements.userCode.value.trim(),
        max_copies: parseInt(elements.maxCopies.value),
        max_file_size_mb: parseInt(elements.maxFileSize.value),
        server_host: elements.serverHost.value.trim(),
        server_port: parseInt(elements.serverPort.value),
        debug: elements.debugMode.checked
    };

    // Validaciones
    if (!newConfig.printer_name) {
        showToast('El nombre de la impresora es requerido', 'error');
        return;
    }

    if (newConfig.max_copies < 1 || newConfig.max_copies > 1000) {
        showToast('Las copias máximas deben estar entre 1 y 1000', 'error');
        return;
    }

    if (newConfig.max_file_size_mb < 1 || newConfig.max_file_size_mb > 500) {
        showToast('El tamaño máximo debe estar entre 1 y 500 MB', 'error');
        return;
    }

    if (newConfig.server_port < 1024 || newConfig.server_port > 65535) {
        showToast('El puerto debe estar entre 1024 y 65535', 'error');
        return;
    }

    setLoading(elements.btnSave, true);

    try {
        const response = await fetch('/api/config', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(newConfig)
        });

        const data = await response.json();

        if (data.success) {
            showToast('Configuración guardada correctamente', 'success');
            config = { ...config, ...newConfig };
        } else {
            showToast(data.error || 'Error al guardar', 'error');
        }
    } catch (error) {
        showToast('Error de conexión', 'error');
    } finally {
        setLoading(elements.btnSave, false);
    }
}

// ===== EVENT LISTENERS =====
elements.btnRefreshPrinters.addEventListener('click', loadPrinters);
elements.btnTestPrinter.addEventListener('click', testPrinter);
elements.btnSave.addEventListener('click', saveConfig);

// Permitir guardar con Ctrl+S
document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        saveConfig();
    }
});

// ===== INICIALIZACIÓN =====
loadConfig();
loadPrinters();
