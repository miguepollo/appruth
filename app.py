#!/usr/bin/env python3
"""
AppRuth - Aplicación de impresión web
Interfaz para imprimir archivos en impresora Ricoh con varias opciones
"""

import os
import json
import subprocess
from pathlib import Path

from flask import Flask, render_template, request, jsonify, send_from_directory
from werkzeug.utils import secure_filename

app = Flask(__name__)

# Determinar directorio de configuración
if Path('/opt/appruth').exists():
    BASE_DIR = Path('/opt/appruth')
    CONFIG_FILE = Path('/etc/appruth/config.json')
else:
    BASE_DIR = Path(__file__).parent
    CONFIG_FILE = BASE_DIR / 'config.json'

# Configuración por defecto
DEFAULT_CONFIG = {
    'printer_name': 'RicohLinux',
    'max_copies': 100,
    'max_file_size_mb': 100,
    'server_port': 5000,
    'server_host': '0.0.0.0',
    'debug': False
}

# Código de usuario fijo (no configurable)
USER_CODE = '0312'

# Configuración global
current_config = {}


def load_config():
    """Carga configuración desde archivo JSON"""
    global current_config, PRINTER_NAME

    current_config = DEFAULT_CONFIG.copy()

    if CONFIG_FILE.exists():
        try:
            with open(CONFIG_FILE, 'r') as f:
                saved_config = json.load(f)
                current_config.update(saved_config)
        except Exception as e:
            print(f"Error cargando configuración: {e}")

    PRINTER_NAME = current_config['printer_name']
    return current_config


def save_config(new_config):
    """Guarda configuración en archivo JSON"""
    global current_config, PRINTER_NAME

    # Validar y actualizar
    for key in DEFAULT_CONFIG:
        if key in new_config:
            current_config[key] = new_config[key]

    # Guardar en archivo
    try:
        CONFIG_FILE.parent.mkdir(parents=True, exist_ok=True)
        with open(CONFIG_FILE, 'w') as f:
            json.dump(current_config, f, indent=2)
        PRINTER_NAME = current_config['printer_name']
        return True, "Configuración guardada correctamente"
    except PermissionError:
        return False, "Error: permisos insuficientes para guardar en /etc/appruth (ejecuta como root)"
    except Exception as e:
        return False, f"Error guardando configuración: {e}"


def get_available_printers():
    """Obtiene lista de impresoras disponibles"""
    try:
        result = subprocess.run(
            ['lpstat', '-p'],
            capture_output=True,
            text=True,
            timeout=5
        )
        printers = []
        for line in result.stdout.split('\n'):
            if line.startswith('printer'):
                parts = line.split()
                if len(parts) >= 2:
                    printer_name = parts[1]
                    status = " ".join(parts[3:]) if len(parts) > 3 else "Desconocido"
                    enabled = len(parts) > 2 and parts[2].lower() == 'enabled'
                    printers.append({
                        'name': printer_name,
                        'status': status,
                        'enabled': enabled
                    })
        return printers
    except Exception as e:
        return []


# Cargar configuración al inicio
load_config()

# Configurar Flask
app.config['UPLOAD_FOLDER'] = str(BASE_DIR / 'uploads')
app.config['MAX_CONTENT_LENGTH'] = current_config['max_file_size_mb'] * 1024 * 1024
app.config['ALLOWED_EXTENSIONS'] = {'pdf', 'txt', 'png', 'jpg', 'jpeg', 'gif'}

PRINTER_NAME = current_config['printer_name']


def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in app.config['ALLOWED_EXTENSIONS']


def print_file(file_path, copies=1, color=False, duplex=False, user_code=None):
    """
    Ejecuta el comando lp con las opciones especificadas
    """
    # Usar siempre el código fijo
    user_code = USER_CODE

    # Construir el comando lp
    cmd = [
        'lp',
        '-d', PRINTER_NAME,
        '-o', f'ColorModel={"Gray" if not color else "Color"}',
        '-o', f'UserCode={user_code}',
        '-n', str(copies)
    ]

    # Añadir opción de duplex
    if duplex:
        cmd.extend(['-o', 'sides=two-sided-long-edge'])
    else:
        cmd.extend(['-o', 'sides=one-sided'])

    cmd.append(file_path)

    print(f"Ejecutando comando: {' '.join(cmd)}")

    try:
        result = subprocess.run(
            cmd,
            capture_output=True,
            text=True,
            timeout=30
        )

        if result.returncode == 0:
            return {
                'success': True,
                'message': 'Archivo enviado a imprimir correctamente',
                'job_id': result.stdout.strip() if result.stdout else 'Desconocido'
            }
        else:
            return {
                'success': False,
                'error': result.stderr or 'Error desconocido al imprimir'
            }

    except subprocess.TimeoutExpired:
        return {
            'success': False,
            'error': 'Tiempo de espera agotado al enviar el trabajo de impresión'
        }
    except Exception as e:
        return {
            'success': False,
            'error': f'Error: {str(e)}'
        }


# ==================== RUTAS ====================

@app.route('/')
def index():
    # Incluir el código fijo para visualización
    template_config = current_config.copy()
    template_config['default_user_code'] = USER_CODE
    return render_template('index.html', config=template_config)


@app.route('/settings')
def settings():
    # Incluir el código fijo para visualización
    template_config = current_config.copy()
    template_config['default_user_code'] = USER_CODE
    return render_template('settings.html', config=template_config)


@app.route('/api/config', methods=['GET'])
def get_config():
    """Obtiene configuración actual"""
    load_config()
    # Incluir el código fijo solo para visualización (no se puede modificar)
    response_config = current_config.copy()
    response_config['default_user_code'] = USER_CODE
    return jsonify({
        'success': True,
        'config': response_config
    })


@app.route('/api/config', methods=['POST'])
def update_config():
    """Actualiza configuración"""
    try:
        new_config = request.json

        # El código de usuario no se puede cambiar, eliminar si está presente
        if 'default_user_code' in new_config:
            del new_config['default_user_code']

        # Validaciones
        if 'printer_name' in new_config and not new_config['printer_name'].strip():
            return jsonify({'success': False, 'error': 'El nombre de la impresora es requerido'}), 400

        if 'max_copies' in new_config:
            max_copies = int(new_config['max_copies'])
            if max_copies < 1 or max_copies > 1000:
                return jsonify({'success': False, 'error': 'Las copias máximas deben estar entre 1 y 1000'}), 400

        if 'max_file_size_mb' in new_config:
            size_mb = int(new_config['max_file_size_mb'])
            if size_mb < 1 or size_mb > 500:
                return jsonify({'success': False, 'error': 'El tamaño máximo debe estar entre 1 y 500 MB'}), 400

        if 'server_port' in new_config:
            port = int(new_config['server_port'])
            if port < 1024 or port > 65535:
                return jsonify({'success': False, 'error': 'El puerto debe estar entre 1024 y 65535'}), 400

        success, message = save_config(new_config)

        if success:
            # Actualizar límite de tamaño de archivo
            app.config['MAX_CONTENT_LENGTH'] = current_config['max_file_size_mb'] * 1024 * 1024

        return jsonify({'success': success, 'message': message})

    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500


@app.route('/api/printers', methods=['GET'])
def list_printers():
    """Lista impresoras disponibles"""
    printers = get_available_printers()
    return jsonify({
        'success': True,
        'printers': printers,
        'current': PRINTER_NAME
    })


@app.route('/api/test-print', methods=['POST'])
def test_printer():
    """Prueba de conexión con la impresora"""
    try:
        printer_name = request.json.get('printer_name', PRINTER_NAME)
        result = subprocess.run(
            ['lpq', '-P', printer_name],
            capture_output=True,
            text=True,
            timeout=5
        )

        if result.returncode == 0 or 'no entries' in result.stdout.lower():
            return jsonify({
                'success': True,
                'message': f'Conexión exitosa con {printer_name}'
            })
        else:
            return jsonify({
                'success': False,
                'error': result.stderr or 'Error de conexión'
            })

    except Exception as e:
        return jsonify({'success': False, 'error': str(e)})


@app.route('/print', methods=['POST'])
def print_document():
    """Endpoint para imprimir un archivo"""

    # Recargar configuración por si cambió
    load_config()

    if 'file' not in request.files:
        return jsonify({'success': False, 'error': 'No se proporcionó ningún archivo'}), 400

    file = request.files['file']

    if file.filename == '':
        return jsonify({'success': False, 'error': 'No se seleccionó ningún archivo'}), 400

    if not allowed_file(file.filename):
        return jsonify({
            'success': False,
            'error': f'Tipo de archivo no permitido. Use: {", ".join(app.config["ALLOWED_EXTENSIONS"])}'
        }), 400

    filename = secure_filename(file.filename)
    filepath = os.path.join(app.config['UPLOAD_FOLDER'], filename)

    try:
        file.save(filepath)

        copies = int(request.form.get('copies', 1))
        color = request.form.get('color', 'false').lower() == 'true'
        duplex = request.form.get('duplex', 'false').lower() == 'true'
        # El código de usuario es fijo, se ignora cualquier valor del formulario
        user_code = USER_CODE

        if copies < 1 or copies > current_config['max_copies']:
            return jsonify({'success': False, 'error': f'El número de copias debe estar entre 1 y {current_config["max_copies"]}'}), 400

        result = print_file(filepath, copies, color, duplex, user_code)

        try:
            os.remove(filepath)
        except:
            pass

        if result['success']:
            return jsonify(result)
        else:
            return jsonify(result), 500

    except Exception as e:
        try:
            if os.path.exists(filepath):
                os.remove(filepath)
        except:
            pass
        return jsonify({'success': False, 'error': str(e)}), 500


@app.route('/uploads/<filename>')
def uploaded_file(filename):
    return send_from_directory(app.config['UPLOAD_FOLDER'], filename)


if __name__ == '__main__':
    os.makedirs(app.config['UPLOAD_FOLDER'], exist_ok=True)

    port = current_config['server_port']
    host = current_config['server_host']
    debug = current_config['debug']

    print(f"Iniciando AppRuth en http://{host}:{port}")
    print(f"Impresora configurada: {PRINTER_NAME}")
    print(f"Configuración: {CONFIG_FILE}")

    app.run(debug=debug, host=host, port=port)
