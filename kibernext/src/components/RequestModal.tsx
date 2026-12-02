import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Modal, Field, attempt, MultiChips } from './ui';
import { createRequest, type RequestInput } from '../services/api';
import { ALL_TECH_NAMES } from '../domain/taxonomy';
import { useAppState } from '../services/store';
import type { ClientTalent } from '../domain/clientView';

type Kind = RequestInput['type'];
const COPY: Record<Kind, { title: string; cta: string; intro: string }> = {
  conversacion: { title: 'Solicitar una conversación', cta: 'Enviar solicitud', intro: 'Talent Acquisition revisará tu desafío y coordinará una conversación contigo.' },
  interes: { title: 'Exploremos una oportunidad juntos', cta: 'Manifestar interés', intro: 'Describe la oportunidad. Talent Acquisition la valida y luego la comparte con la persona, que decide si quiere conocerla. Buscamos interés mutuo.' },
  squad: { title: 'Solicitar reunión para evaluar el equipo', cta: 'Solicitar reunión', intro: 'Revisaremos contigo la configuración sugerida. No es un equipo conformado ni validado todavía.' },
  concierge: { title: 'Hablar con Talent Acquisition', cta: 'Enviar solicitud', intro: 'Compartiremos con el equipo tu desafío y las recomendaciones del asistente (demostración) para validarlas.' },
};

export function RequestModal({ kind, onClose, talents = [], techs = [], title = '', challenge = '' }: { kind: Kind; onClose: () => void; talents?: ClientTalent[]; techs?: string[]; title?: string; challenge?: string }) {
  const s = useAppState(); const nav = useNavigate();
  const company = s.companies.find(c => c.id === s.session?.companyId);
  const [f, setF] = useState({ title, challenge, role: '', modality: '', location: 'Región Metropolitana', startDate: '', conditions: '', growth: '', techs: techs.join(', ') });
  const [errs, setErrs] = useState<Record<string, string>>({}); const [sent, setSent] = useState(false);
  const set = (k: keyof typeof f, v: string) => setF(p => ({ ...p, [k]: v }));
  const c = COPY[kind];
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const r = attempt(() => createRequest({ type: kind, title: f.title, challenge: f.challenge, professionalIds: talents.map(t => t.id), techs: f.techs.split(',').map(x => x.trim()).filter(Boolean), details: kind === 'interes' ? { project: f.title, role: f.role, modality: f.modality, location: f.location, startDate: f.startDate, conditions: f.conditions, growth: f.growth } : undefined }));
    if (r.ok) setSent(true); else setErrs(r.errors);
  };
  if (sent) return <Modal title="¡Solicitud enviada!" onClose={onClose}><div className="stack"><div className="alert ok">Talent Acquisition recibió tu solicitud y la validará antes de contactar a los profesionales. Te escribiremos para coordinar los próximos pasos.</div>{kind === 'interes' && <p className="small muted">Flujo: cliente manifiesta interés → Talent Acquisition valida → el profesional conoce la oportunidad → expresa su interés → se coordina la entrevista.</p>}<div className="row" style={{ justifyContent: 'flex-end' }}><button className="btn" onClick={onClose}>Cerrar</button><button className="btn primary" onClick={() => { onClose(); nav('/selecciones'); }}>Ver mis selecciones</button></div></div></Modal>;
  return (
    <Modal title={c.title} onClose={onClose} wide={kind === 'interes'}>
      <form className="stack" onSubmit={submit} noValidate>
        <p className="muted small">{c.intro}</p>
        {talents.length > 0 && <div className="row" style={{ gap: 6 }}><span className="small muted">Perfiles de interés:</span>{talents.map(t => <span className="tag green" key={t.id}>{t.seniority} {t.specialty}</span>)}</div>}
        {errs.professionalIds && <div className="err" role="alert">{errs.professionalIds}</div>}
        {kind === 'interes' && <div className="field"><label>Empresa</label><input className="input" value={company?.name ?? ''} readOnly aria-readonly /></div>}
        <Field id="rq-title" label={kind === 'interes' ? 'Proyecto' : 'Nombre del proyecto o desafío'} error={errs.title}><input id="rq-title" className="input" value={f.title} onChange={e => set('title', e.target.value)} aria-invalid={!!errs.title} /></Field>
        <Field id="rq-ch" label="Desafío profesional" error={errs.challenge} hint="¿Qué problema de negocio o tecnología quieres resolver?"><textarea id="rq-ch" className="textarea" value={f.challenge} onChange={e => set('challenge', e.target.value)} aria-invalid={!!errs.challenge} /></Field>
        {kind === 'interes' && <>
          <div className="grid c2">
            <Field id="rq-role" label="Rol" error={errs.role}><input id="rq-role" className="input" value={f.role} onChange={e => set('role', e.target.value)} aria-invalid={!!errs.role} /></Field>
            <Field id="rq-tech" label="Tecnologías (separadas por coma)"><input id="rq-tech" className="input" list="techs" value={f.techs} onChange={e => set('techs', e.target.value)} /><datalist id="techs">{ALL_TECH_NAMES.map(t => <option key={t} value={t} />)}</datalist></Field>
            <Field id="rq-mod" label="Modalidad" error={errs.modality}><select id="rq-mod" className="select" value={f.modality} onChange={e => set('modality', e.target.value)} aria-invalid={!!errs.modality}><option value="">Selecciona…</option><option>Remoto</option><option>Híbrido</option><option>Presencial</option></select></Field>
            <Field id="rq-loc" label="Ubicación general" error={errs.location}><input id="rq-loc" className="input" value={f.location} onChange={e => set('location', e.target.value)} aria-invalid={!!errs.location} /></Field>
            <Field id="rq-date" label="Fecha estimada de inicio" error={errs.startDate}><input id="rq-date" type="date" className="input" value={f.startDate} onChange={e => set('startDate', e.target.value)} aria-invalid={!!errs.startDate} /></Field>
            <Field id="rq-grow" label="Posibilidades de desarrollo"><input id="rq-grow" className="input" value={f.growth} onChange={e => set('growth', e.target.value)} /></Field>
          </div>
          <Field id="rq-cond" label="Condiciones relevantes" hint="No incluyas remuneraciones ni datos contractuales en este paso."><textarea id="rq-cond" className="textarea" style={{ minHeight: 64 }} value={f.conditions} onChange={e => set('conditions', e.target.value)} /></Field>
        </>}
        <div className="row" style={{ justifyContent: 'flex-end' }}><button type="button" className="btn" onClick={onClose}>Cancelar</button><button className="btn accent" type="submit">{c.cta}</button></div>
      </form>
    </Modal>
  );
}
export { MultiChips };
