import { useState } from 'react';
import { useAppState } from '../../services/store';
import { myProfile, updateMyProfile, declareSkill, addMyCertification, requestCorrection, setConsent } from '../../services/api';
import { attempt, Field, NotImplemented, LevelBar, MultiChips, PageHead } from '../../components/ui';
import { ALL_TECH_NAMES } from '../../domain/taxonomy';
import { SKILL_LEVELS, EVIDENCE_LABEL, type Availability, type Modality, type SkillLevel } from '../../domain/types';
import { toClientView } from '../../domain/clientView';
import { Avatar, roleTitle } from '../../components/TalentCard';

export function ProProfile() {
  const s = useAppState(); void s.professionals; const p = myProfile();
  const [f, setF] = useState({ summary: p.summary, nextChallenge: p.nextChallenge, aspirations: p.aspirations.join(', '), modalities: p.modalities as string[], availability: p.availability as string, location: p.location });
  const [errs, setErrs] = useState<Record<string, string>>({}); const [sk, setSk] = useState({ tech: '', level: 'Experiencia práctica' as SkillLevel, years: '' }); const [skErr, setSkErr] = useState<Record<string, string>>({});
  const [ct, setCt] = useState({ name: '', issuer: '', year: '', prog: false }); const [ctErr, setCtErr] = useState<Record<string, string>>({}); const [corr, setCorr] = useState(''); const [corrErr, setCorrErr] = useState('');
  return <div className="container section stack" style={{ '--gap': '28px' } as React.CSSProperties}>
    <PageHead eyebrow="My Next Challenge" title="Mi perfil y mis aspiraciones">Esta información alimenta tu Talent Passport. Los cambios los revisa Talent Acquisition antes de reflejarse como «validados».</PageHead>
    <form className="card stack" noValidate onSubmit={e => { e.preventDefault(); const r = attempt(() => updateMyProfile({ summary: f.summary, nextChallenge: f.nextChallenge, aspirations: f.aspirations.split(',').map(x => x.trim()).filter(Boolean), modalities: f.modalities as Modality[], availability: f.availability as Availability, location: f.location }), 'Perfil actualizado'); setErrs(r.ok ? {} : r.errors); }}>
      <h2 className="h3">Lo que puedo aportar y mi próximo desafío</h2>
      <Field id="ps" label="Lo que puedo aportar" error={errs.summary}><textarea id="ps" className="textarea" value={f.summary} onChange={e => setF({ ...f, summary: e.target.value })} aria-invalid={!!errs.summary} /></Field>
      <Field id="pn" label="Mi próximo desafío" error={errs.nextChallenge}><textarea id="pn" className="textarea" style={{ minHeight: 72 }} value={f.nextChallenge} onChange={e => setF({ ...f, nextChallenge: e.target.value })} aria-invalid={!!errs.nextChallenge} /></Field>
      <Field id="pa" label="Aspiraciones (separadas por coma)"><input id="pa" className="input" value={f.aspirations} onChange={e => setF({ ...f, aspirations: e.target.value })} /></Field>
      <div className="grid c2"><div className="field"><span className="label">Modalidad de trabajo preferida</span><MultiChips label="Modalidades" options={['Remoto', 'Híbrido', 'Presencial']} value={f.modalities} onChange={v => setF({ ...f, modalities: v })} />{errs.modalities && <span className="err" role="alert">{errs.modalities}</span>}</div>
        <Field id="pv" label="Disponibilidad"><select id="pv" className="select" value={f.availability} onChange={e => setF({ ...f, availability: e.target.value })}>{['Inmediata', 'En 2 semanas', 'En 30 días', 'A convenir'].map(x => <option key={x}>{x}</option>)}</select></Field></div>
      <Field id="pl" label="Ubicación general"><input id="pl" className="input" value={f.location} onChange={e => setF({ ...f, location: e.target.value })} /></Field>
      <div className="row" style={{ justifyContent: 'flex-end' }}><button className="btn primary">Guardar cambios</button></div>
    </form>

    <section className="card stack"><h2 className="h3">Mi ADN tecnológico</h2>
      {p.skills.map(x => <div className="dna-row" key={x.tech}><div><b>{x.tech}</b><div className="tiny muted">{x.kind}</div></div><div><LevelBar level={x.validatedLevel ?? x.declaredLevel} secondary={x.kind === 'secundaria'} /><div className="tiny muted" style={{ marginTop: 4 }}>{x.validatedLevel ?? x.declaredLevel}</div></div><div className="row" style={{ gap: 4, justifyContent: 'flex-end' }}>{x.evidence.map(e => <span key={e} className={`tag ${e === 'self' ? '' : 'green'}`} title={EVIDENCE_LABEL[e]}>{EVIDENCE_LABEL[e].split(' ')[0]}</span>)}{x.status !== 'validado' && <span className="tag warn">en revisión</span>}</div></div>)}
      <hr className="sep" /><h3 className="h3">Declarar una nueva capacidad</h3>
      <form className="grid c3" noValidate onSubmit={e => { e.preventDefault(); const r = attempt(() => declareSkill(sk.tech, sk.level, sk.years ? Number(sk.years) : undefined), 'Capacidad declarada. Quedará como autodeclarada hasta su validación.'); if (r.ok) { setSk({ tech: '', level: 'Experiencia práctica', years: '' }); setSkErr({}); } else setSkErr(r.errors); }}>
        <Field id="st" label="Tecnología" error={skErr.tech}><input id="st" className="input" list="tl" value={sk.tech} onChange={e => setSk({ ...sk, tech: e.target.value })} aria-invalid={!!skErr.tech} /><datalist id="tl">{ALL_TECH_NAMES.map(t => <option key={t} value={t} />)}</datalist></Field>
        <Field id="sl" label="Nivel que declaras"><select id="sl" className="select" value={sk.level} onChange={e => setSk({ ...sk, level: e.target.value as SkillLevel })}>{SKILL_LEVELS.map(l => <option key={l}>{l}</option>)}</select></Field>
        <div className="field"><label htmlFor="sy">Años (opcional)</label><div className="row"><input id="sy" className="input" type="number" min={0} max={40} value={sk.years} onChange={e => setSk({ ...sk, years: e.target.value })} style={{ width: 90 }} /><button className="btn">Declarar</button></div></div>
      </form></section>

    <section className="card stack"><h2 className="h3">Certificaciones</h2>
      {p.certifications.length ? <ul style={{ margin: 0, paddingLeft: 18 }}>{p.certifications.map(c => <li key={c.name}>{c.name} {c.inProgress ? <span className="tag lilac">en curso</span> : c.year ? `(${c.year})` : ''}</li>)}</ul> : <p className="muted small">Aún no registras certificaciones.</p>}
      <form className="grid c3" noValidate onSubmit={e => { e.preventDefault(); const r = attempt(() => addMyCertification(ct.name, ct.issuer, ct.year ? Number(ct.year) : undefined, ct.prog), 'Certificación agregada (pendiente de validación)'); if (r.ok) { setCt({ name: '', issuer: '', year: '', prog: false }); setCtErr({}); } else setCtErr(r.errors); }}>
        <Field id="cn" label="Nombre" error={ctErr.name}><input id="cn" className="input" value={ct.name} onChange={e => setCt({ ...ct, name: e.target.value })} aria-invalid={!!ctErr.name} /></Field>
        <Field id="ci" label="Entidad"><input id="ci" className="input" value={ct.issuer} onChange={e => setCt({ ...ct, issuer: e.target.value })} /></Field>
        <div className="field"><label htmlFor="cy">Año</label><div className="row"><input id="cy" className="input" type="number" value={ct.year} onChange={e => setCt({ ...ct, year: e.target.value })} style={{ width: 100 }} /><label className="check"><input type="checkbox" checked={ct.prog} onChange={e => setCt({ ...ct, prog: e.target.checked })} />En curso</label><button className="btn">Agregar</button></div></div>
      </form></section>

    <section className="grid c2">
      <div className="card stack"><h2 className="h3">Currículum y video</h2><NotImplemented><b>Aún no implementado en el prototipo:</b> subir un currículum y un video de 45–60 segundos. En producción se alojan en almacenamiento privado, con URLs temporales y autorización específica.</NotImplemented></div>
      <form className="card stack" noValidate onSubmit={e => { e.preventDefault(); const r = attempt(() => requestCorrection(corr), 'Solicitud enviada a Talent Acquisition'); if (r.ok) { setCorr(''); setCorrErr(''); } else setCorrErr(r.errors.text ?? ''); }}><h2 className="h3">Solicitar una corrección</h2><Field id="cc" label="¿Qué dato debemos corregir?" error={corrErr}><textarea id="cc" className="textarea" style={{ minHeight: 72 }} value={corr} onChange={e => setCorr(e.target.value)} aria-invalid={!!corrErr} /></Field><div className="row" style={{ justifyContent: 'flex-end' }}><button className="btn">Enviar solicitud</button></div></form>
    </section>
  </div>;
}

export function ProPrivacy() {
  const s = useAppState(); void s.professionals; const p = myProfile(); const c = p.consent;
  const rows: [keyof typeof c, string, string][] = [
    ['publish', 'Aparecer en Kibernum para organizaciones', 'Sin esto, tu perfil no es visible para ninguna organización. Siempre se muestra solo con un código (por ejemplo KN-101).'], ['showAvailability', 'Mostrar mi disponibilidad', ''], ['showProjects', 'Mostrar proyectos autorizados', 'Se muestran sin nombre de cliente.'],
    ['cvOnRequest', 'Permitir que Kibernum comparta mi CV cuando avancemos en un proceso', 'Solo con tu autorización específica en cada caso; nunca se publica.'],
  ];
  const set = (k: keyof typeof c, v: boolean) => attempt(() => setConsent(p.id, { [k]: v } as never), v ? 'Preferencia guardada' : 'Preferencia guardada · el cambio es inmediato');
  const preview = { ...p, status: 'Publicado' as const }; const cv = toClientView(preview);
  return <div className="container section stack" style={{ '--gap': '28px' } as React.CSSProperties}>
    <PageHead eyebrow="Privacidad" title="Tú decides qué se comparte">Tu consentimiento es voluntario, granular y revocable en cualquier momento. Nunca se publican motivos de salida, información contractual ni remuneraciones.</PageHead>
    <div className="split" style={{ '--side': '340px' } as React.CSSProperties}>
      <section className="card stack" aria-label="Preferencias de consentimiento">{rows.map(([k, l, d]) => <label className="check" key={k as string} style={{ padding: '8px 0', borderBottom: '1px solid var(--line)' }}><input type="checkbox" checked={!!c[k]} onChange={e => set(k, e.target.checked)} /><span><b>{l}</b>{d && <span className="small muted" style={{ display: 'block' }}>{d}</span>}</span></label>)}
        <div className="alert info small"><div><b>Tu identidad está protegida.</b> Tu nombre, foto, video y datos de contacto nunca se muestran a las organizaciones. Kibernum los comparte solo si tú decides avanzar en un proceso concreto.</div></div>
        <p className="tiny muted">Versión de consentimiento: {c.version} · actualizado {new Date(c.updatedAt).toLocaleString('es-CL')}. {p.status !== 'Publicado' && <>Estado interno: <b>{p.status}</b>. Un perfil se publica solo cuando está validado y autorizado.</>}</p>
        {!c.publish && p.status === 'Pausado' && <div className="alert info small">Tu perfil está en pausa. Si quieres volver a ser visible, activa «Aparecer en Kibernum»; Talent Acquisition revisará tu perfil.</div>}
      </section>
      <aside className="card stack" aria-label="Vista previa para clientes"><h2 className="h3">Así te ven los clientes</h2>
        {c.publish && p.status === 'Publicado' ? <div className="stack" style={{ '--gap': '8px' } as React.CSSProperties}><div className="row"><Avatar t={cv} /><div><b>{roleTitle(cv)}</b><div className="small muted">{cv.displayName}</div></div></div><div className="small">{cv.years} años de experiencia · {cv.industries.join(', ')}</div><div className="row" style={{ gap: 4 }}>{cv.skills.slice(0, 5).map(x => <span className="tag" key={x.tech}>{x.tech}</span>)}</div><div className="small muted">Disponibilidad: {cv.availability ?? 'oculta'} · Proyectos: {cv.projects.length ? cv.projects.length : 'ocultos'} · Sin nombre, foto, video ni CV</div></div> : <p className="muted small">Tu perfil no es visible para clientes en este momento.</p>}
      </aside>
    </div>
  </div>;
}

export function ProLearning() {
  const s = useAppState(); void s.professionals; const p = myProfile();
  const current = p.skills.filter(x => x.kind === 'principal');
  return <div className="container section stack" style={{ '--gap': '28px' } as React.CSSProperties}>
    <PageHead eyebrow="Mi evolución profesional" title="Rutas de aprendizaje y nuevas capacidades">Distinguimos lo que ya dominas de lo que estás desarrollando.</PageHead>
    <div className="grid c2"><section className="card stack"><h2 className="h3">Capacidades actuales</h2><div className="row" style={{ gap: 6 }}>{current.map(x => <span className="tag green" key={x.tech}>{x.tech}</span>)}</div></section>
      <section className="card stack"><h2 className="h3">Capacidades en formación</h2>{p.learning.length ? p.learning.map(l => <div key={l.title}><b>{l.title}</b><div className="small muted">{l.kind} · {l.capability} · <span className={`tag ${l.progress === 'en curso' ? 'lilac' : ''}`}>{l.progress}</span></div></div>) : <p className="muted small">Aún no tienes rutas asignadas.</p>}</section></div>
    <section className="card stack"><h2 className="h3">Certificaciones en curso</h2>{p.certifications.filter(c => c.inProgress).map(c => <div key={c.name}>{c.name}</div>)}{!p.certifications.some(c => c.inProgress) && <p className="muted small">Sin certificaciones en curso.</p>}</section>
    <NotImplemented><b>Gestión avanzada de rutas de aprendizaje (Fase 3):</b> catálogo de cursos, seguimiento de avance y recomendaciones de formación aún no están implementados. Aquí se muestran las rutas registradas por tu equipo.</NotImplemented>
  </div>;
}
