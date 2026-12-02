// Enlaces de navegación. En visores sin URL base (vista previa de archivos/webviews) se usa un router en memoria y NO se
// renderizan enlaces reales (href): así el visor no intercepta cada toque con «¿Abrir enlace?».
import { forwardRef, type AnchorHTMLAttributes, type ReactNode } from 'react';
import { Link as RLink, NavLink as RNavLink, useLocation, useNavigate, useResolvedPath } from 'react-router-dom';

export const urlOk = () => { try { new URL('/', window.location.href); return /^(https?|file):$/.test(window.location.protocol); } catch { return false; } };
export const IS_MEMORY = typeof window !== 'undefined' && !urlOk();

type Props = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> & { to: string; end?: boolean; children?: ReactNode };

function Fake({ to, end, children, onClick, onKeyDown, className, nav, ...rest }: Props & { nav?: boolean }, ref: React.Ref<HTMLAnchorElement>) {
  const go = useNavigate(); const loc = useLocation(); const target = useResolvedPath(to);
  const active = nav ? (end ? loc.pathname === target.pathname : loc.pathname === target.pathname || loc.pathname.startsWith(target.pathname.replace(/\/$/, '') + '/')) : false;
  const act = () => go(to);
  return <a ref={ref} role="link" tabIndex={0} aria-current={active ? 'page' : undefined} className={className} {...rest}
    onClick={e => { onClick?.(e); if (!e.defaultPrevented) { e.preventDefault(); act(); } }}
    onKeyDown={e => { onKeyDown?.(e); if (!e.defaultPrevented && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); act(); } }}>{children}</a>;
}
const FakeLink = forwardRef(Fake);
export const Link = forwardRef<HTMLAnchorElement, Props>((p, ref) => IS_MEMORY ? <FakeLink ref={ref} {...p} /> : <RLink ref={ref} {...p} />);
export const NavLink = forwardRef<HTMLAnchorElement, Props>((p, ref) => IS_MEMORY ? <FakeLink ref={ref} nav {...p} /> : <RNavLink ref={ref} {...p} />);
Link.displayName = 'Link'; NavLink.displayName = 'NavLink';
