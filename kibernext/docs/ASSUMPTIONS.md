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
