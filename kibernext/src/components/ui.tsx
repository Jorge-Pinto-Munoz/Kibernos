import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { X, CheckCircle2, AlertTriangle, Info } from 'lucide-react';
import { Forbidden } from '../domain/permissions';
import { ValidationError } from '../services/api';
import type { SkillLevel } from '../domain/types';
import { SKILL_LEVELS } from '../domain/types';

// ---- Toasts ----
type T = { id: number; msg: string; kind: 'ok' | 'err' | 'info' };
let toasts: T[] = []; const subs = new Set<() => void>(); let n = 0;
const emit = () => subs.forEach(s => s());
export function toast(msg: string, kind: T['kind'] = 'ok') { const id = ++n; toasts = [...toasts, { id, msg, kind }]; emit(); setTimeout(() => { toasts = toasts.filter(t => t.id !== id); emit(); }, 4200); }
export function Toaster() {
  const list = useSyncExternalStore(cb => { subs.add(cb); return () => subs.delete(cb); }, () => toasts);
  return <div className="toasts" role="status" aria-live="polite">{list.map(t => <div key={t.id} className={`toast ${t.kind}`}>{t.kind === 'ok' ? <CheckCircle2 size={18} aria-hidden /> : t.kind === 'err' ? <AlertTriangle size={18} aria-hidden /> : <Info size={18} aria-hidden />}<span>{t.msg}</span></div>)}</div>;
}

/** Ejecuta una acción de servicio. Muestra éxito/error y devuelve errores de campo para formularios. */
export function attempt<T>(fn: () => T, okMsg?: string): { ok: true; value: T } | { ok: false; errors: Record<string, string> } {
  try { const value = fn(); if (okMsg) toast(okMsg, 'ok'); return { ok: true, value }; }
  catch (e) {
    if (e instanceof ValidationError) { const errs = e.fields; toast(Object.values(errs)[0] ?? e.message, 'err'); return { ok: false, errors: errs }; }
    if (e instanceof Forbidden) { toast(e.message, 'err'); return { ok: false, errors: {} }; }
    toast('Ocurrió un error inesperado. Inténtalo nuevamente.', 'err'); console.error(e); return { ok: false, errors: {} };
  }
}

// ---- Modal accesible ----
export function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDivElement>(null); const prev = useRef<Element | null>(null);
  useEffect(() => {
    prev.current = document.activeElement; ref.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'Tab' && ref.current) { const f = ref.current.querySelectorAll<HTMLElement>('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'); if (!f.length) return; const a = f[0], z = f[f.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } }
    };
    document.addEventListener('keydown', onKey); document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; (prev.current as HTMLElement | null)?.focus?.(); };
  }, [onClose]);
  return (
    <div className="backdrop" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className={`modal${wide ? ' wide' : ''}`} role="dialog" aria-modal="true" aria-label={title} ref={ref} tabIndex={-1}>
        <div className="row between" style={{ marginBottom: 16 }}><h2 className="h2">{title}</h2><button className="btn ghost icon-btn" onClick={onClose} aria-label="Cerrar"><X size={18} /></button></div>
        {children}
      </div>
    </div>
  );
}

// ---- Piezas pequeñas ----
export function Field({ label, error, hint, children, id }: { label: string; error?: string; hint?: string; children: ReactNode; id: string }) {
  return <div className="field"><label htmlFor={id}>{label}</label>{children}{hint && !error && <span className="hint" id={`${id}-h`}>{hint}</span>}{error && <span className="err" id={`${id}-e`} role="alert">{error}</span>}</div>;
}
export const Empty = ({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) => <div className="empty fade-in"><h3>{title}</h3><div className="muted" style={{ maxWidth: 460, margin: '0 auto 16px' }}>{children}</div>{action}</div>;
export const DemoTag = ({ children = 'Demostración' }: { children?: ReactNode }) => <span className="demo-tag">{children}</span>;
export const NotImplemented = ({ children }: { children: ReactNode }) => <div className="alert lilac"><Info size={18} aria-hidden style={{ flex: 'none', marginTop: 2 }} /><div>{children}</div></div>;
export function PageHead({ eyebrow, title, children, actions }: { eyebrow?: string; title: string; children?: ReactNode; actions?: ReactNode }) {
  return <div className="row between" style={{ alignItems: 'flex-end', marginBottom: 24, gap: 16 }}><div className="stack" style={{ '--gap': '8px' } as React.CSSProperties}>{eyebrow && <div className="eyebrow">{eyebrow}</div>}<h1 className="h1">{title}</h1>{children && <p className="lead" style={{ fontSize: 16 }}>{children}</p>}</div>{actions}</div>;
}
export function LevelBar({ level, secondary }: { level: SkillLevel; secondary?: boolean }) {
  const k = SKILL_LEVELS.indexOf(level) + 1;
  return <div className={`levelbar${secondary ? ' sec' : ''}`} role="img" aria-label={`${level} (${k} de 4)`}>{[1, 2, 3, 4].map(i => <i key={i} className={i <= k ? 'on' : ''} />)}</div>;
}
/** Simula latencia de servicio para mostrar estados de carga (en producción, el estado real de la petición). */
export function useDelayed<T>(value: T, deps: unknown[], ms = 220): { value: T; loading: boolean } {
  const [state, setState] = useState({ value, loading: false });
  useEffect(() => { setState(s => ({ ...s, loading: true })); const t = setTimeout(() => setState({ value, loading: false }), ms); return () => clearTimeout(t); /* eslint-disable-next-line */ }, deps);
  return state;
}
export const fmtDate = (iso?: string) => iso ? new Date(iso).toLocaleDateString('es-CL', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';
export const ago = (iso: string) => { const d = Math.round((Date.now() - new Date(iso).getTime()) / 86400000); return d <= 0 ? 'hoy' : d === 1 ? 'ayer' : `hace ${d} días`; };
export function Confirm({ title, children, onConfirm, onCancel, confirmLabel = 'Confirmar' }: { title: string; children: ReactNode; onConfirm: () => void; onCancel: () => void; confirmLabel?: string }) {
  return <Modal title={title} onClose={onCancel}><div className="stack">{children}<div className="row" style={{ justifyContent: 'flex-end' }}><button className="btn" onClick={onCancel}>Cancelar</button><button className="btn primary" onClick={onConfirm}>{confirmLabel}</button></div></div></Modal>;
}
export function MultiChips({ options, value, onChange, label }: { options: string[]; value: string[]; onChange: (v: string[]) => void; label: string }) {
  return <div className="checks" role="group" aria-label={label}>{options.map(o => <button type="button" key={o} className="chip" aria-pressed={value.includes(o)} onClick={() => onChange(value.includes(o) ? value.filter(x => x !== o) : [...value, o])}>{o}</button>)}</div>;
}
