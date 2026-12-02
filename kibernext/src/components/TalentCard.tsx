import { Link } from './nav';
import { Check, Plus, Bookmark } from 'lucide-react';
import type { ClientTalent } from '../domain/clientView';
import type { MatchResult } from '../domain/matching';
import { flyToTray } from '../services/fly';

export const roleTitle = (t: ClientTalent) => `${t.seniority} ${t.specialty}`;
export function Avatar({ t, size }: { t: Pick<ClientTalent, 'initials' | 'hasPhoto'>; size?: 'lg' | 'xl' }) {
  // Sin fotos: los perfiles son anónimos (monograma de la especialidad).
  return <div className={`avatar${size ? ` ${size}` : ''}`} aria-hidden>{t.initials}</div>;
}
export function MatchBadge({ m }: { m: MatchResult }) { return <span className={`tag ${m.category === 'Coincidencia relevante' ? 'green' : m.category === 'Coincidencia parcial' ? 'info' : 'warn'}`}>{m.category}</span>; }

/** Etiqueta de favoritos (como en redes sociales): guarda el perfil en el buzón «Talento seleccionado». */
export function TagButton({ selected, onClick, label }: { selected?: boolean; onClick?: () => void; label: string }) {
  return <button type="button" className={`tagbtn${selected ? ' on' : ''}`} aria-pressed={!!selected} aria-label={`${selected ? 'Quitar de la selección' : 'Seleccionar'}: ${label}`} title={selected ? 'Quitar de tu selección' : 'Guardar en tu selección de talento'}
    onClick={e => { const el = e.currentTarget; const add = !selected; onClick?.(); if (add) flyToTray(el, label); }}><Bookmark fill={selected ? 'currentColor' : 'none'} aria-hidden /></button>;
}
/** Botón de selección con texto (pasaporte y listas). */
export function SelectButton({ selected, onClick, block = true, label }: { selected?: boolean; onClick?: () => void; block?: boolean; label: string }) {
  return <button type="button" className={`btn${block ? ' block' : ''}`} aria-pressed={!!selected} aria-label={`${selected ? 'Quitar de la selección' : 'Seleccionar'}: ${label}`} onClick={e => { const el = e.currentTarget; const add = !selected; onClick?.(); if (add) flyToTray(el, label); }}>{selected ? <Check /> : <Plus />}{selected ? 'Seleccionado' : 'Seleccionar'}</button>;
}

export function TalentCard({ t, saved, onSave, why, match, layout = 'card' }: {
  t: ClientTalent; saved?: boolean; onSave?: () => void; why?: string[]; match?: MatchResult; layout?: 'card' | 'list';
}) {
  const principal = t.skills.filter(s => s.kind === 'principal').slice(0, 5);
  if (layout === 'list') return (
    <article className={`card hover list-row${saved ? ' selected' : ''}`} aria-label={`${t.displayName}, ${roleTitle(t)}`}>
      <Avatar t={t} />
      <div><h3 className="h3">{roleTitle(t)}</h3><div className="muted small">{t.displayName} · {t.years} años de experiencia</div></div>
      <div className="small muted">{t.industries.join(' · ')}</div>
      <div className="row" style={{ gap: 6 }}>{principal.map(s => <span className="tag" key={s.tech}>{s.tech}</span>)}{match && <MatchBadge m={match} />}</div>
      <div className="btns inline"><Link className="btn sm" to={`/talento/${t.id}`}>Ver perfil</Link>{onSave && <TagButton selected={saved} onClick={onSave} label={t.displayName} />}</div>
    </article>
  );
  return (
    <article className={`card hover tcard${saved ? ' selected' : ''}`} aria-label={`${t.displayName}, ${roleTitle(t)}`}>
      <div className="row" style={{ gap: 14, alignItems: 'flex-start', flexWrap: 'nowrap' }}><Avatar t={t} /><div style={{ minWidth: 0, flex: 1 }}><h3>{roleTitle(t)}</h3><div className="sub"><b style={{ fontWeight: 500, color: 'var(--ink)' }}>{t.displayName}</b>{t.availability ? ` · ${t.availability === 'Inmediata' ? 'Disponibilidad inmediata' : `Disponible ${t.availability.toLowerCase()}`}` : ''}</div></div>{onSave && <TagButton selected={saved} onClick={onSave} label={t.displayName} />}</div>
      <div className="small"><b style={{ fontWeight: 600 }}>{t.years} años de experiencia</b> en {t.industries.join(' y ').toLowerCase()}.</div>
      <div className="row" style={{ gap: 6 }}>{principal.map(s => <span className="tag" key={s.tech}>{s.tech}</span>)}</div>
      {match && <div><MatchBadge m={match} /></div>}
      {t.summary && <div className="blk"><b>Lo que puedo aportar</b>{t.summary}</div>}
      {t.nextChallenge && <div className="blk"><b>Mi próximo desafío</b>{t.nextChallenge}</div>}
      {why && why.length > 0 && <div className="tiny muted">{why.join(' · ')}</div>}
      <div className="actions"><Link className="btn primary block" to={`/talento/${t.id}`}>Ver perfil</Link></div>
    </article>
  );
}
export function CardSkeletons({ n = 6 }: { n?: number }) { return <div className="grid auto" aria-busy="true" aria-label="Cargando perfiles">{Array.from({ length: n }, (_, i) => <div key={i} className="skeleton" style={{ height: 320 }} />)}</div>; }
