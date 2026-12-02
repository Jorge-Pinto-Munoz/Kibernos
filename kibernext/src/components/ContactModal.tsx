import { useState } from 'react';
import { Copy, KeyRound, ExternalLink } from 'lucide-react';
import { Link } from './nav';
import { Modal, attempt, toast } from './ui';
import { useAppState } from '../services/store';
import { useVisitor, rememberCode, selectionKey } from '../services/visitor';
import { createSelectionCode } from '../services/api';

/** Contacto con KIBERNUM (no con los profesionales). Sin formularios ni correo del visitante: se entrega un código de selección. */
export function ContactModal({ onClose }: { onClose: () => void }) {
  const s = useAppState(); const vis = useVisitor(); const ch = s.settings.contact; const [busy, setBusy] = useState(false);
  const key = selectionKey(vis.shortlist, vis.months); const code = vis.code && vis.code.key === key ? vis.code.code : null; const n = vis.shortlist.length;
  const gen = () => { setBusy(true); const r = attempt(() => createSelectionCode(vis.shortlist, vis.months)); if (r.ok) rememberCode(r.value.code, vis.shortlist, vis.months); setBusy(false); };
  const copy = async (text: string, msg: string) => { try { await navigator.clipboard.writeText(text); toast(msg); } catch { toast('No se pudo copiar automáticamente. Selecciona el texto y cópialo.', 'err'); } };
  const summary = code ? `Selección ${code}: ${n} perfiles · plan de ${vis.months} meses` : '';
  return <Modal title="Contactar a Kibernum" onClose={onClose}><div className="stack">
    <p className="small muted">Kibernum es quien conecta, valida y coordina cada oportunidad. Por eso los perfiles no muestran nombres ni datos de contacto, y no necesitas dejarnos tus datos aquí.</p>
    <div className="card soft flat stack" style={{ '--gap': '8px' } as React.CSSProperties}><b><KeyRound size={15} aria-hidden style={{ verticalAlign: '-2px' }} /> Tu código de selección</b>
      {n === 0 ? <><p className="small">Aún no tienes perfiles en tu selección. Agrégalos y genera un código para que podamos ver exactamente cuáles te interesan.</p><Link className="btn sm" to="/explorar" onClick={onClose}>Explorar perfiles</Link></> :
        code ? <><div aria-live="polite" style={{ fontSize: 30, fontWeight: 700, letterSpacing: '.08em', fontVariantNumeric: 'tabular-nums' }}>{code}</div><div className="small muted">{n} perfiles · plan de {vis.months} meses</div><div className="row"><button className="btn sm" onClick={() => copy(code, 'Código copiado')}><Copy size={14} />Copiar código</button><button className="btn sm" onClick={() => copy(summary, 'Resumen copiado')}>Copiar resumen</button></div></> :
        <><p className="small">Tienes {n} perfil{n > 1 ? 'es' : ''} en tu selección. Genera un código y compártelo con tu ejecutivo de Kibernum.</p><button className="btn accent" onClick={gen} disabled={busy}>Generar código de selección</button></>}
    </div>
    <div className="card flat stack" style={{ '--gap': '6px' } as React.CSSProperties}><b>{ch.label}</b><p className="small muted">{ch.detail}</p>{ch.href && <a className="btn sm primary" href={ch.href} target="_blank" rel="noopener noreferrer" style={{ alignSelf: 'flex-start' }}>Escribir a Kibernum <ExternalLink size={14} aria-hidden /></a>}</div>
    <div className="row" style={{ justifyContent: 'flex-end' }}><button className="btn" onClick={onClose}>Cerrar</button></div></div></Modal>;
}
