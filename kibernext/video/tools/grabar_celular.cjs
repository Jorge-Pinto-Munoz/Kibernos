// Graba flujos de la app en formato iPhone (390x797 CSS + barra de estado dibujada aparte) con CDP screencast, a 2x.
// Uso: node tools/grabar_celular.cjs <carpeta_salida>   (requiere la app en http://127.0.0.1:4173, `npm run build && npx vite preview --port 4173`)
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const OUT = path.resolve(process.argv[2] || '_tmp/cel'); const B = 'http://127.0.0.1:4173/#';
const wd = n => { const d = new Date(Date.now() + 86400000 * 2); let c = 0; while (c < n) { d.setDate(d.getDate() + 1); if (d.getDay() !== 0 && d.getDay() !== 6) c++; } return d.toISOString().slice(0, 10); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const scroll = (p, y, d = 900) => p.evaluate(({ y, d }) => new Promise(r => { const s = scrollY, t0 = performance.now(); const e = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; const f = t => { const k = Math.min(1, (t - t0) / d); scrollTo(0, s + (y - s) * e(k)); k < 1 ? requestAnimationFrame(f) : r(); }; requestAnimationFrame(f); }), { y, d });
const scenes = {
  expl: async (p, M) => { await p.goto(B + '/explorar?tech=Java'); await sleep(700); M('inicio'); await scroll(p, 330, 1100); await sleep(250);
    const a = p.locator('a', { hasText: 'Ver perfil' }).first(); await scroll(p, (await a.evaluate(e => e.getBoundingClientRect().top + scrollY)) - 560, 900); await sleep(150);
    await M('tap', a); await a.click(); await sleep(650); M('perfil');
    await scroll(p, 1184 - 70, 1000); await sleep(700); M('adn'); await scroll(p, 1184 + 260, 900); await sleep(500); await scroll(p, 2810 - 70, 1100); await sleep(250); M('proy'); await sleep(900); },
  sel: async (p, M) => { await p.goto(B + '/explorar?tech=Java'); await sleep(700); await scroll(p, 330, 900); await sleep(250); M('inicio');
    const bs = p.getByRole('button', { name: /^Seleccionar:/ });
    const tap = async (i, nm) => { const b = bs.nth(i); await b.evaluate(e => e.scrollIntoView({ block: 'center', behavior: 'smooth' })); await sleep(700); await b.evaluate(e => e.scrollIntoView({ block: 'center' })); await sleep(120); await M(nm, b); await b.click(); await sleep(650); };
    await tap(0, 'tap1'); await tap(1, 'tap2'); await tap(2, 'tap3');
    const c = p.locator('.tray').getByRole('link', { name: 'Comparar' }); await M('cmp', c); await c.click(); await sleep(900); M('compara'); await scroll(p, 300, 1100); await sleep(400); await scroll(p, 720, 1200); await sleep(500); },
  age: async (p, M) => { await p.goto(B + '/talento/p-01'); await sleep(900); M('inicio');
    const b = p.locator('main').getByRole('button', { name: 'Agendar entrevista' }).first(); await M('tap', b); await b.click(); await sleep(900); M('modal');
    await p.fill('#d0', wd(1)); await sleep(350); await p.selectOption('#t0', '10:00'); await sleep(450); M('opc1'); await p.fill('#d1', wd(2)); await sleep(350); await p.selectOption('#t1', '15:30'); await sleep(450); M('opc2');
    await p.fill('#cn', 'Camila Rojas'); await p.fill('#co', 'Empresa Cliente'); await p.fill('#ce', 'camila@empresacliente.cl'); await sleep(450);
    const s = p.getByRole('button', { name: 'Solicitar entrevista' }); await M('submit', s); await s.click(); await sleep(900); M('listo'); await sleep(1500); },
  filt: async (p, M) => { await p.goto(B + '/explorar'); await sleep(900); M('inicio');
    const f = p.locator('main').getByRole('button', { name: /Filtros/ }).first(); await M('tapFiltros', f); await f.click(); await sleep(900); M('panel');
    await p.getByPlaceholder('Buscar tecnología').fill('Jav'); await sleep(600);
    const j = p.locator('aside').getByRole('button', { name: /^Java/ }).first(); await M('tapJava', j); await j.click(); await sleep(600);
    const v = p.locator('aside .btn.primary').first(); await M('tapVer', v); await v.click(); await sleep(900); M('lista');
    await p.evaluate(() => scrollTo({ top: 330, behavior: 'smooth' })); await sleep(1100); M('card');
    await M('chips', p.getByText('Spring Boot', { exact: true }).first()); await M('disp', p.getByText(/Disponibilidad inmediata/).first()); await sleep(1300); M('fin'); },
  dwn: async (p, M) => { await p.goto(B + '/explorar?tech=Java'); await sleep(800); await p.evaluate(() => scrollTo(0, 330)); await sleep(500); M('inicio');
    const b = p.getByRole('button', { name: /^Seleccionar:/ }).first(); await b.evaluate(e => e.scrollIntoView({ block: 'center' })); await sleep(300); await M('tapSel', b); await b.click(); await sleep(900); M('tray');
    const d = p.locator('.tray').getByRole('link', { name: /Descargar/ }); await M('tapDesc', d); await d.click(); await sleep(900); M('sel');
    await p.getByText('Llévate tu selección').evaluate(e => { const y = e.getBoundingClientRect().top + scrollY - 90; scrollTo({ top: y, behavior: 'smooth' }); }); await sleep(1100); M('panel');
    await M('resumen', p.getByText('Hoja resumen (PDF)')); await M('cvs', p.getByText(/Descargar CVs/)); await M('share', p.getByText('WhatsApp')); await sleep(1500); M('fin'); },
  squad: async (p, M) => { await p.goto(B + '/equipo'); await sleep(900); M('inicio');
    const c = p.locator('main button').first(); await M('tapSquad', c); await c.click(); await sleep(1000); M('abierto');
    await p.evaluate(() => scrollTo({ top: 760, behavior: 'smooth' })); await sleep(1100); M('roles'); await sleep(1300); await p.evaluate(() => scrollTo({ top: 1250, behavior: 'smooth' })); await sleep(1100); M('fin'); },
  hero: async (p, M) => { await p.goto(B + '/'); await sleep(1200); M('inicio'); await scroll(p, 420, 1400); await sleep(500); M('fin'); },
};
(async () => { const br = await chromium.launch();
  for (const [name, fn] of Object.entries(scenes)) {
    const ctx = await br.newContext({ viewport: { width: 390, height: 797 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }); const p = await ctx.newPage(); p.setDefaultTimeout(12000);
    const dir = path.join(OUT, name); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
    const cdp = await ctx.newCDPSession(p); const frames = []; const marks = []; let n = 0;
    cdp.on('Page.screencastFrame', async f => { const i = ++n; fs.writeFileSync(path.join(dir, String(i).padStart(5, '0') + '.jpg'), Buffer.from(f.data, 'base64')); frames.push(f.metadata.timestamp); try { await cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }); } catch { } });
    const M = async (nm, loc) => { let x = null, y = null; if (loc) { const bb = await loc.boundingBox(); if (bb) { x = bb.x + bb.width / 2; y = bb.y + bb.height / 2; } } marks.push({ n: nm, t: Date.now() / 1000, x, y }); };
    await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 82, maxWidth: 780, maxHeight: 1594, everyNthFrame: 1 });
    try { await fn(p, M); } catch (e) { console.log(name, 'ERROR', String(e).slice(0, 160)); }
    await sleep(300); await cdp.send('Page.stopScreencast').catch(() => { });
    fs.writeFileSync(path.join(dir, 'meta.json'), JSON.stringify({ frames, marks }));
    console.log('grabado', name, n, 'cuadros');
    await ctx.close();
  } await br.close(); })();
