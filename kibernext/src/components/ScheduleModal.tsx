import { useMemo, useState } from 'react';
import { CalendarCheck, Check } from 'lucide-react';
import { Link } from './nav';
import { Modal, Field, attempt } from './ui';
import { useAppState } from '../services/store';
import { useVisitor, saveContact } from '../services/visitor';
import { listTalent, requestInterview, validateInterview, type InterviewInput } from '../services/api';
import { DURATIONS, BUSINESS_END, BUSINESS_START, tomorrowIso, fmtSlot } from '../domain/scheduling';
import { roleTitle } from './TalentCard';
import type { InterviewRequest } from '../domain/types';

/** «Agenda tu cita»: el cliente elige a quién entrevistar y propone 2 horarios; Kibernum recibe el correo y gestiona el resto. */
export function ScheduleModal({ onClose, preselect }: { onClose: () => void; preselect?: string[] }) {
  const s = useAppState(); const vis = useVisitor(); const pool = useMemo(() => listTalent(), [s.professionals]); const byId = new Map(pool.map(t => [t.id, t]));
  const candidates = [...new Set([...(preselect ?? []), ...vis.shortlist])].map(id => byId.get(id)).filter((x): x is NonNullable<typeof x> => !!x);
  const [chosen, setChosen] = useState<string[]>(preselect?.length ? preselect.filter(id => byId.has(id)) : candidates.map(t => t.id));
  const [a, setA] = useState({ date: '', time: '' }); const [b, setB] = useState({ date: '', time: '' }); const [dur, setDur] = useState(45); const [notes, setNotes] = useState('');
  const c0 = vis.contact; const [c, setC] = useState({ name: c0?.name ?? '', organization: c0?.organization ?? '', email: c0?.email ?? '', phone: c0?.phone ?? '' });
  const [errs, setErrs] = useState<Record<string, string>>({}); const [done, setDone] = useState<InterviewRequest | null>(null); const [busy, setBusy] = useState(false);
  const input = (): InterviewInput => ({ professionalIds: chosen, slots: [a, b], durationMin: dur, notes, contact: { name: c.name, organization: c.organization, email: c.email, phone: c.phone } });
  const submit = (e: React.FormEvent) => {
    e.preventDefault(); const v = validateInterview(input()); if (Object.keys(v).length) { setErrs(v); document.getElementById('sched-err')?.scrollIntoView({ block: 'center' }); return; }
    setBusy(true); const r = attempt(() => requestInterview(input())); setBusy(false);
    if (r.ok) { saveContact(c); setDone(r.value); } else setErrs(r.errors);
  };
  const min = tomorrowIso();
  if (done) return <Modal title="¡Solicitud enviada!" onClose={onClose}><div className="stack" style={{ '--gap': '20px' } as React.CSSProperties}>
    <div className="card soft flat stack" style={{ '--gap': '6px' } as React.CSSProperties}><div className="eyebrow">Tu código</div><div style={{ fontSize: 28, fontWeight: 600, letterSpacing: '.06em' }}>{done.code}</div><div className="small muted">{done.professionalIds.length} perfil{done.professionalIds.length > 1 ? 'es' : ''} · {done.durationMin} minutos</div></div>
    <div className="stack" style={{ '--gap': '8px' } as React.CSSProperties}><b>Tus dos opciones</b><div className="small">1. {fmtSlot(done.slots[0])}</div><div className="small">2. {fmtSlot(done.slots[1])}</div></div>
    <div className="stack" style={{ '--gap': '10px' } as React.CSSProperties}><b>Qué sigue</b>{['Kibernum recibe tu solicitud ahora mismo.', 'Consultamos el interés y la disponibilidad de cada profesional.', `Te confirmamos uno de tus horarios${done.contact.email ? ` por correo (${done.contact.email})` : ' por teléfono'}.`].map((t, i) => <div className="row" style={{ gap: 12, flexWrap: 'nowrap', alignItems: 'flex-start' }} key={t}><span className="tag green" style={{ flex: 'none' }}>{i + 1}</span><span className="small">{t}</span></div>)}</div>
    <div className="btns cols"><button className="btn primary" onClick={onClose}>Listo</button></div></div></Modal>;
  return <Modal title="Agenda tu cita" onClose={onClose}><form className="stack" style={{ '--gap': '24px' } as React.CSSProperties} onSubmit={submit} noValidate>
    <p className="small muted">Elige a quién quieres entrevistar y propón <b>dos horarios</b>. Kibernum consulta a los profesionales y te confirma uno. Sin esperas ni intermediarios.</p>
    {Object.keys(errs).length > 0 && <div id="sched-err" className="alert danger" role="alert"><div>{Object.values(errs)[0]}</div></div>}

    <fieldset className="stack" style={{ '--gap': '8px' } as React.CSSProperties}><legend className="eyebrow" style={{ marginBottom: 12 }}>1 · ¿A quién quieres entrevistar?</legend>
      {candidates.length === 0 ? <div className="card soft flat small">Aún no tienes perfiles seleccionados. <Link to="/explorar" className="tlink" onClick={onClose}><b>Explora los perfiles</b></Link> y selecciona los que te interesen.</div> :
        candidates.map(t => <label className="check card flat" key={t.id} style={{ alignItems: 'center', gap: 14 }}><input type="checkbox" checked={chosen.includes(t.id)} onChange={() => setChosen(chosen.includes(t.id) ? chosen.filter(x => x !== t.id) : [...chosen, t.id])} /><span><b>{t.code}</b> · {roleTitle(t)}<span className="small muted" style={{ display: 'block' }}>{t.skills.filter(x => x.kind === 'principal').slice(0, 4).map(x => x.tech).join(', ')} · {t.years} años</span></span></label>)}
      {errs.professionalIds && <span className="err" role="alert">{errs.professionalIds}</span>}</fieldset>

    <fieldset className="stack" style={{ '--gap': '16px' } as React.CSSProperties}><legend className="eyebrow" style={{ marginBottom: 12 }}>2 · Tus dos opciones de horario</legend>
      {([['Opción 1', a, setA, errs.slot1], ['Opción 2', b, setB, errs.slot2]] as const).map(([l, v, set, er], i) => <div className="card flat stack" style={{ '--gap': '12px' } as React.CSSProperties} key={l}><b className="small">{l}</b>
        <div className="grid c2" style={{ '--gap': '12px' } as React.CSSProperties}><Field id={`d${i}`} label="Fecha" error={undefined}><input id={`d${i}`} type="date" className="input" min={min} value={v.date} onChange={e => set({ ...v, date: e.target.value })} aria-invalid={!!er} /></Field><Field id={`t${i}`} label="Hora" error={undefined}><input id={`t${i}`} type="time" className="input" min={BUSINESS_START} max={BUSINESS_END} step={900} value={v.time} onChange={e => set({ ...v, time: e.target.value })} aria-invalid={!!er} /></Field></div>
        {er && <span className="err" role="alert">{er}</span>}</div>)}
      <Field id="dur" label="Duración de la entrevista"><select id="dur" className="select" value={dur} onChange={e => setDur(Number(e.target.value))}>{DURATIONS.map(m => <option key={m} value={m}>{m} minutos</option>)}</select></Field>
      <p className="tiny muted">Días hábiles, entre {BUSINESS_START} y {BUSINESS_END}.</p></fieldset>

    <fieldset className="stack" style={{ '--gap': '16px' } as React.CSSProperties}><legend className="eyebrow" style={{ marginBottom: 12 }}>3 · ¿Cómo te confirmamos?</legend>
      <Field id="cn" label="Tu nombre" error={errs.contactName}><input id="cn" className="input" autoComplete="name" value={c.name} onChange={e => setC({ ...c, name: e.target.value })} aria-invalid={!!errs.contactName} /></Field>
      <Field id="co" label="Organización" error={errs.contactOrg}><input id="co" className="input" autoComplete="organization" value={c.organization} onChange={e => setC({ ...c, organization: e.target.value })} aria-invalid={!!errs.contactOrg} /></Field>
      <Field id="ce" label="Correo" error={errs.contactEmail}><input id="ce" type="email" className="input" autoComplete="email" inputMode="email" value={c.email} onChange={e => setC({ ...c, email: e.target.value })} aria-invalid={!!errs.contactEmail} /></Field>
      <Field id="cp" label="Teléfono (opcional si dejas correo)" error={errs.contactPhone} hint={errs.contactChannel ? undefined : 'Basta con uno de los dos.'}><input id="cp" type="tel" className="input" autoComplete="tel" inputMode="tel" value={c.phone} onChange={e => setC({ ...c, phone: e.target.value })} aria-invalid={!!errs.contactPhone} /></Field>
      {errs.contactChannel && <span className="err" role="alert">{errs.contactChannel}</span>}
      <Field id="nt" label="Comentarios (opcional)" error={errs.notes}><textarea id="nt" className="textarea" style={{ minHeight: 80 }} value={notes} onChange={e => setNotes(e.target.value)} /></Field>
      <p className="tiny muted">Usamos estos datos solo para confirmarte la entrevista. Los datos de contacto de los profesionales los gestiona Kibernum.</p></fieldset>

    <div className="btns cols" style={{ position: 'sticky', bottom: 0, background: 'var(--bg)', paddingBlock: 12 }}><button type="button" className="btn" onClick={onClose}>Cancelar</button><button className="btn primary" disabled={busy}><CalendarCheck />Solicitar entrevista</button></div>
  </form></Modal>;
}
export { Check };
