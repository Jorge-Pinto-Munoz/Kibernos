/* Pruebas de la lógica de ReKonoce. Ejecutar: node --test qa/logic.test.js */
const test = require('node:test');
const assert = require('node:assert/strict');
const { RK, TEAM, makeMemStore, makeMemAuth } = require('./load.js');

const DAY = 864e5;
const PILLARS = RK.PILLARS;
const R = 'Hizo algo concreto este mes que ayudó mucho a todo el equipo.'; // > 40 caracteres
const ACTIVE = TEAM.filter(t => t[4]).map(t => t[0]);

function setup() {
  const store = makeMemStore(TEAM, '5591');
  const auth = makeMemAuth();
  let clock = Date.UTC(2026, 10, 17, 12);
  const call = (name, ...args) => JSON.parse(RK.handle(store, auth, name, args, clock));
  const ok = (name, ...args) => { const r = call(name, ...args); assert.ok(r.ok, name + ': ' + r.error); return r.data; };
  const bad = (name, ...args) => { const r = call(name, ...args); assert.equal(r.ok, false, name + ' debía fallar'); return r.error; };
  const token = ok('adminLogin', '5591').token;
  return { store, auth, call, ok, bad, token, tick: ms => { clock += ms; }, now: () => clock };
}
function votes(map) { // map: {pillar: nomineeId | null}
  const o = {};
  PILLARS.forEach(p => { o[p] = map[p] ? { nominee: map[p], reason: R } : { skip: true }; });
  return o;
}
/** Confirma la propuesta del panel; en empates elige al primero que no gane ya otro pilar. */
function decide(t) {
  const a = t.ok('admin', t.token), pick = {}, used = new Set();
  RK.PILLARS.forEach(p => { const w = (a.winners[p] || [])[0]; if (w) { pick[p] = w; used.add(w); } });
  RK.PILLARS.forEach(p => { if (!pick[p] && a.tally[p].rows.length) { const c = a.tally[p].rows.find(x => !used.has(x.id)); if (c) { pick[p] = c.id; used.add(c.id); } } });
  return t.ok('adminSetWinners', t.token, pick);
}
function open(t) { t.ok('adminOpen', t.token, 'Noviembre 2026', t.now() + 3 * DAY); }

test('PIN: correcto entrega token, incorrecto falla y bloquea tras 5 intentos', () => {
  const t = setup();
  assert.match(t.bad('adminLogin', '0000'), /PIN incorrecto/);
  for (let i = 0; i < 4; i++) t.bad('adminLogin', '1111');
  assert.match(t.bad('adminLogin', '5591'), /Demasiados intentos/);
});

test('acciones de administrador exigen token válido', () => {
  const t = setup();
  assert.match(t.bad('admin', 'token-falso'), /sesión de administrador/);
  assert.match(t.bad('adminOpen', null, 'Noviembre 2026', t.now() + DAY), /sesión de administrador/);
});

test('abrir la votación del mes con fecha límite programada', () => {
  const t = setup();
  assert.match(t.bad('adminOpen', t.token, '', t.now() + DAY), /mes/);
  assert.match(t.bad('adminOpen', t.token, 'Noviembre 2026', t.now() - 1000), /fecha y hora futura/);
  open(t);
  const s = t.ok('state', null);
  assert.equal(s.cycle.stage, 'votacion');
  assert.equal(s.cycle.month, 'Noviembre 2026');
  assert.equal(s.cycle.deadline, t.now() + 3 * DAY, 'el contador usa la fecha límite programada');
  assert.equal(s.activeCount, ACTIVE.length);
  assert.equal(s.votedCount, 0);
  assert.match(t.bad('adminOpen', t.token, 'Diciembre 2026', t.now() + DAY), /etapa actual/);
});

test('validaciones del voto', () => {
  const t = setup(); open(t);
  assert.match(t.bad('vote', 'mv', votes({ colaboracion: 'mv' })), /votar por ti/);
  assert.match(t.bad('vote', 'mv', votes({ colaboracion: 'nb' })), /no está disponible/, 'Noelia está inactiva');
  assert.match(t.bad('vote', 'mv', votes({ respeto: 'sc' })), /no está disponible/, 'Sofía está inactiva');
  assert.match(t.bad('vote', 'sc', votes({})), /equipo activo/);
  assert.match(t.bad('vote', 'nb', votes({})), /equipo activo/);
  const short = votes({ respeto: 'mc' }); short.respeto.reason = 'corto';
  assert.match(t.bad('vote', 'mv', short), /al menos 40/);
  const missing = votes({}); delete missing.comunicacion;
  assert.match(t.bad('vote', 'mv', missing), /Falta tu voto en Comunicación/);
  t.ok('vote', 'mv', votes({ colaboracion: 'rm', respeto: 'mc' }));
  assert.match(t.bad('vote', 'mv', votes({})), /Ya enviaste/);
});

test('el inicio muestra quién ya votó (con ✓) y cuántos de cuántos', () => {
  const t = setup(); open(t);
  t.ok('vote', 'mv', votes({ colaboracion: 'rm' }));
  t.ok('vote', 'mo', votes({ respeto: 'mc' }));
  const s = t.ok('state', null);
  assert.deepEqual(s.votedIds.sort(), ['mo', 'mv']);
  assert.equal(s.votedCount, 2);
  assert.equal(t.ok('state', 'mv').me.voted, true);
  assert.equal(t.ok('state', 'bb').me.voted, false);
});

test('no se puede votar después del plazo; extenderlo lo permite', () => {
  const t = setup(); open(t);
  t.tick(3 * DAY + 1);
  assert.match(t.bad('vote', 'mv', votes({})), /plazo de la votación ya terminó/);
  t.ok('adminExtend', t.token, t.now() + DAY);
  t.ok('vote', 'mv', votes({}));
});

test('anonimato: las papeletas no guardan quién votó', () => {
  const t = setup(); open(t);
  t.ok('vote', 'mv', votes({ colaboracion: 'rm' }));
  for (const b of t.store.db.nom) assert.deepEqual(Object.keys(b).sort(), ['cycle', 'nominee', 'pillar', 'reason']);
  const a = t.ok('admin', t.token);
  assert.ok(!JSON.stringify(a.tally).includes('"mv"'), 'el conteo no menciona a quien votó');
  assert.ok(a.participation.find(p => p.id === 'mv').ts > 0, 'sí registra que participó');
});

test('el orden de las etapas no se puede saltar', () => {
  const t = setup();
  assert.match(t.bad('adminClose', t.token), /etapa actual/);
  assert.match(t.bad('adminExtend', t.token, t.now() + DAY), /etapa actual/);
  open(t);
  assert.match(t.bad('adminReveal', t.token), /etapa actual/);
  assert.match(t.bad('adminArchive', t.token), /etapa actual/);
});

test('reinicio: borra los votos del mes (sigue abierta) o empieza de cero', () => {
  const t = setup(); open(t);
  t.ok('vote', 'mo', votes({ colaboracion: 'rm' }));
  assert.match(t.bad('adminReset', t.token, 'votes', 'otra cosa'), /REINICIAR/);
  t.ok('adminReset', t.token, 'votes', 'reiniciar');
  let s = t.ok('state', 'mo');
  assert.equal(s.cycle.stage, 'votacion'); assert.equal(s.votedCount, 0); assert.equal(s.me.voted, false);
  t.ok('vote', 'mo', votes({ colaboracion: 'rm' }), 'puede volver a votar');
  t.ok('adminClose', t.token); decide(t); t.ok('adminReveal', t.token); t.ok('adminArchive', t.token);
  open(t); t.ok('vote', 'bb', votes({}));
  t.ok('adminReset', t.token, 'all', 'REINICIAR');
  s = t.ok('state', null);
  assert.equal(s.cycle.stage, 'idle'); assert.equal(s.history.length, 0); assert.equal(s.votedCount, 0);
  assert.equal(t.store.db.nom.length, 0); assert.equal(t.store.db.part.length, 0);
});

/* Votos reales del 24-nov: Margarita lidera Colaboración (4) y empata 5 a 5 con Manuel en Respeto y Comunicación */
function realVotes(t) {
  const plan = {
    colaboracion: { mc: 4, mv: 3, pr: 3, nm: 2, rm: 2, bb: 1, dm: 1, gc: 1, mo: 1 },
    responsabilidad: { gc: 3, et: 2, mr: 2, na: 2, rm: 2, vc: 2, bb: 1, mv: 1, nm: 1, pr: 1, rj: 1 },
    respeto: { mo: 5, mc: 5, rm: 2, gc: 1, mr: 1, mb: 1, nm: 1, rj: 1, vc: 1 },
    comunicacion: { mo: 5, mc: 5, bb: 2, gc: 1, mr: 1, na: 1, nm: 1, rj: 1, vc: 1 }
  };
  // Se reparten las papeletas directo en el almacén (cada voto real viene de una persona distinta)
  for (const [pid, m] of Object.entries(plan)) for (const [id, n] of Object.entries(m))
    for (let i = 0; i < n; i++) t.store.db.nom.push({ cycle: t.store.db.config.cycleId, pillar: pid, nominee: id, reason: 'Motivo de prueba con más de cuarenta caracteres en total.' });
}

test('un pin por persona: con los votos reales, Margarita gana en Colaboración (el primer pilar) y los demás pasan al siguiente', () => {
  const t = setup(); open(t); realVotes(t);
  const live = t.ok('admin', t.token);
  const ids = RK.PILLARS.map(p => live.leaders[p][0]).filter(Boolean);
  assert.equal(new Set(ids).size, ids.length, 'ninguna persona en dos pilares');
  assert.deepEqual(live.leaders.colaboracion, ['mc'], 'Margarita gana su pilar sin empate');
  assert.deepEqual(live.leaders.responsabilidad, ['gc']);
  assert.deepEqual(live.leaders.respeto, ['mo'], 'Manuel se queda con Respeto');
  assert.deepEqual(live.leaders.comunicacion, ['bb'], 'Comunicación pasa al siguiente: Bruno');
  assert.deepEqual(live.ties, {}, 'al aplicar «gana en el primer pilar», los empates se resuelven solos');
});

test('el admin confirma o cambia la propuesta antes de revelar; no se puede repetir persona', () => {
  const t = setup(); open(t); realVotes(t);
  t.ok('adminClose', t.token);
  assert.match(t.bad('adminReveal', t.token), /confirma a los ganadores/, 'no se revela sin confirmar');
  assert.match(t.bad('adminSetWinners', t.token, { colaboracion: 'mc', responsabilidad: 'gc', respeto: 'mc', comunicacion: 'mo' }), /no puede ganar dos pilares/);
  assert.match(t.bad('adminSetWinners', t.token, { colaboracion: 'mc', responsabilidad: 'gc', respeto: 'sc', comunicacion: 'mo' }), /no recibió votos/);
  assert.match(t.bad('adminSetWinners', t.token, { colaboracion: 'mc', responsabilidad: 'gc', comunicacion: 'mo' }), /Elige un ganador en Respeto/);
  // Decisión del admin: Margarita en Respeto, Manuel en Comunicación, Colaboración a Mariela
  t.ok('adminSetWinners', t.token, { colaboracion: 'mv', responsabilidad: 'gc', respeto: 'mc', comunicacion: 'mo' });
  t.ok('adminReveal', t.token);
  const w = t.ok('state', null).winners;
  assert.deepEqual([w.colaboracion.ids, w.responsabilidad.ids, w.respeto.ids, w.comunicacion.ids], [['mv'], ['gc'], ['mc'], ['mo']]);
  assert.equal(w.respeto.votes, undefined, 'al equipo no le llegan cantidades de votos');
  const rec = t.ok('state', null).recognitions;
  const show = pid => rec[pid].map(r => r.id + ':' + (r.place || 'champ-' + r.champOf));
  // Colaboración: Champion Mariela (3), Paula 3 -> 2º, Margarita ganó Respeto, Nicole y Rodolfo 2 -> 3º, Bruno/Daniela/Gloria 1 -> 4º, Manuel ganó Comunicación
  assert.deepEqual(show('colaboracion'), ['mv:1', 'mc:champ-respeto', 'pr:2', 'nm:3', 'rm:3', 'bb:4', 'dm:4', 'gc:champ-responsabilidad', 'mo:champ-comunicacion']);
  assert.ok(rec.colaboracion.every(r => r.votes === undefined), 'sin cantidades');
  assert.equal(rec.respeto[0].id, 'mc'); assert.equal(rec.respeto[0].place, 1);
});

test('si alguien queda primero en varios pilares, gana en el primero según el orden de los pilares', () => {
  const t = setup(); open(t);
  const cid = t.store.db.config.cycleId, R2 = 'Motivo de prueba con más de cuarenta caracteres en total.';
  const add = (pid, id, n) => { for (let i = 0; i < n; i++) t.store.db.nom.push({ cycle: cid, pillar: pid, nominee: id, reason: R2 }); };
  add('comunicacion', 'na', 9); add('comunicacion', 'pr', 2);   // Nathaly arrasa en Comunicación…
  add('respeto', 'na', 3); add('respeto', 'sc', 0); add('respeto', 'mr', 2); // …pero gana primero Respeto
  add('colaboracion', 'rm', 4); add('responsabilidad', 'vc', 4);
  const l = t.ok('admin', t.token).leaders;
  assert.deepEqual(l.respeto, ['na'], 'Nathaly queda en Respeto, que va antes que Comunicación');
  assert.deepEqual(l.comunicacion, ['pr'], 'Comunicación pasa a quien sigue');
});

test('empate que no se resuelve solo: queda pendiente para el admin', () => {
  const t = setup(); open(t);
  const cid = t.store.db.config.cycleId, R2 = 'Motivo de prueba con más de cuarenta caracteres en total.';
  const add = (pid, id, n) => { for (let i = 0; i < n; i++) t.store.db.nom.push({ cycle: cid, pillar: pid, nominee: id, reason: R2 }); };
  add('respeto', 'na', 3); add('respeto', 'mr', 3);
  const a = t.ok('admin', t.token);
  assert.deepEqual(a.leaders.respeto, []); assert.deepEqual(a.ties.respeto.sort(), ['mr', 'na']);
});

test('rondas: se abre «Diciembre 2026 · Ronda 1», se cierra antes de tiempo y se puede reabrir conservando los votos', () => {
  const t = setup();
  t.ok('adminOpen', t.token, 'Diciembre 2026 · Ronda 1', t.now() + 9 * DAY);
  assert.equal(t.ok('state', null).cycle.month, 'Diciembre 2026 · Ronda 1');
  t.ok('vote', 'mo', votes({ colaboracion: 'rm' }));
  t.ok('adminClose', t.token);                       // cierre anticipado, antes de la fecha límite
  assert.match(t.bad('adminReopen', t.token, t.now() - 1), /fecha y hora futura/);
  t.ok('adminReopen', t.token, t.now() + 2 * DAY);
  let s = t.ok('state', 'mo');
  assert.equal(s.cycle.stage, 'votacion'); assert.equal(s.votedCount, 1, 'los votos se conservan');
  assert.equal(s.cycle.deadline, t.now() + 2 * DAY);
  t.ok('vote', 'bb', votes({ colaboracion: 'rm' }));
  t.ok('adminClose', t.token); decide(t); t.ok('adminReveal', t.token);
  assert.match(t.bad('adminReopen', t.token, t.now() + DAY), /etapa actual/, 'no se reabre después de revelar');
  t.ok('adminArchive', t.token);
  assert.equal(t.ok('state', null).history[0].month, 'Diciembre 2026 · Ronda 1');
  t.ok('adminOpen', t.token, 'Diciembre 2026 · Ronda 2', t.now() + 7 * DAY);
  assert.equal(t.ok('state', 'mo').me.voted, false, 'la ronda 2 parte de cero');
});
