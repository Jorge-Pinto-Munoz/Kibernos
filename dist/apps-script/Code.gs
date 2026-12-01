/**
 * ReKonoce · lógica de negocio pura.
 *
 * No usa ningún servicio de Google: recibe un "store" (dónde se guardan los datos)
 * y un "auth" (tokens de administrador). Así la misma lógica corre en Apps Script
 * (Code.gs, con Google Sheets) y en las pruebas locales (qa/, con memoria).
 *
 * Un mes = una votación: el admin la abre, cada persona vota una vez (una persona
 * por pilar, con motivo) y al cerrar gana quien tiene más votos en cada pilar.
 * Un pin por persona: al cerrar se arma una propuesta y el administrador confirma
 * (y define los empates) antes de revelar.
 *
 * Anonimato: la participación (quién votó) y las papeletas (por quién se votó)
 * se guardan en tablas separadas. Las papeletas no llevan nombre ni hora.
 */
var RK = (function () {
  var PILLARS = ['colaboracion', 'responsabilidad', 'respeto', 'comunicacion'];
  var PILLAR_NAMES = {
    colaboracion: 'Colaboración', responsabilidad: 'Responsabilidad',
    respeto: 'Respeto', comunicacion: 'Comunicación'
  };
  var STAGES = ['idle', 'votacion', 'cerrado', 'revelado'];
  var MIN_REASON = 40;
  var MAX_REASON = 600;
  var MAX_PIN_FAILS = 5;

  function fail(msg) {
    var e = new Error(msg);
    e.userFacing = true;
    throw e;
  }

  function peopleIndex(people) {
    var m = {};
    people.forEach(function (p) { m[p.id] = p; });
    return m;
  }

  function activePeople(people) {
    return people.filter(function (p) { return p.active; });
  }

  /** Votos por persona en un pilar, de mayor a menor (desempate alfabético estable). */
  function tally(ballots, pillar, idx) {
    var m = {};
    ballots.forEach(function (b) {
      if (b.pillar === pillar && b.nominee) m[b.nominee] = (m[b.nominee] || 0) + 1;
    });
    return Object.keys(m).map(function (id) { return { id: id, votes: m[id] }; })
      .sort(function (a, b) {
        if (b.votes !== a.votes) return b.votes - a.votes;
        var na = idx[a.id] ? idx[a.id].name : a.id;
        var nb = idx[b.id] ? idx[b.id].name : b.id;
        return na.localeCompare(nb);
      });
  }

  /**
   * Propuesta de ganadores con «un pin por persona».
   * Recorre los pilares en su orden (Colaboración, Responsabilidad, Respeto, Comunicación): quien queda primero
   * gana ese pilar y ya no compite en los siguientes. Si hay empate, el pilar espera a la siguiente pasada
   * (quizás alguien del empate ya ganó en otro pilar). Si al final sigue empatado, lo decide el administrador.
   * ties[pid] marca los pilares donde hubo empate en algún momento, para que el admin los revise.
   */
  function proposeWinners(ballots, people) {
    var idx = peopleIndex(people);
    var rank = {};
    PILLARS.forEach(function (pid) {
      rank[pid] = tally(ballots, pid, idx).filter(function (x) { return idx[x.id] && idx[x.id].active; });
    });
    var taken = {}, winners = {}, ties = {}, open = PILLARS.slice();
    var eligible = function (pid) { return rank[pid].filter(function (x) { return !taken[x.id]; }); };
    var progress = true;
    while (open.length && progress) {
      progress = false;
      open.sort(function (a, b) { return PILLARS.indexOf(a) - PILLARS.indexOf(b); });
      for (var k = 0; k < open.length; k++) {
        var pid = open[k], list = eligible(pid);
        if (!list.length) { winners[pid] = { winners: [], votes: 0 }; open.splice(k, 1); progress = true; break; }
        var top = list.filter(function (x) { return x.votes === list[0].votes; });
        if (top.length > 1) { ties[pid] = top.map(function (x) { return x.id; }); continue; }
        winners[pid] = { winners: [top[0].id], votes: top[0].votes };
        taken[top[0].id] = pid; open.splice(k, 1); progress = true; break;
      }
    }
    var pending = {};
    open.forEach(function (pid) { winners[pid] = { winners: [], votes: 0 }; pending[pid] = ties[pid]; });
    return { winners: winners, ties: pending, unresolved: open.slice(), rank: rank };
  }

  /** Valida la decisión del admin: una persona por pilar, sin repetir, y que haya recibido votos en ese pilar. */
  function decideWinners(ballots, people, choice) {
    var p = proposeWinners(ballots, people), out = {}, seen = {};
    PILLARS.forEach(function (pid) {
      var id = choice && choice[pid] ? String(choice[pid]) : '';
      if (!id) { if (p.rank[pid].length) fail('Elige un ganador en ' + PILLAR_NAMES[pid] + '.'); out[pid] = { winners: [], votes: 0 }; return; }
      var row = p.rank[pid].filter(function (x) { return x.id === id; })[0];
      if (!row) fail('Esa persona no recibió votos en ' + PILLAR_NAMES[pid] + '.');
      if (seen[id]) fail('Una persona no puede ganar dos pilares: revisa ' + PILLAR_NAMES[seen[id]] + ' y ' + PILLAR_NAMES[pid] + '.');
      seen[id] = pid;
      out[pid] = { winners: [id], votes: row.votes };
    });
    return out;
  }

  function reasonsFor(ballots, pillar, id) {
    return ballots.filter(function (b) { return b.pillar === pillar && b.nominee === id && b.reason; })
      .map(function (b) { return b.reason; });
  }

  function participationMap(rows) {
    var m = {};
    rows.forEach(function (r) { if (r.stage === 'vot') m[r.person] = r.ts; });
    return m;
  }

  function requireStage(cfg, stage) {
    if (cfg.stage !== stage) fail('Esta acción no está disponible en la etapa actual. Actualiza la pantalla.');
  }

  function validDeadline(ts, now) {
    ts = Number(ts);
    if (!ts || isNaN(ts) || ts <= now) fail('Elige una fecha y hora futura.');
    if (ts > now + 120 * 864e5) fail('La fecha límite no puede estar a más de 120 días.');
    return ts;
  }

  /* ---------- Estado público (lo que ve cualquier persona) ---------- */
  function publicState(store, personId, now) {
    var cfg = store.getConfig();
    var people = store.getPeople();
    var idx = peopleIndex(people);
    var active = activePeople(people);
    var voted = participationMap(cfg.cycleId ? store.getParticipation(cfg.cycleId) : []);
    var st = cfg.stage || 'idle';
    var state = {
      serverNow: now,
      people: people.map(function (p) { return { id: p.id, name: p.name, area: p.area, note: p.note, active: p.active }; }),
      cycle: { month: cfg.month || '', stage: st, deadline: cfg.deadline || null },
      activeCount: active.length,
      // Quién ya votó (nunca por quién): se muestra con un ✓ junto a su nombre
      votedIds: st === 'votacion' ? active.filter(function (p) { return voted[p.id]; }).map(function (p) { return p.id; }) : [],
      votedCount: active.filter(function (p) { return voted[p.id]; }).length,
      me: null,
      winners: null,
      recognitions: null,
      history: store.getHistory()
    };
    if (personId && idx[personId]) state.me = { id: personId, voted: !!voted[personId] };
    if (st === 'revelado' && cfg.winners) {
      var ballots = store.getBallots('nom', cfg.cycleId);
      state.winners = {};
      PILLARS.forEach(function (pid) {
        var w = cfg.winners[pid] || { winners: [], votes: 0 };
        var reasons = [];
        w.winners.forEach(function (id) { reasons = reasons.concat(reasonsFor(ballots, pid, id)); });
        // Al equipo no se le muestran cantidades de votos: solo quién ganó y lo que le escribieron
        state.winners[pid] = { ids: w.winners, reasons: reasons };
      });
      // Todas las personas que recibieron votos, con lo que les escribieron (nunca quién)
      state.recognitions = {};
      PILLARS.forEach(function (pid) {
        // Lugares sin cantidades: 1º el Champion; luego 2º, 3º… por votos (los empates comparten lugar).
        // Quien ganó otro pilar no lleva número: se muestra como «Champion de …».
        var champOf = {};
        PILLARS.forEach(function (q) { ((cfg.winners[q] || {}).winners || []).forEach(function (id) { champOf[id] = q; }); });
        var win = ((cfg.winners[pid] || {}).winners || []);
        var rows = tally(ballots, pid, idx).filter(function (x) { return idx[x.id] && idx[x.id].active; });
        var list = [], place = 1, prev = null;
        win.forEach(function (id) { list.push({ id: id, place: 1, champOf: null }); });
        rows.forEach(function (x) {
          if (win.indexOf(x.id) >= 0) return;
          if (champOf[x.id]) { list.push({ id: x.id, place: null, champOf: champOf[x.id] }); return; }
          if (prev === null || x.votes < prev) { place++; prev = x.votes; }
          list.push({ id: x.id, place: place, champOf: null });
        });
        state.recognitions[pid] = list.map(function (r) { r.reasons = reasonsFor(ballots, pid, r.id); return r; });
      });
    }
    return state;
  }

  /* ---------- Votar ---------- */
  function submitVote(store, personId, noms, now) {
    var cfg = store.getConfig();
    var people = store.getPeople();
    var idx = peopleIndex(people);
    var me = idx[personId];
    if (!me || !me.active) fail('No encontramos tu nombre en el equipo activo.');
    requireStage(cfg, 'votacion');
    if (now > cfg.deadline) fail('El plazo de la votación ya terminó.');
    if (participationMap(store.getParticipation(cfg.cycleId))[personId]) fail('Ya enviaste tu voto este mes.');
    if (!noms || typeof noms !== 'object') fail('Faltan tus votos.');
    var rows = [];
    PILLARS.forEach(function (pid) {
      var n = noms[pid];
      if (!n) fail('Falta tu voto en ' + PILLAR_NAMES[pid] + '.');
      if (n.skip) { rows.push({ pillar: pid, nominee: '', reason: '' }); return; }
      var target = idx[n.nominee];
      if (!target || !target.active) fail('La persona elegida en ' + PILLAR_NAMES[pid] + ' no está disponible.');
      if (n.nominee === personId) fail('No puedes votar por ti.');
      var reason = String(n.reason || '').replace(/\s+/g, ' ').trim();
      if (reason.length < MIN_REASON) fail('El motivo en ' + PILLAR_NAMES[pid] + ' necesita al menos ' + MIN_REASON + ' caracteres.');
      if (reason.length > MAX_REASON) fail('El motivo en ' + PILLAR_NAMES[pid] + ' supera los ' + MAX_REASON + ' caracteres.');
      rows.push({ pillar: pid, nominee: n.nominee, reason: reason });
    });
    store.addBallots('nom', cfg.cycleId, rows);
    store.addParticipation(cfg.cycleId, 'vot', personId, now);
    return publicState(store, personId, now);
  }

  /* ---------- Administrador ---------- */
  function adminState(store, now) {
    var cfg = store.getConfig();
    var people = store.getPeople();
    var idx = peopleIndex(people);
    var st = cfg.stage || 'idle';
    var voted = participationMap(cfg.cycleId ? store.getParticipation(cfg.cycleId) : []);
    var out = {
      serverNow: now,
      cycle: { month: cfg.month || '', stage: st, deadline: cfg.deadline || null },
      participation: activePeople(people).map(function (p) { return { id: p.id, ts: voted[p.id] || null }; }),
      tally: null, leaders: null, ties: null, winners: null, decided: !!cfg.decided
    };
    if (st !== 'idle' && cfg.cycleId) {
      var ballots = store.getBallots('nom', cfg.cycleId);
      out.tally = {};
      PILLARS.forEach(function (pid) {
        out.tally[pid] = {
          rows: tally(ballots, pid, idx),
          skips: ballots.filter(function (b) { return b.pillar === pid && !b.nominee; }).length
        };
      });
      var prop = proposeWinners(ballots, people);
      out.leaders = {};
      PILLARS.forEach(function (pid) { out.leaders[pid] = prop.winners[pid].winners; });
      out.ties = prop.ties;
      if (cfg.winners) {
        out.winners = {};
        PILLARS.forEach(function (pid) { out.winners[pid] = cfg.winners[pid].winners; });
      }
    }
    return out;
  }

  function adminOpen(store, month, deadline, now) {
    var cfg = store.getConfig();
    requireStage(cfg, 'idle');
    month = String(month || '').trim();
    if (!month || month.length > 40) fail('Elige el mes que se evalúa.');
    var ts = validDeadline(deadline, now);
    store.setConfig({
      cycleId: 'c' + now + '-' + Math.random().toString(36).slice(2, 8), month: month,
      stage: 'votacion', deadline: ts, winners: null
    });
  }

  function adminClose(store) {
    var cfg = store.getConfig();
    requireStage(cfg, 'votacion');
    var prop = proposeWinners(store.getBallots('nom', cfg.cycleId), store.getPeople());
    store.setConfig({ stage: 'cerrado', winners: prop.winners, decided: false });
  }

  /** Reabre una votación ya cerrada (antes de revelar): conserva los votos y borra la propuesta. */
  function adminReopen(store, deadline, now) {
    requireStage(store.getConfig(), 'cerrado');
    store.setConfig({ stage: 'votacion', deadline: validDeadline(deadline, now), winners: null, decided: false });
  }

  /** El admin confirma (o cambia) a los ganadores propuestos antes de revelar. */
  function adminSetWinners(store, choice) {
    var cfg = store.getConfig();
    requireStage(cfg, 'cerrado');
    store.setConfig({ winners: decideWinners(store.getBallots('nom', cfg.cycleId), store.getPeople(), choice), decided: true });
  }

  function adminReveal(store) {
    var cfg = store.getConfig();
    requireStage(cfg, 'cerrado');
    if (!cfg.decided) fail('Antes de mostrar, revisa y confirma a los ganadores.');
    store.setConfig({ stage: 'revelado' });
  }

  function adminExtend(store, deadline, now) {
    var cfg = store.getConfig();
    requireStage(cfg, 'votacion');
    store.setConfig({ deadline: validDeadline(deadline, now) });
  }

  function adminArchive(store) {
    var cfg = store.getConfig();
    requireStage(cfg, 'revelado');
    var w = {};
    PILLARS.forEach(function (pid) { w[pid] = (cfg.winners[pid] || { winners: [] }).winners; });
    store.addHistory({ month: cfg.month, winners: w });
    store.setConfig({ cycleId: '', month: '', stage: 'idle', deadline: null, winners: null });
  }

  /** Reinicio desde el panel. «votes»: borra los votos del mes y lo deja abierto. «all»: borra todos los votos y el Salón. */
  function adminReset(store, mode, confirm) {
    if (String(confirm || '').trim().toUpperCase() !== 'REINICIAR') fail('Escribe REINICIAR para confirmar.');
    var cfg = store.getConfig();
    if (mode === 'votes') {
      if (cfg.stage !== 'votacion' && cfg.stage !== 'cerrado') fail('No hay una votación abierta o cerrada para reiniciar.');
      store.clearCycle(cfg.cycleId);
      store.setConfig({ stage: 'votacion', winners: null, decided: false });
      return;
    }
    if (mode === 'all') {
      store.clearCycle(null); // null = todos los meses
      store.clearHistory();
      store.setConfig({ cycleId: '', month: '', stage: 'idle', deadline: null, winners: null });
      return;
    }
    fail('Opción de reinicio desconocida.');
  }

  /* ---------- Punto de entrada único ---------- */
  function handle(store, auth, name, args, now) {
    args = args || [];
    try {
      var data;
      var admin = function () {
        if (!auth.check(args[0])) fail('Tu sesión de administrador expiró. Ingresa el PIN de nuevo.');
      };
      switch (name) {
        case 'state': data = publicState(store, args[0], now); break;
        case 'vote': data = submitVote(store, args[0], args[1], now); break;
        case 'adminLogin':
          if (auth.fails() >= MAX_PIN_FAILS) fail('Demasiados intentos. Espera 10 minutos.');
          if (String(args[0]) !== String(store.getAdminPin())) { auth.addFail(); fail('PIN incorrecto. Intenta de nuevo.'); }
          auth.resetFails();
          data = { token: auth.issue() };
          break;
        case 'admin': admin(); data = adminState(store, now); break;
        case 'adminOpen': admin(); adminOpen(store, args[1], args[2], now); data = adminState(store, now); break;
        case 'adminClose': admin(); adminClose(store); data = adminState(store, now); break;
        case 'adminReveal': admin(); adminReveal(store); data = adminState(store, now); break;
        case 'adminReopen': admin(); adminReopen(store, args[1], now); data = adminState(store, now); break;
        case 'adminSetWinners': admin(); adminSetWinners(store, args[1]); data = adminState(store, now); break;
        case 'adminExtend': admin(); adminExtend(store, args[1], now); data = adminState(store, now); break;
        case 'adminArchive': admin(); adminArchive(store); data = adminState(store, now); break;
        case 'adminReset': admin(); adminReset(store, args[1], args[2]); data = adminState(store, now); break;
        default: fail('Acción desconocida.');
      }
      return JSON.stringify({ ok: true, data: data });
    } catch (e) {
      return JSON.stringify({ ok: false, error: e.userFacing ? e.message : 'Algo falló en el servidor. Intenta de nuevo en un momento.', detail: e.userFacing ? undefined : String(e && e.stack || e) });
    }
  }

  return {
    PILLARS: PILLARS, STAGES: STAGES, MIN_REASON: MIN_REASON,
    tally: tally, proposeWinners: proposeWinners,
    publicState: publicState, adminState: adminState, handle: handle
  };
})();


/**
 * ReKonoce · servidor Apps Script.
 *
 * - La app (index.html) se publica en Netlify y llama a doPost() por HTTPS.
 * - doPost() y rkApi(name, args) son la única entrada: votar, leer el estado y el panel de administrador.
 * - Los datos viven en una Hoja de cálculo de Google con 5 pestañas (ver setup()).
 *
 * Primera vez: ejecuta setup() desde el editor. Crea las pestañas, carga al equipo
 * y guarda el PIN de administrador (5591) en Propiedades del script.
 */

var SHEETS = {
  config: ['clave', 'valor'],
  personas: ['id', 'nombre', 'area', 'nota', 'activo'],
  // Las primeras columnas las usa la app; las de la derecha son para leer la Hoja (nombres completos)
  participacion: ['ciclo', 'etapa', 'id', 'fecha_ms', 'votó (nombre)', 'fecha'],
  nominaciones: ['ciclo', 'pilar', 'id', 'motivo', 'reconocido (nombre)', 'pilar (nombre)'],
  historial: ['mes', 'ganadores_ids', 'ganadores']
};
var SHEET_TITLES = {
  config: 'Config', personas: 'Personas', participacion: 'Participacion',
  nominaciones: 'Nominaciones', historial: 'Historial'
};

var TEAM = [
  ['mv', 'Mariela Villanueva', 'delivery', '', true],
  ['rm', 'Rodolfo Montoya', 'delivery', '', true],
  ['bb', 'Bruno Bergamín', 'delivery', '', true],
  ['mb', 'Mariela de la Barra', 'delivery', '', true],
  ['vc', 'Vanessa Carrillo', 'delivery', '', true],
  ['na', 'Nathaly Amigo', 'delivery', '', true],
  ['mo', 'Manuel Orellana', 'delivery', '', true],
  ['jp', 'Jorge Pinto', 'delivery', 'Service Manager', true],
  ['mc', 'Margarita Cerda', 'talent', 'Talent Acquisition Lead', true],
  ['mr', 'Marcia Rodríguez', 'talent', '', true],
  ['et', 'Estefanía Toledo', 'talent', '', true],
  ['pr', 'Paula Rojas', 'talent', '', true],
  ['bp', 'Bernardita Pinochet', 'talent', '', true],
  ['gc', 'Gloria Caro', 'talent', '', true],
  ['fv', 'Francisca Venegas', 'talent', '', true],
  ['nm', 'Nicole Marambio', 'talent', '', true],
  ['nb', 'Noelia Barrera', 'talent', 'Postnatal', false],
  ['rj', 'Rossana Jiménez', 'support', '', true],
  ['dm', 'Daniela Moreno', 'support', '', true],
  ['sc', 'Sofía Calderón', 'support', 'Postnatal', false]
];

/* ---------- Servidor de datos (la app vive en Netlify) ---------- */
/** Abrir el link /exec en el navegador solo confirma que el servidor está activo. */
function doGet() {
  return ContentService.createTextOutput(JSON.stringify({ ok: true, app: 'ReKonoce', servidor: 'activo' }))
    .setMimeType(ContentService.MimeType.JSON);
}

/**
 * API para la página publicada fuera de Google (por ejemplo Netlify).
 * Recibe {name, args} como texto JSON y responde lo mismo que rkApi.
 * Se usa POST con Content-Type text/plain para evitar la consulta previa de CORS.
 */
function doPost(e) {
  var out;
  try {
    var body = JSON.parse(e && e.postData && e.postData.contents || '{}');
    out = rkApi(String(body.name || ''), body.args || []);
  } catch (err) {
    out = JSON.stringify({ ok: false, error: 'Solicitud inválida.' });
  }
  return ContentService.createTextOutput(out).setMimeType(ContentService.MimeType.JSON);
}


/** Endpoint único. Devuelve un string JSON: {ok, data} o {ok:false, error}. */
var WRITES_ = ['vote', 'adminOpen', 'adminClose', 'adminReveal', 'adminExtend', 'adminArchive', 'adminReset', 'adminReopen'];
function rkApi(name, args) {
  args = args || [];
  // Lectura pública rápida: el estado es igual para todos; «me» se calcula aparte
  if (name === 'state') {
    var cache = CacheService.getScriptCache();
    var hit = cache.get('rk_state');
    if (hit) {
      var st = JSON.parse(hit);
      st.serverNow = Date.now();
      st.me = meFor_(st, args[0]);
      return JSON.stringify({ ok: true, data: st });
    }
    var res = JSON.parse(RK.handle(sheetStore_(), cacheAuth_(), 'state', [null], Date.now()));
    if (res.ok) {
      var raw = JSON.stringify(res.data);
      if (raw.length < 95000) cache.put('rk_state', raw, 60);
      res.data.me = meFor_(res.data, args[0]);
    }
    delete res.detail;
    return JSON.stringify(res);
  }
  var write = WRITES_.indexOf(name) >= 0;
  var lock = LockService.getScriptLock();
  if (write) {
    try { lock.waitLock(20000); } catch (e) {
      return JSON.stringify({ ok: false, error: 'Hay mucha gente votando al mismo tiempo. Intenta de nuevo en unos segundos.' });
    }
  }
  try {
    var parsed = JSON.parse(RK.handle(sheetStore_(), cacheAuth_(), name, args, Date.now()));
    if (!parsed.ok && parsed.detail) console.error(parsed.detail);
    delete parsed.detail;
    if (write && parsed.ok) CacheService.getScriptCache().remove('rk_state');
    return JSON.stringify(parsed);
  } finally {
    if (write) lock.releaseLock();
  }
}

function meFor_(st, personId) {
  if (!personId) return null;
  for (var i = 0; i < st.people.length; i++) {
    if (st.people[i].id === personId) return { id: personId, voted: (st.votedIds || []).indexOf(personId) >= 0 };
  }
  return null;
}

/* ---------- Configuración inicial ---------- */
function setup() {
  var props = PropertiesService.getScriptProperties();
  var ss = getSpreadsheet_(true);
  Object.keys(SHEETS).forEach(function (k) {
    var sh = ss.getSheetByName(SHEET_TITLES[k]) || ss.insertSheet(SHEET_TITLES[k]);
    sh.getRange(1, 1, 1, SHEETS[k].length).setValues([SHEETS[k]]).setFontWeight('bold');
    sh.setFrozenRows(1);
  });
  var people = ss.getSheetByName(SHEET_TITLES.personas);
  if (people.getLastRow() === 1) {
    people.getRange(2, 1, TEAM.length, 5).setValues(TEAM);
  }
  var config = ss.getSheetByName(SHEET_TITLES.config);
  if (config.getLastRow() === 1) config.appendRow(['stage', JSON.stringify('idle')]);
  fillNames_(ss);
  var blank = ss.getSheetByName('Hoja 1') || ss.getSheetByName('Sheet1');
  if (blank && ss.getSheets().length > 1 && blank.getLastRow() === 0) ss.deleteSheet(blank);
  if (!props.getProperty('ADMIN_PIN')) props.setProperty('ADMIN_PIN', '5591');
  Logger.log('Listo. Hoja de datos: ' + ss.getUrl());
}

var MONTHS_ = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
/** Google Sheets convierte «Noviembre 2026» en fecha: se vuelve a texto al leer. */
function monthText_(v) {
  if (v instanceof Date && !isNaN(v)) return MONTHS_[v.getMonth()] + ' ' + v.getFullYear();
  var s = String(v || '').replace(/^'/, '').trim();
  var iso = s.match(/^(\d{4})-(\d{2})-\d{2}T/);
  if (iso) { var d = new Date(s); return MONTHS_[d.getMonth()] + ' ' + d.getFullYear(); }
  return s;
}

var PILLAR_LABELS_ = { colaboracion: 'Colaboración', responsabilidad: 'Responsabilidad', respeto: 'Respeto', comunicacion: 'Comunicación' };

function namesById_(ss) {
  var m = {};
  var sh = ss.getSheetByName(SHEET_TITLES.personas);
  var n = sh.getLastRow();
  if (n > 1) sh.getRange(2, 1, n - 1, 2).getValues().forEach(function (r) { if (r[0]) m[String(r[0]).trim()] = String(r[1]).trim(); });
  return m;
}

function winnersText_(winners, names) {
  return Object.keys(PILLAR_LABELS_).map(function (pid) {
    var ids = winners[pid] || [];
    return PILLAR_LABELS_[pid] + ': ' + (ids.length ? ids.map(function (id) { return names[id] || id; }).join(' y ') : 'sin ganador');
  }).join(' · ');
}

/** Completa los nombres completos en filas guardadas antes de que existieran esas columnas. */
function fillNames_(ss) {
  var names = namesById_(ss);
  var fix = function (key, build) {
    var sh = ss.getSheetByName(SHEET_TITLES[key]);
    var n = sh.getLastRow();
    if (n < 2) return;
    var w = SHEETS[key].length;
    var data = sh.getRange(2, 1, n - 1, w).getValues();
    var changed = false;
    data.forEach(function (r) { if (r[0] && build(r)) changed = true; });
    if (changed) sh.getRange(2, 1, n - 1, w).setValues(data);
  };
  fix('participacion', function (r) {
    if (r[4] && r[5]) return false;
    r[4] = names[r[2]] || r[2];
    r[5] = r[3] ? new Date(Number(r[3])) : '';
    return true;
  });
  fix('nominaciones', function (r) {
    if (r[4] || !r[2]) { if (!r[5] && r[1]) { r[5] = PILLAR_LABELS_[r[1]] || r[1]; return true; } return false; }
    r[4] = names[r[2]] || r[2];
    r[5] = PILLAR_LABELS_[r[1]] || r[1];
    return true;
  });
  fix('historial', function (r) {
    if (r[0] instanceof Date) { r[0] = "'" + monthText_(r[0]); if (r[2]) return true; }
    if (r[2]) return false;
    var w = {};
    try { w = JSON.parse(r[1]); } catch (e) { return false; }
    r[2] = winnersText_(w, names);
    return true;
  });
}

function getSpreadsheet_(create) {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty('SHEET_ID');
  if (id) return SpreadsheetApp.openById(id);
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) {
    if (!create) throw new Error('Falta ejecutar setup().');
    ss = SpreadsheetApp.create('ReKonoce · datos');
  }
  props.setProperty('SHEET_ID', ss.getId());
  return ss;
}

/* ---------- Almacenamiento en Google Sheets ---------- */
function sheetStore_() {
  var ss = getSpreadsheet_(false);
  var sh = function (k) {
    var s = ss.getSheetByName(SHEET_TITLES[k]);
    if (!s) throw new Error('Falta la pestaña ' + SHEET_TITLES[k] + '. Ejecuta setup().');
    return s;
  };
  var rows = function (k) {
    var s = sh(k);
    var n = s.getLastRow();
    return n < 2 ? [] : s.getRange(2, 1, n - 1, SHEETS[k].length).getValues();
  };
  var cfgCache = null;
  var namesCache = null;
  var names = function () { return namesCache || (namesCache = namesById_(ss)); };

  return {
    getAdminPin: function () {
      return PropertiesService.getScriptProperties().getProperty('ADMIN_PIN') || '5591';
    },
    getConfig: function () {
      if (cfgCache) return cfgCache;
      var c = {};
      rows('config').forEach(function (r) {
        try { c[r[0]] = JSON.parse(r[1]); } catch (e) { c[r[0]] = r[1]; }
      });
      if (!c.stage) c.stage = 'idle';
      cfgCache = c;
      return c;
    },
    setConfig: function (patch) {
      var s = sh('config');
      var data = rows('config');
      Object.keys(patch).forEach(function (k) {
        var val = JSON.stringify(patch[k] === undefined ? null : patch[k]);
        var i = -1;
        for (var j = 0; j < data.length; j++) if (data[j][0] === k) { i = j; break; }
        if (i >= 0) s.getRange(i + 2, 2).setValue(val);
        else { s.appendRow([k, val]); data.push([k, val]); }
      });
      cfgCache = null;
    },
    getPeople: function () {
      return rows('personas').filter(function (r) { return r[0]; }).map(function (r) {
        return {
          id: String(r[0]).trim(), name: String(r[1]).trim(), area: String(r[2]).trim(),
          note: String(r[3] || '').trim(), active: r[4] === true || String(r[4]).toUpperCase() === 'TRUE'
        };
      });
    },
    getParticipation: function (cycle) {
      return rows('participacion').filter(function (r) { return r[0] === cycle; })
        .map(function (r) { return { stage: r[1], person: r[2], ts: Number(r[3]) }; });
    },
    addParticipation: function (cycle, stage, person, ts) {
      sh('participacion').appendRow([cycle, stage, person, ts, names()[person] || person, new Date(ts)]);
    },
    getBallots: function (kind, cycle) {
      return rows('nominaciones').filter(function (r) { return r[0] === cycle; }).map(function (r) {
        return { pillar: r[1], nominee: String(r[2] || ''), reason: String(r[3] || '') };
      });
    },
    /** Inserta cada papeleta en una fila al azar para que el orden no delate quién votó. */
    addBallots: function (kind, cycle, list) {
      var s = sh('nominaciones');
      list.forEach(function (b) {
        var row = [cycle, b.pillar, b.nominee, b.reason, b.nominee ? (names()[b.nominee] || b.nominee) : '(sin voto)', PILLAR_LABELS_[b.pillar] || b.pillar];
        var last = s.getLastRow();
        var after = 1 + Math.floor(Math.random() * last);
        if (after > last) after = last;
        s.insertRowAfter(after);
        s.getRange(after + 1, 1, 1, row.length).setValues([row]);
      });
    },
    getHistory: function () {
      return rows('historial').map(function (r) {
        var w = {};
        try { w = JSON.parse(r[1]); } catch (e) { }
        return { month: monthText_(r[0]), winners: w };
      }).reverse();
    },
    /** Borra las filas de un ciclo (o de todos, con null) en Participacion y Nominaciones. */
    clearCycle: function (cycle) {
      ['participacion', 'nominaciones'].forEach(function (k) {
        var s = sh(k), n = s.getLastRow();
        if (n < 2) return;
        var w = SHEETS[k].length;
        var keep = s.getRange(2, 1, n - 1, w).getValues().filter(function (r) { return r[0] && cycle !== null && r[0] !== cycle; });
        s.getRange(2, 1, n - 1, w).clearContent();
        if (keep.length) s.getRange(2, 1, keep.length, w).setValues(keep);
      });
    },
    clearHistory: function () {
      var s = sh('historial'), n = s.getLastRow();
      if (n > 1) s.getRange(2, 1, n - 1, SHEETS.historial.length).clearContent();
    },
    addHistory: function (entry) {
      // El apóstrofo obliga a Sheets a guardarlo como texto (no lo muestra)
      sh('historial').appendRow(["'" + entry.month, JSON.stringify(entry.winners), winnersText_(entry.winners, names())]);
    }
  };
}

/* ---------- Sesión de administrador (tokens en caché, 6 horas) ---------- */
function cacheAuth_() {
  var cache = CacheService.getScriptCache();
  return {
    issue: function () {
      var t = Utilities.getUuid();
      cache.put('adm_' + t, '1', 21600);
      return t;
    },
    check: function (t) { return !!t && cache.get('adm_' + t) === '1'; },
    fails: function () { return Number(cache.get('pinfails') || 0); },
    addFail: function () { cache.put('pinfails', String(this.fails() + 1), 600); },
    resetFails: function () { cache.remove('pinfails'); }
  };
}
