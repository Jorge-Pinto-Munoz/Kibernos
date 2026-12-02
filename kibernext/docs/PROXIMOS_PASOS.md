# Siguiente etapa, paso a paso
**Paso 0 (hecho):** prototipo navegable + sistema de diseño (`#/diseno`) + plantillas de carga + módulo de costos.

**Paso 1 — Validar diseño y flujos (1 semana).** Recorrer `#/diseno` y la app con Delivery, TA y Comercial. Decisiones a confirmar: (a) quién ve costos (propuesta: solo Service Manager); (b) parámetros de costo empresa con Finanzas/RR.HH.; (c) umbrales de prioridad (hoy 30/60 días y $6.000.000); (d) textos del lenguaje externo; (e) paleta/tipografía oficial de marca.

**Paso 2 — Piloto de datos (1 semana).** Llenar la plantilla con **5 profesionales reales** con consentimiento firmado, más sus CVs. Ajustar columnas según lo que realmente tienen. *No usar datos reales en el prototipo actual: solo en el backend del paso 3.*

**Paso 3 — Backend seguro (2–3 semanas).** Proyecto Supabase corporativo (o alternativa aprobada): aplicar `supabase/migrations/0001_schema.sql`, Auth con invitaciones + MFA, almacenamiento privado para CVs, tabla de costos con política de acceso propia. Pruebas de RLS (cliente A no ve a cliente B; nadie ve costos salvo SM). Revisión jurídica (Ley 19.628 / 21.719) y de seguridad.

**Paso 4 — Carga masiva.** Importador multi-hoja `.xlsx` (6 hojas) + cruce de CVs por `id_profesional` + informe de calidad de datos. Carga de los 40+ profesionales; Talent Acquisition valida habilidades.

**Paso 5 — Activación comercial.** Invitar 3–5 clientes; medir **reubicados efectivos** (North Star).

**Paso 6 — Fase 2.** IA autorizada para el Concierge (con revisión de TA), Microsoft Graph/Forms, notificaciones, permanencia 30/60/90 y satisfacción.
