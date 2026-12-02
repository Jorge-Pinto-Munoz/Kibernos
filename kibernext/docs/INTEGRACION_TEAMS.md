# Integración con Microsoft Teams (reuniones de entrevista)

**Estado:** diseño listo; NO implementado. Requiere el backend (ver PROXIMOS_PASOS) y autorización de TI de Kibernum.

## Qué hace hoy el prototipo
Al confirmar un horario, el sistema genera el correo de confirmación (simulado) y Kibernum envía la invitación de Teams a mano.

## Qué hará la integración
Al pulsar «Confirmar este horario» en el Control Center, el backend:
1. Crea un evento de calendario con reunión de Teams (Microsoft Graph `POST /users/{buzón}/events` con `isOnlineMeeting: true`, `onlineMeetingProvider: teamsForBusiness`), de 30 minutos en el bloque elegido.
2. Invita al **correo del cliente** (obligatorio en el formulario) y, si se decide, al profesional y al ejecutivo.
3. Guarda el enlace de la reunión en la solicitud y lo incluye en el correo de confirmación.
4. Si la creación falla, no confirma: avisa en pantalla y deja la solicitud en coordinación.

## Decisiones pendientes (con recomendación)
| Decisión | Recomendación | Por qué |
|---|---|---|
| ¿De qué calendario sale la reunión? | **Buzón compartido de Kibernum** (p. ej. entrevistas@…) | No depende de una persona; sirve a todo el equipo |
| ¿Se invita al profesional? | **Sí, a su correo corporativo**, solo cuando ya expresó interés | Ve la reunión en su calendario; el cliente nunca ve su correo ni nombre |
| Identidad del profesional en la invitación | **Solo el código** (KN-101) en el asunto y el cuerpo; el nombre aparece únicamente en su propio calendario | Mantiene el anonimato frente al cliente |
| Zona horaria | America/Santiago | Horario 09:00–17:30 definido por el negocio |

## Lo que debe entregar TI de Kibernum
- Registro de aplicación en Microsoft Entra ID para el backend (sin secretos en el cliente).
- Permisos de aplicación: `Calendars.ReadWrite` (y `OnlineMeetings.ReadWrite.All` si se usan reuniones fuera del evento), con **política de acceso de aplicación** limitada al buzón compartido.
- Buzón compartido (o usuario de servicio) y licencia de Teams.
- Secreto o certificado guardado en el servidor (Key Vault), nunca en el navegador.

## Riesgos y controles
- No exponer enlaces de Teams públicos: solo se envían por correo a los invitados.
- Registrar en auditoría quién confirmó y qué horario.
- Evitar doble reserva: validar disponibilidad del buzón antes de crear el evento (`getSchedule`).
- Feriados: cargar el calendario de feriados de Chile para bloquear días no hábiles (hoy no está cargado).
