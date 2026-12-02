import { useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import { Link } from './nav';
import { Inbox, PackageOpen, CalendarCheck, X } from 'lucide-react';
import { useVisitor, dismissHint } from '../services/visitor';
import { useAppState } from '../services/store';
import { listTalent } from '../services/api';

/** Buzón «Talento seleccionado»: aquí llegan los perfiles que el cliente guarda con la etiqueta. Desde aquí compara, descarga o agenda. */
export function TalentTray({ onSchedule }: { onSchedule: () => void }) {
  const vis = useVisitor(); const loc = useLocation(); const s = useAppState(); const n = vis.shortlist.length;
  const codes = useMemo(() => { const m = new Map(listTalent().map(t => [t.id, t.code])); return vis.shortlist.map(id => m.get(id)).filter(Boolean) as string[]; }, [vis.shortlist, s.professionals]); // eslint-disable-line
  if (['/mi-seleccion', '/comparar'].includes(loc.pathname)) return null;
  if (!n) {
    if (vis.hintDismissed || !['/explorar'].includes(loc.pathname)) return null;
    return <div className="tray tray-empty no-print" role="region" aria-label="Talento seleccionado"><span className="tray-ic" data-tray><Inbox aria-hidden /></span><div className="tray-txt"><b>Talento seleccionado</b><span>Toca la etiqueta de un perfil para guardarlo aquí.</span></div><button className="btn sm ghost tray-x" aria-label="Cerrar aviso" onClick={dismissHint}><X /></button></div>;
  }
  return <div className="tray no-print" role="region" aria-label="Talento seleccionado">
    <div className="tray-main"><span className="tray-ic" data-tray key={n}><Inbox aria-hidden /><i className="tray-n" aria-label={`${n} seleccionados`}>{n}</i></span>
      <div className="tray-txt"><b>Talento seleccionado</b><span className="tray-chips">{codes.slice(0, 3).join(' · ')}{codes.length > 3 ? ` · +${codes.length - 3}` : ''}</span></div></div>
    <div className="tray-actions">{n > 1 && <Link className="btn sm" to="/comparar">Comparar</Link>}<Link className="btn sm" to="/mi-seleccion"><PackageOpen /><span className="short-only">Descargar</span><span className="long-only">Ver y descargar</span></Link><button className="btn sm primary" onClick={onSchedule}><CalendarCheck /><span className="short-only">Agendar</span><span className="long-only">Agendar entrevista</span></button></div>
  </div>;
}
