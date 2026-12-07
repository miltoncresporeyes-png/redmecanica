#!/bin/sh
# Revisa vulnerabilidades de dependencias (lo mismo que alerta Hostinger).
# Falla con críticas; las altas se muestran como aviso.
# Si un paquete vulnerable está fijado en "overrides" del package.json raíz,
# hay que subir ese override: npm no lo actualiza solo.
cd "$(dirname "$0")/.." || exit 1
echo "Revisando dependencias (npm audit, solo producción)..."
if ! npm audit --omit=dev --audit-level=critical >/dev/null 2>&1; then
  npm audit --omit=dev 2>/dev/null | tail -25
  echo ""
  echo "✖ Hay vulnerabilidades CRÍTICAS. Actualiza (npm update <paquete>, o sube el override) antes de hacer commit."
  exit 1
fi
npm audit --omit=dev 2>/dev/null | grep -E "vulnerabilities|No known" || true
echo "✔ Sin críticas. Revisa las altas con: npm audit --omit=dev"
