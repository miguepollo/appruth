#!/bin/bash
# Script para iniciar AppRuth

echo "🖨️  Iniciando AppRuth - Sistema de Impresión"
echo "============================================"

# Verificar si Python 3 está instalado
if ! command -v python3 &> /dev/null; then
    echo "❌ Python 3 no está instalado"
    exit 1
fi

# Verificar si Flask está instalado
if ! python3 -c "import flask" 2>/dev/null; then
    echo "📦 Instalando dependencias..."
    pip3 install -r requirements.txt
fi

# Crear directorio de uploads si no existe
mkdir -p uploads

echo "🚀 Iniciando servidor en http://localhost:5000"
echo ""
echo "Presiona Ctrl+C para detener el servidor"
echo ""

python3 app.py
