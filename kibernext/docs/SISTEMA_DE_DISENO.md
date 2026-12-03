# SISTEMA DE DISEÑO KIBERNUM (para pegar en una herramienta generadora)

Úsalo como instrucción de sistema. Todo contenido que generes (web, app, landing, slides, video, piezas gráficas) debe seguir estas reglas. Si algo no está definido aquí, elige la opción más sobria y con más aire.

## 1. Esencia de marca
- Marca pública: solo "Kibernum" (nunca "KiberNext" en pantallas públicas).
- Personalidad: sobria, cálida, confiable, humana, tecnológica sin ser fría. Estilo editorial tipo Apple: mucho aire, poco ruido, una idea por pantalla.
- Promesa: "El talento sigue avanzando." Tono: claro, directo, positivo, en español de Chile, tuteo ("Agenda tu entrevista"). Frases cortas. Cero jerga corporativa.
- Prohibido: sombras, degradados decorativos, bordes gruesos de colores, neones, ilustraciones infantiles, emojis en interfaz, mayúsculas gritonas, rankings o puntajes de personas.
- Vocabulario a evitar: "banca", "finiquito", "CV anónimo", "ranking". Usar: "talento", "perfil", "selección de talento", "descargar el CV", "agenda tu cita/entrevista".

## 2. Color (únicos permitidos)
Neutros:
- Fondo: #FFFFFF · Fondo suave: #F4F4F3 · Fondo hundido: #ECEBE9
- Tinta (texto principal y botón primario): #2C2C2B · Tinta 2: #474747 · Tinta 3 (texto secundario): #5F5E5A · Gris: #7C7A75
- Plata (borde de controles): #C2C2C2 · Línea (bordes suaves): #E6E5E3
Acentos (siempre como SUPERFICIE, nunca como color de letra sobre blanco):
- Verde: #B9D4B0 · Verde lavado: #DDE8D7 · Verde salvia: #AEC3A7 · Verde fresco (solo sobre oscuro): #C6ECBB
- Lila: #B6AAD1 · Lila lavado: #ECE8F4 · Lila tinta (texto sobre lila lavado): #4B3F72
Funcionales:
- Verde oscuro de verificación (solo iconos/checks): #3F6B38
- Error: #A4262C sobre #FDEBEC
Reglas de uso:
- 80 % blanco y gris suave, 15 % tinta, 5 % acentos pastel. El verde marca lo positivo/seleccionado/validado; el lila marca lo informativo/complementario.
- Sección oscura: fondo #2C2C2B, texto #FFFFFF, secundario #C2C2C2, bordes #474747, acento #B9D4B0.
- Contraste mínimo WCAG 2.2 AA (4.5:1 texto, 3:1 componentes). Nunca texto #B9D4B0 sobre blanco.

## 3. Tipografía
- Familia única: Poppins (fallback: system-ui, -apple-system, "Segoe UI", Arial, sans-serif). Pesos: 300 (Light), 400, 500 (Medium), 600 (SemiBold).
- Cuerpo: 15 px / 1.6, peso 400 (lead: 16–19 px, peso 300, interlineado 1.65, máx. 60 caracteres de ancho).
- Display (héroe): clamp(36px, 10vw, 72px), peso 300, tracking -0.03em, interlineado 1.06.
- H1: clamp(26px, 6vw, 40px), peso 300, -0.02em. H2: clamp(20px, 4.4vw, 28px), peso 400. H3: 17 px, peso 600.
- Eyebrow (sobretítulo): 12 px, MAYÚSCULAS, tracking +0.10em, peso 600, color tinta 3.
- Cifras grandes (estadísticas): clamp(30px, 8vw, 52px), peso 300, interlineado 1, tracking -0.02em.
- Texto pequeño: 13.5 px · mini: 12.5 px. Nunca bajar de 12 px.
- Énfasis dentro de una frase: peso 600, no cursiva. Resaltado de palabra clave: franja verde #B9D4B0 detrás del 38 % inferior del texto.

## 4. Espaciado, forma y elevación
- Escala base (px): 4, 8, 12, 16, 24, 32, 48, 64. Entre secciones: 56 px móvil / 96–120 px escritorio ("más aire").
- Radio: 6 px en TODO (botones, tarjetas, inputs, cajas). Píldoras 999 px solo para chips, tags y contadores. Bottom sheet: 12 px arriba. Avatar: 6 px (xl 8 px).
- Bordes: 1 px #E6E5E3 (tarjetas) o #C2C2C2 (controles). Seleccionado/hover: borde #2C2C2B.
- Elevación: NINGUNA. Sin sombras ni degradados. La jerarquía se logra con fondo (#FFF / #F4F4F3 / verde lavado / tinta), borde y espacio.
- Gutter lateral: 16 px móvil, 32 px desde 720 px. Ancho máximo de contenido 1180 px.

## 5. Layout y breakpoints
- Mobile-first (base 390 px de ancho). Breakpoints: 340, 720 (tablet), 900/901 (escritorio con menú superior), 980 (3–4 columnas), 1000.
- Grillas: 1 columna en móvil; 2 desde 720; 3–4 desde 980. Estadísticas: 3 cajas en fila incluso en móvil.
- Secciones en "bandas" de fondo alterno: blanco → #F4F4F3 → verde lavado → tinta (oscura). Una idea por banda. Nunca cajas dentro de cajas.
- Navegación móvil: barra inferior fija de 64 px (4 ítems: Perfiles, Mi desafío, Equipo, Selección) con icono + etiqueta de 11.5 px; ítem activo en tinta con marca superior de 3 px. Escritorio: menú superior, sin barra inferior.
- Superficie flotante de selección ("bandeja"): fondo tinta, texto blanco, radio 8 px, 12 px de margen, sobre la barra inferior.

## 6. Componentes
Botones (alto táctil 48 px móvil / 44 px escritorio, padding horizontal 24 px, texto 15 px peso 500, una sola línea, icono 18 px con 10 px de separación):
- Primario: fondo #2C2C2B, texto blanco (hover #000). Acento: fondo #B9D4B0 texto tinta. Secundario: blanco con borde #C2C2C2. Fantasma: sin borde. Peligro: texto #A4262C, borde #DCB3B6.
- Tamaños: sm 40 px, md 48/44, lg 52 px. Estado pressed: fondo verde lavado + borde salvia. Disabled: opacidad .45. Active: scale .98. En móvil los CTA ocupan el ancho completo.
Tarjetas: fondo blanco, borde 1 px #E6E5E3, radio 6, padding 20 px (28 px desde 720). Variante suave: fondo #F4F4F3 sin borde. Seleccionada: borde tinta + anillo interior 1 px tinta.
Chips (filtros/etiquetas interactivas): píldora, padding 7×14, 13.5 px, borde #C2C2C2; activo = fondo tinta, texto blanco. Tags (estado): píldora 12.5 px peso 500 sobre #F4F4F3 / verde lavado (validado) / lila lavado (informativo).
Campos: alto mínimo 48 px, padding 12×14, texto 16 px (evita zoom iOS), borde #C2C2C2, foco = outline 2 px tinta. Etiqueta arriba (13.5 px, peso 500). Error: borde y texto #A4262C + mensaje explicativo.
Alertas: caja con borde izquierdo de 3 px (tinta / lila / verde salvia / gris / rojo) y fondo lavado correspondiente; texto 14 px.
Modal: bottom sheet en móvil (radio 12 px arriba, asa gris 40×4 px, máx. 92 % del alto), centrado en escritorio.
Toast: fondo tinta, texto blanco, radio 6, aparece arriba (nunca sobre la bandeja).
Pestañas: subrayado de 2 px en tinta bajo la activa, alto 48 px. Barra de nivel: 4 segmentos de 8 px de alto, activos en tinta (secundarios en lila). Progreso: 6 px, relleno tinta.
Avatar/código: cuadrado 48 px radio 6 fondo lila lavado (o verde lavado) con iniciales/código 14 px peso 600.
Botón etiqueta (marcador): 44×44, radio 6, borde plata, icono de marcador 20 px; activo = fondo tinta + icono blanco con rebote (escala .6→1.25→1).
Selector segmentado (sobre fondo oscuro): 3 botones de 76 px de alto, borde #474747, activo fondo #B9D4B0 texto tinta.
Esqueleto de carga: franjas #ECEBE9/#F4F4F3 con brillo suave horizontal.
Iconos: línea (stroke) de 1.75–2 px, esquinas redondeadas, 18–24 px, color heredado de la tinta. Sin iconos rellenos salvo el marcador activo y los checks.

## 7. Movimiento
- Curva: cubic-bezier(.2,.7,.2,1). Micro-interacciones 160 ms; entradas de sheet/bandeja 240–260 ms; barras y progreso 400–500 ms.
- Entradas: fade + desplazamiento de 8–12 px. Nada de rebotes largos ni parallax agresivo. Respetar prefers-reduced-motion (sin animaciones).
- Un solo elemento "protagonista" se anima a la vez; el resto espera.

## 8. Accesibilidad (obligatorio)
- WCAG 2.2 AA. Objetivos táctiles ≥ 44–48 px. Foco visible: outline 2 px tinta con offset 3 px. Enlace "saltar al contenido". Etiquetas ARIA en botones de solo icono. Estado nunca solo por color. Texto ≥ 12 px. Sin desbordamiento horizontal en 360 px.

## 9. Contenido y privacidad (reglas de producto)
- Al cliente se le muestran SOLO códigos de perfil (KN-101); nunca nombres, fotos, video ni CV original. Sin rankings ni puntajes. Sin sueldos ni costos.
- Lo validado se indica con tag verde ("Validado TA", "Proyectos", "Certificación"); lo autodeclarado con tag gris.
- Entrevistas: bloques de 30 minutos, lunes a viernes 09:00–17:30, por Microsoft Teams, con dos opciones de horario. Sin contacto directo con profesionales.
- Datos de demostración: etiquetarlos como sintéticos. No afirmar cumplimiento legal ni seguridad de producción.
- Descuento de lanzamiento (porcentajes, nunca tarifas): 1 talento 50 %, 2 talentos 60 %, 3 o más 70 % el primer mes; permanencia mínima de 6 meses; condiciones referenciales y siempre con letra pequeña.

## 10. Imagen, gráficos y datos
- Sin fotos de stock genéricas. Preferir pantallas reales de la plataforma (en marco de celular) y formas planas de color pastel (círculos de #ECE8F4 y #DDE8D7) como fondo decorativo.
- Gráficos: barras horizontales redondeadas 3 px sobre pista #ECEBE9; relleno verde salvia; valores numéricos al lado; máx. 1 color de énfasis por gráfico. Sin 3D ni sombras.

## 11. Extensión para video / motion graphics (vertical 1080×1920, 30 fps)
- Lienzo blanco o #F4F4F3 (escenas de producto), tinta #2C2C2B (descuentos), verde lavado (cierre). Marca "Kibernum" Poppins 600 de 40 px arriba a la izquierda.
- Celular: proporción iPhone 9:19,5, bisel #1C1C1B, isla dinámica, barra de estado 9:41, ancho ≈ 580 px, centrado. Sin barra del navegador ni dirección web. Movimiento: entra desde abajo con inclinación 3D, flota ±6 px, zoom de cámara 1.2–1.45× centrado, onda de toque (aro de 5 px tinta + punto) en cada toque.
- Etiqueta superior (una a la vez): píldora blanca con borde tinta, Poppins 600 de 40 px, sin tapar la interfaz.
- Subtítulos: caja blanca 96 % opaca, radio 6, Poppins 600 de 48 px, palabra activa resaltada con fondo #B9D4B0, máx. 12 palabras, siempre en la parte inferior (y ≈ 1530 px).
- Reglas: una idea por escena; la pantalla queda quieta y con zoom mientras se explica; la navegación entre pantallas dura < 0,5 s; cada elemento aparece en la palabra que se dice; música baja bajo la voz (ducking); letra pequeña legal visible cuando se menciona un descuento.

## 12. Checklist antes de entregar
1. ¿Solo Poppins y la paleta de la sección 2? 2. ¿Radio 6 px, sin sombras ni degradados? 3. ¿Verde/lila como superficie y no como letra? 4. ¿Botones ≥ 44 px, una línea, texto centrado? 5. ¿Mucho aire entre secciones y una idea por banda? 6. ¿Contraste AA y foco visible? 7. ¿Solo códigos KN, sin nombres ni sueldos? 8. ¿Tono tuteo, frases cortas, sin jerga? 9. ¿Marca pública = "Kibernum"?

## 13. Prompt corto para pegar
"Diseña con el sistema Kibernum: Poppins (300/400/500/600), tinta #2C2C2B sobre blanco, superficies pastel verde #B9D4B0/#DDE8D7 y lila #ECE8F4, bordes de 1 px (#E6E5E3), radio 6 px, sin sombras ni degradados, mucho aire, una idea por sección en bandas de fondo alterno, botones de 48 px con texto en una sola línea, iconos de línea, mobile-first, WCAG AA, tono cálido en español de Chile (tuteo), marca solo 'Kibernum'."
