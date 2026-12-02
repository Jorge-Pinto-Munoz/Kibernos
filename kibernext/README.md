# KiberNext — El talento sigue avanzando

Prototipo funcional de la plataforma de movilidad y reubicación de talento de Kibernum.
**Todos los datos son sintéticos** (45 profesionales, 10 empresas, 15 oportunidades, 6 squads). No cargues datos reales.

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # 65 pruebas (privacidad, RBAC, matching, métricas, CSV, recorrido de aceptación)
npm run build
```

Entra por **Acceso privado** (`#/acceso`): elige un cliente, un profesional o un rol del Control Center. «Restablecer demo» vuelve al estado inicial.

## Recorrido de aceptación (probado en navegador y en tests)
Cliente (Banco Andino) → explora → busca Java + Spring Boot + Oracle → abre Talent Passport → guarda perfiles → manifiesta interés/solicita conversación → Talent Acquisition la ve en *Solicitudes* → crea la oportunidad (vincula profesionales) → el profesional la ve en *My Next Challenge* y manifiesta interés → el pipeline avanza (Presentado → Entrevista → Oferta → Confirmada → Asignación iniciada) → el dashboard refleja la reubicación.

## Enfoque: landing sin login y sin datos del cliente
El cliente **no crea cuenta ni deja datos**: entra, explora perfiles, los compara (hasta 4), arma su selección (hasta 12) y la descarga en Excel (hoja «Resumen» + hoja «Perfiles»). Para avanzar genera un **código de selección** (SEL-XXXXX) y lo entrega a Kibernum por su canal; Comercial lo busca en el Control Center, lo asocia a una empresa y se abre la solicitud. **Kibernum es el puente**: los perfiles se identifican solo con un código (KN-101) y **nunca muestran nombre, foto, video, CV ni datos de contacto**, para evitar que el cliente contacte a las personas por fuera. Las condiciones de lanzamiento (p. ej. 50 % el mes 1, mínimo 6 meses) y el canal de contacto de Kibernum se editan en Control Center → Condiciones comerciales; son solo porcentajes, sin tarifas por persona.

## Selección de talento, descargas y diseño
El cliente **selecciona** perfiles (no hay «carrito») y una barra flotante le ofrece **Descargar información**: hoja resumen en PDF, **CV anónimo de Kibernum** (sin nombre ni contacto, generado solo con lo autorizado), ZIP con varios CV, Excel, y compartir por WhatsApp, correo o la hoja nativa del teléfono. Interfaz rehecha mobile-first con la marca Kibernum (Poppins, tinta, verde y lila pastel, radio 6 px, sin sombras ni degradados).

## Agenda tu cita (entrevistas sin vueltas)
El cliente elige a quién entrevistar, propone **dos horarios** (bloques de **30 minutos**, lunes a viernes, **09:00 a 17:30**, desde mañana, dos bloques distintos) y deja nombre, organización y **correo** (ahí llega la invitación; el teléfono es opcional). **Todas las entrevistas son por Microsoft Teams.** Kibernum recibe un **correo con los perfiles (solo códigos), los dos horarios y el contacto**; en el Control Center (Solicitudes) Talent Acquisition **acepta** (se crea el prospecto, la oportunidad y se consulta a cada profesional), y **confirma un horario solo cuando al menos un profesional manifestó interés**; el cliente recibe el correo de confirmación. **Los correos son simulados** (bandeja visible en Solicitudes): el envío real requiere conectar Power Automate/SMTP. Los nombres de los profesionales no se usan en la vista de cliente ni en correos; en el Control Center solo aparecen en la ficha del profesional.

## Etiqueta de selección y buzón «Talento seleccionado»
Cada perfil tiene una **etiqueta** (como favoritos en redes): al tocarla, un chip con el código vuela hasta el buzón fijo «Talento seleccionado», desde donde se compara, se descarga o se agenda. La landing lo explica en la primera pantalla. Se pueden elegir perfiles por separado o armar un squad. **Descuento escalonado:** 1 talento 50 %, 2 talentos 60 %, 3 o más 70 % el primer mes (tope 70 %); los meses siguientes escalan en proporción. Editable en Control Center → Condiciones comerciales.

## Novedades
- **Costos y rentabilidad** (`#/control/costos`, solo Service Manager): costo empresa, días sin asignación, costo acumulado y costo evitado. Aislado de la vista de cliente y del matching; consultas auditadas.
- **Sistema de diseño** (`#/diseno`): tokens, componentes reales y pantallas a escritorio/tablet/móvil.
- **Validador de Excel (6 hojas) y CVs** en Importar, con informe de calidad.
- **Plantillas de carga** en `plantillas/` y guía en `docs/CARGA_DE_DATOS.md`; ruta en `docs/PROXIMOS_PASOS.md`.

## Qué incluye
| Área | Estado |
|---|---|
| Home, Talent Explorer (filtros, búsqueda semántica básica, rotación equitativa, estados vacíos inteligentes), Talent Cards, Talent Passport | ✅ |
| Mis selecciones (notas, comparación sin puntajes, compartir en la organización), solicitudes e interés mutuo (Reverse Recruiting) | ✅ |
| Talent DNA (mapa SVG + lista accesible móvil), Concierge, Build Your Squad | ✅ (Concierge = **reglas, sin IA**) |
| Portal del profesional (perfil, consentimiento granular, oportunidades, aprendizaje) | ✅ |
| Control Center: dashboard calculado, embudo con respaldo, pipeline Kanban/tabla, profesionales, importación CSV, Talent Radar (matching inverso y alertas), clientes, auditoría y matriz de permisos | ✅ |
| Talent Opportunity Day, gestión avanzada de aprendizaje, satisfacción, margen, permanencia 30/60/90 | ⏳ identificado en pantalla como **no implementado / sin datos** |
| Importación directa .xlsx, Microsoft Forms/Graph/OneDrive, CRM, proveedor de IA, fotos/videos/CV reales | ⏳ **no implementado ni simulado** |

## Arquitectura
- `src/domain`: reglas puras (tipos, permisos, **vista de cliente**, matching, búsqueda, métricas, CSV).
- `src/services`: `api.ts` aplica RBAC, reglas de negocio, consentimiento y auditoría; `store.ts` persiste en `localStorage`. Es la costura para sustituir por Supabase.
- `supabase/migrations/0001_schema.sql`: modelo relacional completo + **RLS**, vista `client_talent`, triggers de reglas de pipeline y de publicación, anonimización. *No desplegado ni probado.*
- Estilos propios con tokens CSS en `src/styles/app.css` (ajustables a la marca oficial). Gráficos y mapa en SVG nativo (sin Recharts/React Flow/Framer/Tailwind/shadcn: decisión para entrega rápida y control de accesibilidad).

## Principios implementados
Sin rankings, puntajes, swipe ni orden por precio/popularidad · rotación equitativa entre coincidencias equivalentes · matching sobre una lista cerrada de campos (no nombre, foto ni datos personales) · «sin información» ≠ «no cumple» · no se presenta a un cliente sin interés del profesional · publicar exige consentimiento + validación de TA · consentimiento versionado y revocable (retira visibilidad al instante) · datos internos (notas, entrevistas, responsables) nunca en la vista de cliente · agregados públicos con supresión de celdas pequeñas · reubicación = *Asignación iniciada*, separada de oferta y confirmación.

## Supuestos (ver también `docs/ASSUMPTIONS.md`)
Autenticación simulada; datos en el navegador; familias derivadas de un catálogo; línea base de 60 días configurable para «días evitados»; Excel entra como CSV o celdas pegadas.

## Seguridad y legal
Un prototipo frontend **no ofrece seguridad de producción**. No se declara cumplimiento de la Ley 19.628 / 21.719 ni certificación alguna; requiere revisión jurídica y de seguridad corporativa antes de usar datos reales.
