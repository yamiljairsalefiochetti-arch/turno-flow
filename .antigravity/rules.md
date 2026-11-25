# Reglas del Proyecto — TurnoFlow (SaaS Multi-Tenant de Turnos y Fila Virtual)

## 1. Idioma y Comunicación
- Responde siempre en **español**.
- Nombra variables, funciones, componentes, tablas y rutas de API en **inglés** (estándar técnico).
- Escribe los textos visibles para el usuario final (UI, mensajes de error, validaciones, estados de turno) en **español**.

## 2. Stack Tecnológico y Estructura
- **Frontend (`/client`):** React (componentes funcionales con Hooks), Vite, Tailwind CSS, Lucide React y `socket.io-client`.
- **Backend (`/server`):** Node.js + Express, Socket.io y Zod para validación de esquemas, organizado por capas (`routes/`, `controllers/`, `services/`, `middlewares/`, `db/`).
- **Principios:** Aplica separación de responsabilidades (SOLID). No mezcles lógica de negocio, conexiones de Socket.io ni llamadas `fetch`/`axios` directamente dentro de componentes visuales complejos; extráelos a *custom hooks* (`hooks/`) o servicios (`services/`).

## 3. Reglas Específicas del Dominio (Críticas)
- **Multi-tenancy estricto:** Toda consulta, mutación o sala de WebSocket (`room`) relacionada con servicios, horarios, turnos o fila virtual debe filtrarse y aislarse obligatoriamente por `businessSlug` o `businessId`. Nunca expongas datos cruzados entre distintos comercios.
- **Control de concurrencia y disponibilidad:** La creación de un turno (`POST`) debe validar que el horario siga disponible dentro de una **transacción atómica** en base de datos antes de confirmar la reserva, devolviendo HTTP `409 Conflict` si otro usuario ocupó el turno milisegundos antes.
- **Sincronización en tiempo real:** Cada cambio de estado en un turno (`CONFIRMED`, `WAITING`, `IN_PROGRESS`, `COMPLETED`, `CANCELLED`) debe emitir un evento vía Socket.io únicamente a la sala del comercio correspondiente (`businessSlug`) para actualizar la posición en fila de los clientes sin recargar la página.

## 4. Convenciones de Código
- **Componentes React:** `PascalCase` (`BookingCalendar.jsx`, `LiveQueueCard.jsx`). Mantén los componentes enfocados y por debajo de 150–200 líneas.
- **Funciones, variables y hooks:** `camelCase` (`useQueueSocket.js`, `calculateAvailableSlots`).
- **Archivos de utilidad/servicios:** `camelCase` o `kebab-case` consistente en todo el repositorio.
- **Manejo de errores:**
  - En backend: usa bloques `try/catch` y un middleware centralizado de errores; nunca dejes promesas sin capturar y devuelve códigos HTTP semánticos (`200`, `201`, `400`, `404`, `409`, `500`).
  - En frontend: maneja siempre los estados de `loading`, `error` y `empty` en peticiones asíncronas y reconexiones de Socket.io.

## 5. Diseño UI y Tailwind CSS
- Diseño **mobile-first** y totalmente responsivo (priorizando que un cliente pueda sacar turno o ver su ticket desde el celular con una mano).
- Usa exclusivamente clases utilitarias de **Tailwind CSS**; evita escribir CSS personalizado salvo que sea estrictamente necesario.
- **Estética y paleta visual:** Interfaz moderna de alto contraste (modo oscuro o claro limpio con acentos vibrantes como amarillo solar `#FCE762` o azul eléctrico). **Evita colores morados o violetas** por defecto en fondos, botones o degradados.

## 6. Seguridad y Buenas Prácticas
- **Nunca** incluyas claves de API, tokens ni credenciales en el código fuente; usa siempre variables de entorno (`process.env` / `import.meta.env`) y asegúrate de que `.env` esté en `.gitignore`.
- Valida y sanitiza todos los datos de entrada (`req.body`, `req.params`, `req.query`) con **Zod** en el backend antes de procesarlos.

## 7. Reglas de Ejecución para el Agente
- Antes de crear archivos nuevos, revisa los directorios existentes para reutilizar componentes, utilidades o middlewares ya creados.
- Limita tus ediciones estrictamente a los archivos necesarios para la tarea solicitada; no refactorices archivos no relacionados sin pedir confirmación.
- Cuando ejecutes comandos en terminal, verifica que no queden procesos duplicados ocupando puertos locales.
