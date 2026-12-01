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
