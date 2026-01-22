# App de Impresión

Interfaz web moderna para imprimir archivos en impresoras Ricoh (o cualquier impresora CUPS) con opciones de configuración avanzadas.

## Características

- **Arrastrar y soltar** archivos PDF, imágenes y documentos de texto
- Configurar número de copias (1-100)
- Impresión en blanco y negro o color
- Impresión a una cara o doble cara
- **Código de usuario fijo** (`0312`) para autenticación en impresoras Ricoh (no modificable)
- Interfaz responsive para móvil y escritorio
- Configuración persistente mediante interfaz web
- Empaquetado como servicio systemd

## Requisitos del Sistema

- Python 3.7 o superior
- Sistema Linux con CUPS instalado (`lp`, `lpstat`)
- Impresora configurada en CUPS

## Instalación

Existen dos formas de instalar AppRuth:

### Opción 1: Instalar desde paquete .deb (Recomendado)

Esta opción instala AppRuth como un servicio del sistema:

1. **Construir el paquete .deb:**

```bash
./build-deb.sh
```

Esto creará un archivo `appruth_1.0.0_all.deb`.

2. **Instalar el paquete:**

```bash
sudo dpkg -i appruth_1.0.0_all.deb
```

Si faltan dependencias, ejecuta:

```bash
sudo apt-get install -f
```

3. **Verificar que el servicio esté corriendo:**

```bash
sudo systemctl status appruth
```

La aplicación estará disponible en: http://localhost:5000

### Opción 2: Ejecutar desde código fuente

Para desarrollo o pruebas sin instalación permanente:

1. **Instalar dependencias:**

```bash
pip3 install -r requirements.txt
```

O instala las dependencias del sistema:

```bash
sudo apt-get install python3-flask python3-werkzeug cups-client
```

2. **Ejecutar con el script de inicio:**

```bash
./start.sh
```

3. **O ejecutar directamente con Python:**

```bash
python3 app.py
```

## Configuración del Servicio

### Comandos del servicio systemd

```bash
# Iniciar el servicio
sudo systemctl start appruth

# Detener el servicio
sudo systemctl stop appruth

# Reiniciar el servicio
sudo systemctl restart appruth

# Ver estado del servicio
sudo systemctl status appruth

# Ver logs en tiempo real
sudo journalctl -u appruth -f

# Habilitar inicio automático
sudo systemctl enable appruth

# Deshabilitar inicio automático
sudo systemctl disable appruth
```

### Comandos del wrapper (alternativa)

El paquete .deb instala un comando `appruth`:

```bash
appruth {start|stop|restart|status|logs}
```

Nota: Estos comandos requieren sudo para interactuar con systemd.

### Archivo de configuración

La configuración se guarda en:

- **Instalación desde .deb:** `/etc/appruth/config.json`
- **Ejecución desde source:** `./config.json` (en el directorio del proyecto)

El archivo de configuración se puede crear/editar manualmente o desde la interfaz web en http://localhost:5000/settings

### Configuración inicial por defecto

```json
{
  "printer_name": "RicohLinux",
  "max_copies": 100,
  "max_file_size_mb": 100,
  "server_port": 5000,
  "server_host": "0.0.0.0",
  "debug": false
}
```

> **Nota:** El código de usuario (`0312`) está fijo en el código y no se puede modificar desde la configuración. Este valor se define en `app.py` como constante `USER_CODE`.

## Configuración de la Impresora

### Verificar impresoras disponibles

```bash
lpstat -p
```

### Configurar una impresora nueva

Si necesitas añadir una impresora:

```bash
# Usar la interfaz de CUPS
http://localhost:631

# O usar lpadmin
sudo lpadmin -p MiImpresora -E -v socket://192.168.1.100:9100
```

### Cambiar la impresora predeterminada

Opción 1: Desde la interfaz web en `/settings`

Opción 2: Editando el archivo de configuración:

```bash
sudo nano /etc/appruth/config.json
# Cambiar "printer_name" por el nombre de tu impresora
sudo systemctl restart appruth
```

## Comandos lp utilizados

La app genera comandos `lp` con las opciones seleccionadas. El código de usuario (`0312`) se incluye automáticamente en todos los trabajos de impresión:

```bash
# Blanco y negro, una cara
lp -d RicohLinux -o ColorModel=Gray -o UserCode=0312 -n 1 -o sides=one-sided archivo.pdf

# Color, doble cara
lp -d RicohLinux -o ColorModel=Color -o UserCode=0312 -n 2 -o sides=two-sided-long-edge archivo.pdf
```

> **Importante:** El código `UserCode=0312` está harcodeado en la aplicación y se ignora cualquier valor que el usuario intente enviar desde el frontend.

### Nota sobre el modo de color

La aplicación usa `ColorModel=Gray` para blanco y negro y `ColorModel=Color` para color. Estas son las opciones estándar de CUPS.

Si tu impresora Ricoh no respeta estas opciones, puede que necesites usar otros valores según tu driver PPD. Para ver las opciones disponibles de tu impresora:

```bash
lpoptions -p RicohLinux -l | grep -i color
```

Valores alternativos comunes:
- `ColorModel=KGray` o `ColorModel=Black` (blanco y negro)
- `ColorModel=CMYK` o `ColorModel=RGB` (color)

## Código de Usuario

El código de usuario para autenticación en impresoras Ricoh está **fijo** en `0312` y no puede modificarse.

### ¿Por qué es fijo?

El código de usuario está definido como constante en el código fuente (`app.py`) para garantizar que:

1. Todos los trabajos de impresión usen el mismo código de autorización
2. No sea posible cambiar el código desde la interfaz web
3. El código se mantenga consistente incluso si se reinstala o actualiza la configuración

### Cambiar el código de usuario

Si necesitas usar un código diferente, debes modificar el código fuente:

1. Edita el archivo `app.py`:
   ```python
   # Línea ~36
   USER_CODE = '0312'  # Cambia este valor
   ```

2. Si usas el paquete .deb, reconstrúyelo:
   ```bash
   ./build-deb.sh
   sudo dpkg -i appruth_1.0.0_all.deb
   ```

3. Reinicia el servicio:
   ```bash
   sudo systemctl restart appruth
   ```

## Estructura del Proyecto

```
appruth/
├── app.py                  # Backend Flask principal (USER_CODE definido aquí)
├── requirements.txt        # Dependencias Python
├── start.sh               # Script de inicio para desarrollo
├── build-deb.sh           # Script para construir paquete .deb
├── README.md              # Este archivo
├── debian/                # Archivos para empaquetado .deb
│   ├── control           # Metadata del paquete
│   ├── postinst          # Script post-instalación
│   ├── prerm             # Script pre-remoción
│   ├── appruth-wrapper   # Wrapper de comandos
│   ├── appruth.service   # Archivo de servicio systemd
│   └── config.toml       # Configuración de referencia (código fijo)
├── templates/             # Plantillas HTML
│   ├── index.html        # Interfaz principal (código readonly)
│   └── settings.html     # Página de configuración (código disabled)
├── static/                # Archivos estáticos
│   ├── style.css         # Estilos principales
│   ├── settings.css      # Estilos de configuración
│   ├── script.js         # Lógica del frontend
│   └── settings.js       # Lógica de configuración (no envía código)
└── uploads/               # Directorio temporal para archivos
```

## Desinstalación

### Desinstalar el paquete .deb

```bash
sudo apt-get remove appruth
```

Para eliminar también la configuración:

```bash
sudo apt-get purge appruth
sudo rm -rf /etc/appruth
```

## Troubleshooting

### La impresora no responde

Verifica que la impresora está conectada y el nombre es correcto:

```bash
lpstat -p
lpq -P RicohLinux
```

### Error de permisos

Asegúrate de tener permisos para imprimir:

```bash
# Añadir tu usuario al grupo lp
sudo usermod -a -G lp $USER

# Para el servicio systemd, el usuario 'appruth' ya está en el grupo lp
```

### El puerto 5000 está ocupado

Cambia el puerto desde `/settings` o edita `config.json`:

```json
{
  "server_port": 5001
}
```

### El servicio no inicia

Revisa los logs:

```bash
sudo journalctl -u appruth -n 50
```

Verifica que Python 3 y Flask estén instalados:

```bash
python3 --version
python3 -c "import flask; print(flask.__version__)"
```

### Error: "lp: not found"

Instala CUPS:

```bash
sudo apt-get install cups-client cups
```

### Error: "Permission denied" al guardar configuración

Si ejecutas desde código fuente, no podrás guardar en `/etc/appruth`. Ejecuta como root o usa la configuración local.

### Verificar que el servicio escucha en todas las interfaces

```bash
sudo ss -tlnp | grep 5000
```

Deberías ver algo como: `0.0.0.0:5000`

## Desarrollo

Para ejecutar en modo desarrollo con recarga automática:

```bash
# Crear config.json local con debug: true
echo '{"debug": true}' > config.json

# Ejecutar
python3 app.py
```

## Contribuir

Las contribuciones son bienvenidas. Por favor, abre un issue para discutir cambios mayores.

## Licencia

Este proyecto es software libre.
