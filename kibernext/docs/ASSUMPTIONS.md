# Supuestos y decisiones
1. Vite + React + TS en vez de Next.js: prototipo SPA con `HashRouter`, sin servidor.
2. Sin Tailwind/shadcn/Recharts/React Flow/Framer Motion: CSS con tokens + SVG nativo; menos dependencias y control de accesibilidad (WCAG 2.2 AA verificado con axe en todas las pantallas).
3. Identidad visible: nombre solo si el profesional lo autoriza; si no, código `KN-1xx`. Fotos/videos/CV: opcionales; el prototipo no incluye archivos reales.
4. Empresa en la oportunidad: el profesional ve el sector hasta que expresa interés.
5. Presentar a un cliente exige interés del profesional; «Reubicación» del embudo = Asignación iniciada con fecha pasada.
6. Matching: obligatorias → categoría; deseables y preferencias afectan solo el agrupamiento; ausencia de dato = «sin información».
7. Al iniciar una asignación el perfil pasa a «Pausado» y se cierran sus otras oportunidades abiertas.
8. Métricas sin fuente (margen, satisfacción, permanencia) se muestran como «sin datos» en lugar de inventarse.
9. Pendiente antes de producción: backend Supabase + RLS probada, Auth/SSO/MFA, almacenamiento privado, revisión legal, pruebas de penetración, protección contra prompt injection en CV antes de usar IA.
10. Costos: viven en `state.costs` (nunca en `Professional`); solo Service Manager los ve; Delivery y TA ven únicamente días sin asignación y prioridad. Admin (seguridad) no ve sueldos: separación de funciones.
11. Costo empresa = renta bruta × (1 + aportes % + provisiones %). Los porcentajes (7 % y 8 %) son **placeholders** a validar por Finanzas/RR.HH.; no son tasas legales verificadas.
12. Rentabilidad: sin datos de facturación no hay punto de equilibrio real; se usa un umbral configurable (días y monto acumulado).
13. Lenguaje de interfaz: «días sin asignación» y «prioridad de reubicación»; se evita «banca» y «finiquito».
14. Landing sin login: explorar/comparar/exportar es público para quien tenga el enlace. **Decisión pendiente:** acceso abierto vs. enlace privado por prospecto (recomendado antes de datos reales).
15. Anti-bypass: el cliente ve solo el código del perfil. Nombre, foto, video y CV nunca se exponen (la vista de cliente los fuerza a vacío aunque exista consentimiento). Las opciones de consentimiento «mostrar nombre/foto/video» quedaron obsoletas; «CV bajo solicitud» significa que Kibernum puede compartirlo con autorización específica. Limitación: la trayectoria, el stack y las industrias podrían permitir inferir identidad en casos muy particulares; revisar con TA/Legal.
16. Sin formulario ni correo del cliente: se usa un código de selección anónimo (SEL-XXXXX) que Comercial asocia a una empresa cuando el cliente se contacta por el canal de Kibernum (configurable; sin enlace por defecto). Consecuencia: Kibernum no ve quién generó el código hasta que el cliente se comunica.
17. Condiciones comerciales: 50/25/10 % con mínimo 6 meses son ejemplos editables; solo porcentajes. Descuento promedio = suma de descuentos / meses; «equivale a X meses sin costo» = suma/100.
18. Excel exportado: hoja «Resumen» (con código de selección y plan) + «Perfiles» (solo códigos). No incluye CV ni datos de contacto.
19. CV descargable = CV **anónimo de Kibernum** generado desde la vista autorizada (código, trayectoria genérica, proyectos, certificaciones). No es el CV original, que tiene nombre y contacto. Solo para perfiles con consentimiento «CV» (compartir versión anónima). En producción se podrá generar desde el CV original con redacción automática + revisión de Talent Acquisition.
20. Compartir por WhatsApp/correo envía solo texto con códigos (`wa.me`/`mailto`), sin adjuntos; el PDF se comparte como archivo solo donde el navegador lo permita (Web Share). Los PDF usan tipografía estándar (Helvetica) por no incrustar Poppins.
21. Estilo: se adopta el sistema de marca Kibernum por sobre cualquier estilo genérico; el verde/lila son superficies, y el verde oscuro #3F6B38 (derivado) solo para marcas de verificación.
