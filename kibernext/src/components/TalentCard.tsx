import { Link } from './nav';
import { Bookmark, BookmarkCheck, Check, Handshake } from 'lucide-react';
import type { ClientTalent } from '../domain/clientView';
import type { MatchResult } from '../domain/matching';

export const roleTitle = (t: ClientTalent) => `${t.seniority} ${t.specialty}`;
export function Avatar({ t, size }: { t: Pick<ClientTalent, 'initials' | 'hasPhoto'>; size?: 'lg' }) {
  // Las fotos son opcionales y autorizadas; el prototipo no incluye fotos reales: se usa un monograma.
  return <div className={`avatar${size ? ' lg' : ''}${t.hasPhoto ? ' green' : ''}`} aria-hidden>{t.initials}</div>;
}
export function MatchBadge({ m }: { m: MatchResult }) { return <span className={`tag ${m.category === 'Coincidencia relevante' ? 'green' : m.category === 'Coincidencia parcial' ? 'info' : 'warn'}`}>{m.category}</span>; }

export function TalentCard({ t, saved, selected, onSave, onSelect, onInterest, why, match, layout = 'card' }: {
  t: ClientTalent; saved?: boolean; selected?: boolean; onSave?: () => void; onSelect?: () => void; onInterest?: () => void; why?: string[]; match?: MatchResult; layout?: 'card' | 'list';
}) {
  const principal = t.skills.filter(s => s.kind === 'principal').slice(0, 5);
  if (layout === 'list') return (
    <article className={`card hover list-row${selected ? ' selected' : ''}`} aria-label={`${t.displayName}, ${roleTitle(t)}`}>
      <div className="row">{onSelect && <input type="checkbox" checked={!!selected} onChange={onSelect} aria-label={`Seleccionar ${t.displayName}`} style={{ width: 18, height: 18, accentColor: 'var(--accent)' }} />}<Avatar t={t} /></div>
      <div><h3 className="h3" style={{ fontSize: 16 }}>{roleTitle(t)}</h3><div className="muted small">{t.displayName} · {t.years} años de experiencia</div></div>
      <div className="small muted">{t.industries.join(' · ')}</div>
      <div className="row" style={{ gap: 6 }}>{principal.map(s => <span className="tag" key={s.tech}>{s.tech}</span>)}{match && <MatchBadge m={match} />}</div>
      <div className="row" style={{ gap: 6 }}><Link className="btn sm" to={`/talento/${t.id}`}>Conocer trayectoria</Link>{onSave && <button className="btn sm ghost icon-btn" style={{ width: 32, height: 32 }} onClick={onSave} aria-label={saved ? 'Quitar de mi selección' : 'Agregar a mi selección'}>{saved ? <BookmarkCheck size={16} /> : <Bookmark size={16} />}</button>}</div>
    </article>
  );
  return (
    <article className={`card hover tcard${selected ? ' selected' : ''}`} aria-label={`${t.displayName}, ${roleTitle(t)}`}>
      <div className="row between" style={{ alignItems: 'flex-start' }}>
        <div className="row" style={{ gap: 12, alignItems: 'flex-start' }}><Avatar t={t} /><div><h3>{roleTitle(t)}</h3><div className="sub">{t.displayName}{t.availability ? ` · ${t.availability === 'Inmediata' ? 'Disponibilidad inmediata' : `Disponible ${t.availability.toLowerCase()}`}` : ''}</div></div></div>
        {onSelect && <label className="check" style={{ gap: 6 }}><input type="checkbox" checked={!!selected} onChange={onSelect} /><span className="sr-only">Seleccionar {t.displayName}</span></label>}
      </div>
      <div className="small"><b style={{ fontWeight: 600 }}>{t.years} años de experiencia</b> en {t.industries.join(' y ').toLowerCase()}.</div>
      <div className="row" style={{ gap: 6 }}>{principal.map(s => <span className="tag" key={s.tech}>{s.tech}</span>)}</div>
      {match && <div className="row" style={{ gap: 6 }}><MatchBadge m={match} /></div>}
      {t.summary && <div className="blk"><b>Lo que puedo aportar</b>{t.summary}</div>}
      {t.nextChallenge && <div className="blk"><b>Mi próximo desafío</b>{t.nextChallenge}</div>}
      {why && why.length > 0 && <div className="tiny muted">{why.join(' · ')}</div>}
      <div className="actions">
        <Link className="btn sm primary" to={`/talento/${t.id}`}>Conocer trayectoria</Link>
        {onSave && <button className="btn sm" onClick={onSave} aria-pressed={saved}>{saved ? <><Check size={14} />En mi selección</> : <><Bookmark size={14} />Agregar a mi selección</>}</button>}
        {onInterest && <button className="btn sm" onClick={onInterest}><Handshake size={14} />Hablemos de este perfil</button>}
      </div>
    </article>
  );
}
export function CardSkeletons({ n = 6 }: { n?: number }) { return <div className="grid auto" aria-busy="true" aria-label="Cargando perfiles">{Array.from({ length: n }, (_, i) => <div key={i} className="skeleton" style={{ height: 300 }} />)}</div>; }
