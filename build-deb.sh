#!/bin/bash
# Script para construir el paquete .deb de AppRuth

set -e

VERSION="1.2.4"
PACKAGE="appruth"
WORK_DIR="$(pwd)"
BUILD_DIR="${WORK_DIR}/build"
DEBIAN_DIR="${WORK_DIR}/debian"

echo "📦 Construyendo paquete .deb para AppRuth v${VERSION}"
echo "========================================"

# Verificar dependencias
echo "🔍 Verificando dependencias..."

for cmd in dpkg-deb fakeroot; do
    if ! command -v $cmd &> /dev/null; then
        echo "❌ Falta: $cmd"
        echo "   Instala con: sudo apt-get install dpkg-dev fakeroot"
        exit 1
    fi
done

# Crear directorio temporal para el paquete
echo "📁 Creando estructura del paquete..."
rm -rf "${BUILD_DIR}"
mkdir -p "${BUILD_DIR}"

# Directorios del sistema de archivos
mkdir -p "${BUILD_DIR}/opt/appruth/templates"
mkdir -p "${BUILD_DIR}/opt/appruth/static"
mkdir -p "${BUILD_DIR}/opt/appruth/uploads"
mkdir -p "${BUILD_DIR}/usr/bin"
mkdir -p "${BUILD_DIR}/lib/systemd/system"
mkdir -p "${BUILD_DIR}/etc/appruth"
mkdir -p "${BUILD_DIR}/DEBIAN"

# Copiar archivos de la aplicación
echo "📄 Copiando archivos..."
cp app.py "${BUILD_DIR}/opt/appruth/"
cp requirements.txt "${BUILD_DIR}/opt/appruth/"
cp templates/*.html "${BUILD_DIR}/opt/appruth/templates/"
cp static/* "${BUILD_DIR}/opt/appruth/static/"

# Copiar archivos de configuración opcionales si existen
if [ -f debian/config.toml ]; then
    cp debian/config.toml "${BUILD_DIR}/etc/appruth/"
fi

# Copiar scripts de control
cp debian/postinst "${BUILD_DIR}/DEBIAN/"
cp debian/prerm "${BUILD_DIR}/DEBIAN/"
cp debian/appruth-wrapper "${BUILD_DIR}/usr/bin/appruth"
cp debian/appruth.service "${BUILD_DIR}/lib/systemd/system/"


# Crear archivo de control DEBIAN
cat > "${BUILD_DIR}/DEBIAN/control" << EOF
Package: ${PACKAGE}
Version: ${VERSION}
Section: utils
Priority: optional
Architecture: all
Depends: python3, python3-flask, python3-img2pdf, cups-client, adduser
Maintainer: Gatitotecnico <gatitotecnico4@gmail.com>
Description: Inter3para impresión Ricoh
 AppRuth es una aplicación web moderna que permite imprimir archivos
 en impresoras Ricoh configuradas en CUPS.
 .
 Características:
  - Interfaz web intuitiva con arrastrar y soltar
  - Impresión en blanco y negro o color
  - Impresión a una cara o doble cara
  - Múltiples copias con un solo clic
EOF

# Permisos correctos
chmod 755 "${BUILD_DIR}/DEBIAN/postinst"
chmod 755 "${BUILD_DIR}/DEBIAN/prerm"
chmod 755 "${BUILD_DIR}/usr/bin/appruth"
chmod 644 "${BUILD_DIR}/lib/systemd/system/appruth.service"

# Permisos de uploads (777 por compatibilidad, pero el usuario del servicio es appruth)
chmod 775 "${BUILD_DIR}/opt/appruth/uploads"

# Calcular tamaño instalado
INSTALLED_SIZE=$(du -sk "${BUILD_DIR}" | cut -f1)
echo "Installed-Size: ${INSTALLED_SIZE}" >> "${BUILD_DIR}/DEBIAN/control"

# Crear md5sums
echo "📝 Generando md5sums..."
cd "${BUILD_DIR}"
find . -type f ! -path './DEBIAN/*' -exec md5sum {} \; | sed 's|^\./||' > DEBIAN/md5sums 2>/dev/null || true
cd "${WORK_DIR}"

# Construir el paquete
echo "🔨 Construyendo paquete .deb..."
DEB_FILE="${PACKAGE}_${VERSION}_all.deb"

fakeroot dpkg-deb --build "${BUILD_DIR}" "${DEB_FILE}"

# Verificar el paquete
echo "✅ Verificando paquete..."
dpkg-deb --info "${DEB_FILE}"
dpkg-deb --contents "${DEB_FILE}" | head -20

# Limpiar
rm -rf "${BUILD_DIR}"

echo ""
echo "========================================"
echo "✅ Paquete construido exitosamente!"
echo "========================================"
echo ""
echo "Archivo: ${DEB_FILE}"
echo "Tamaño: $(du -h "${DEB_FILE}" | cut -f1)"
echo ""
echo "Para instalar:"
echo "  sudo dpkg -i ${DEB_FILE}"
echo "  sudo apt-get install -f -y # Por si falta dependencias"
echo ""
echo "Para desinstalar:"
echo "  sudo apt purge appruth"
echo ""
