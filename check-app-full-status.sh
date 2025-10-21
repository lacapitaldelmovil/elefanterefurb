#!/bin/bash

echo "======================================"
echo "   DIAGNÓSTICO COMPLETO DE LA APP"
echo "======================================"
echo ""

echo "1️⃣  PROCESOS ACTIVOS:"
echo "-------------------------------------"
ps aux | grep -E "(tsx|vite|node)" | grep -v grep | head -5
echo ""

echo "2️⃣  PUERTOS EN USO:"
echo "-------------------------------------"
lsof -i :5000 -i :5173 | head -10
echo ""

echo "3️⃣  ESTADO DEL SERVIDOR (Health Check):"
echo "-------------------------------------"
curl -s http://localhost:5000/api/health 2>&1 | head -5
echo ""

echo "4️⃣  ENDPOINT DE PRODUCTOS (Primeros 100 chars):"
echo "-------------------------------------"
curl -s http://localhost:5000/api/products 2>&1 | head -c 200
echo "..."
echo ""

echo "5️⃣  FRONTEND (Vite Dev Server):"
echo "-------------------------------------"
curl -s http://localhost:5173 2>&1 | head -10
echo ""

echo "6️⃣  ERRORES DE TYPESCRIPT:"
echo "-------------------------------------"
cd /home/runner/workspace && npx tsc --noEmit 2>&1 | head -20
echo ""

echo "7️⃣  ÚLTIMAS LÍNEAS DEL OUTPUT DE npm run dev:"
echo "-------------------------------------"
tail -50 /tmp/npm-dev-output.log 2>/dev/null || echo "No hay archivo de log"
echo ""

echo "======================================"
echo "   FIN DEL DIAGNÓSTICO"
echo "======================================"
