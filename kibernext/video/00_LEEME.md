# Carpeta de video · Kibernum 30 s

Todo lo necesario para que el editor componga el video. Las pantallas son capturas reales de la app de demostración (perfiles ficticios).

```
video/
├─ 00_LEEME.md                    ← este archivo
├─ guion_30s.md                   ← guion, escenas, tiempos y checklist previo a publicar
├─ voiceover_elevenlabs.txt       ← texto CON etiquetas de interpretación (Eleven v3)
├─ voiceover_sin_etiquetas.txt    ← mismo texto, limpio
├─ subtitulos.srt                 ← subtítulos sincronizados
├─ texto_en_pantalla.md           ← títulos y letra pequeña por escena
├─ storyboard.png                 ← vista general de las 6 escenas
├─ pantallas/
│  ├─ vertical_1080x1920/         ← 9:16 (WhatsApp, Instagram, LinkedIn móvil)
│  └─ horizontal_1920x1080/       ← 16:9 (correo, presentaciones)
└─ clips/                         ← grabaciones en movimiento (mp4 vertical 1080x1920, sin audio)
```

## Orden de uso por escena
1. `01_landing_inicio` · clip `c01_hero`
2. `02a_explorador_java`, `02b_perfil_tecnologias` · clip `c02_explorar`
3. `03a_seleccion_buzon`, `03b_comparar` · clip `c03_seleccion_comparar` (dura ~15 s: usar solo el tramo del toque de la etiqueta y la comparación, ~5 s)
4. `04a_agenda_horarios`, `04b_agenda_confirmada` · clip `c04_agenda`
5. `05_descuento_70`, `05b_descuento_barras` · clip `c05_descuento` (mostrar la letra pequeña ≥ 2 s)
6. `06_cierre`

## Notas
- Las capturas son nítidas (1080×1920 / 1920×1080). Los clips se grabaron a 540×960 y se escalaron a 1080×1920: sirven como borrador; si se quiere máxima nitidez, usar las capturas con movimiento de cámara (zoom suave) en el editor.
- Los clips no tienen audio: el audio sale de ElevenLabs (`voiceover_elevenlabs.txt`).
- Marca: Poppins, tinta #2C2C2B, verde #B9D4B0 y lila #B6AAD1 como fondos. No usar verde ni lila como letra sobre blanco.
- Perfiles ficticios: no mencionarlos como personas reales.

## Video con motion graphics (v6)
- `python3 tools/alinear.py` compara cada mp3 de `audio/` con una voz de referencia de cada frase de `guion_lineas.json` y escribe `alineacion.json` (qué frase es cada audio + tiempo por palabra). Requiere `pip install librosa soundfile scipy espeakng-loader`.
- `python3 build_motion.py` arma `Kibernum-33s_vertical_v6.mp4` (Playwright + ffmpeg) usando `alineacion.json`, `motion/index.html` y la música de `mapping_motion.json`.
- Falta el audio de la frase 1 (gancho). Si lo agregas a `audio/` y repites ambos pasos, la escena inicial queda con voz y subtítulos.

## v7: celular con proporción iPhone
- `node tools/grabar_celular.cjs _tmp/cel` graba la app a 390x797 (2x) con screencast de Chromium y marca los toques; `python3 tools/cuadros30.py` los pasa a 30 fps. Requiere la app en http://127.0.0.1:4173 (`npm run build && npx vite preview --port 4173`).
- `build_motion.py` dibuja el celular (barra de estado, isla, inclinación 3D, flotación, zoom y ondas de toque) y arma `Kibernum-33s_vertical_v7.mp4`.

## v1 minuto (un solo audio)
1. `python3 tools/alinear_pausas.py audio/guion_completo_60s.mp3 guion_trozos_60.json` → `alineacion_completo.json` (usa las pausas del audio como anclas; debe haber 21 tramos de voz = 21 trozos de guion).
2. `node tools/grabar_celular.cjs _tmp/cel && python3 tools/cuadros30.py` → grabaciones de la app a formato iPhone (filtro, descarga, equipo, etc.).
3. `python3 build_motion.py` → `Kibernum-60s_vertical.mp4` (música `mapping_motion.json`). `build_motion_30s.py` es la versión anterior de 30 s.
