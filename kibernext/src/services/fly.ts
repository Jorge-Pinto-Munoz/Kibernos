/** Gesto de selección: un chip con el código del perfil vuela desde la etiqueta hasta el buzón «Talento seleccionado». Respeta «reducir movimiento». */
export function flyToTray(from: Element, label: string) {
  if (typeof window === 'undefined' || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  const go = () => {
    const target = document.querySelector('[data-tray]'); const a = from.getBoundingClientRect(); if (!a.width) return;
    const t = target ? target.getBoundingClientRect() : { left: window.innerWidth / 2, top: window.innerHeight - 44, width: 0, height: 0 };
    const el = document.createElement('div'); el.className = 'fly'; el.textContent = label; el.setAttribute('aria-hidden', 'true');
    el.style.left = `${a.left + a.width / 2}px`; el.style.top = `${a.top + a.height / 2}px`; document.body.appendChild(el);
    const dx = t.left + t.width / 2 - (a.left + a.width / 2); const dy = t.top + t.height / 2 - (a.top + a.height / 2);
    const anim = el.animate([{ transform: 'translate(-50%, -50%) scale(1)', opacity: 1 }, { transform: `translate(calc(-50% + ${dx * 0.5}px), calc(-50% + ${dy * 0.35 - 40}px)) scale(1.05)`, opacity: 1, offset: 0.45 }, { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(.35)`, opacity: .15 }], { duration: 700, easing: 'cubic-bezier(.4,0,.2,1)' });
    anim.onfinish = () => { el.remove(); target?.classList.remove('bump'); void (target as HTMLElement | null)?.offsetWidth; target?.classList.add('bump'); };
  };
  requestAnimationFrame(() => requestAnimationFrame(go)); // espera a que el buzón se pinte
}
