# Mi Panel Personal — PWA

Aplicación local de organización financiera para Android, construida con HTML, CSS y JavaScript modular.

## Ejecutar en desarrollo
Abre el proyecto mediante un servidor estático local (no `file://`), por ejemplo:
- VS Code: extensión Live Server
- `python -m http.server 8000`

Después visita `http://localhost:8000`.

## Publicar en GitHub Pages
1. Crea un repositorio y sube el contenido de esta carpeta a la raíz.
2. En Settings → Pages, selecciona Deploy from a branch.
3. Selecciona `main` y `/ (root)`.
4. Abre la URL HTTPS publicada desde Chrome Android.
5. Usa el menú del navegador → Instalar aplicación / Añadir a pantalla de inicio.

## Datos y privacidad
- Los datos se guardan en IndexedDB del navegador/dispositivo.
- No hay cuentas, backend ni sincronización entre dispositivos.
- Exporta periódicamente un respaldo JSON desde Configuración.
- Borrar almacenamiento/datos del navegador puede borrar la base local.
- El Service Worker requiere HTTPS o localhost para funcionar.

## Decisiones de cálculo
- Capital mensual = capital inicial del mes + ingresos del mes.
- Disponible = capital mensual − egresos del mes; puede ser negativo.
- El indicador limita visualmente la aguja entre 0 y 100%, pero el saldo negativo se muestra en texto.
- La gráfica semanal usa la semana lunes-domingo de la fecha seleccionada. La altura de la barra se escala por ingreso máximo y el rojo representa egresos superpuestos; si los egresos superan ingresos, el saldo verde queda en cero.
- El presupuesto por categoría es mensual, pero el consumo visual se calcula con los gastos de la fecha seleccionada, tal como se describe para el módulo diario.
- Los vencimientos se generan individualmente. Marcar como pagado crea un egreso vinculado; revertirlo elimina ese egreso asociado.

## Limitaciones conocidas de esta primera versión
- IndexedDB es local al navegador y no sincroniza automáticamente entre dispositivos.
- La tipografía remota se mejora con Google Fonts cuando hay internet; la app usa fuentes del sistema sin conexión.
- Los iconos SVG funcionan en los navegadores Android modernos; si se requiere máxima compatibilidad de instalación en determinados fabricantes, conviene agregar PNG de 192 y 512 px.
- Al editar un plan recurrente, se regeneran los vencimientos pendientes; los pagos ya pagados se conservan.
