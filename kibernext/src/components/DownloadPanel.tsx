import { useState } from 'react';
import { FileText, FileArchive, FileSpreadsheet, PackageOpen, MessageCircle, Mail, Share2, Copy } from 'lucide-react';
import { useAppState } from '../services/store';
import { useVisitor, rememberCode, selectionKey } from '../services/visitor';
import { createSelectionCode } from '../services/api';
import { buildCvPdf, buildPack, buildSummaryPdf, canShareFiles, cvAvailable, download, mailUrl, shareNative, shareText, stamp, whatsappUrl } from '../services/documents';
import { exportSelection } from '../services/exportSelection';
import type { ClientTalent } from '../domain/clientView';
import { attempt, toast } from './ui';

/** «Llévate tu selección»: descarga la hoja resumen, los CV anónimos y el Excel, o compártelos. Sin formularios ni datos del cliente. */
export function DownloadPanel({ talents, single = false }: { talents: ClientTalent[]; single?: boolean }) {
  const s = useAppState(); const vis = useVisitor(); const plan = s.settings.plan; const [busy, setBusy] = useState<string | null>(null);
  const ids = talents.map(t => t.id); const withCv = talents.filter(cvAvailable); const n = talents.length;
  const ensureCode = (): string | null => {
    const key = selectionKey(ids, vis.months); if (vis.code && vis.code.key === key) return vis.code.code;
    const r = attempt(() => createSelectionCode(ids, vis.months)); if (!r.ok) return null; rememberCode(r.value.code, ids, vis.months); return r.value.code;
  };
  const run = async (id: string, fn: (code: string | null) => Promise<void>, ok: string) => {
    setBusy(id); try { const code = ensureCode(); await fn(code); toast(ok); } catch { toast('No se pudo generar el archivo en este visor. Ábrelo en tu navegador o usa «Copiar texto».', 'err'); } setBusy(null);
  };
  const text = (code: string | null) => shareText(talents, code, vis.months);
  const one = talents[0];
  return <section className="card stack" style={{ '--gap': '20px' } as React.CSSProperties} id="descargar" aria-labelledby="dl-h">
    <div><h2 id="dl-h" className="h3">{single ? 'Descargar información' : 'Llévate tu selección'}</h2><p className="small muted" style={{ marginTop: 6 }}>{single ? 'Descarga la hoja resumen o el CV anónimo de este perfil.' : `${n} perfil${n === 1 ? '' : 'es'} · CV disponible en ${withCv.length} de ${n}. Los CV son la versión anónima de Kibernum: sin nombre ni datos de contacto.`}</p></div>
    {!single && <div className="btns"><button className="btn primary lg block" disabled={!n || !!busy} onClick={() => run('pack', async code => { const { data } = await buildPack(talents, code, plan, vis.months, { summary: true, excel: true, cvs: true }); download(data as BlobPart, `Kibernum-seleccion-${stamp()}.zip`, 'application/zip'); }, 'Paquete descargado: resumen, Excel y CV')}><PackageOpen />{busy === 'pack' ? 'Preparando…' : 'Descargar todo (ZIP)'}</button></div>}
    <div className="btns cols">
      <button className="btn" disabled={!n || !!busy} onClick={() => run('pdf', async code => download(await buildSummaryPdf(talents, code, plan, vis.months) as BlobPart, `Kibernum-resumen-${stamp()}.pdf`, 'application/pdf'), 'Hoja resumen descargada')}><FileText />Hoja resumen (PDF)</button>
      {single && one ? <button className="btn" disabled={!cvAvailable(one) || !!busy} onClick={() => run('cv', async () => download(await buildCvPdf(one) as BlobPart, `${one.code}-CV-Kibernum.pdf`, 'application/pdf'), 'CV descargado')}><FileArchive />{cvAvailable(one) ? 'CV anónimo (PDF)' : 'CV no disponible'}</button>
        : <button className="btn" disabled={!withCv.length || !!busy} onClick={() => run('cvs', async code => { const { data } = await buildPack(talents, code, plan, vis.months, { cvs: true }); download(data as BlobPart, `Kibernum-CV-${stamp()}.zip`, 'application/zip'); }, `${withCv.length} CV descargados en un ZIP`)}><FileArchive />CVs ({withCv.length}) en ZIP</button>}
      {!single && <button className="btn" disabled={!n || !!busy} onClick={() => run('xls', async code => { await exportSelection(talents, code, plan, vis.months); }, 'Excel descargado')}><FileSpreadsheet />Resumen en Excel</button>}
    </div>
    <div><div className="eyebrow" style={{ marginBottom: 12 }}>Compartir</div>
      <div className="btns cols">
        <button className="btn accent" disabled={!n || !!busy} onClick={() => { const code = ensureCode(); window.open(whatsappUrl(text(code)), '_blank', 'noopener'); }}><MessageCircle />WhatsApp</button>
        <button className="btn" disabled={!n || !!busy} onClick={() => { const code = ensureCode(); window.location.href = mailUrl(text(code)); }}><Mail />Correo</button>
        {canShareFiles() && <button className="btn" disabled={!n || !!busy} onClick={() => run('share', async code => { const pdf = await buildSummaryPdf(talents, code, plan, vis.months); await shareNative(text(code), [new File([pdf as BlobPart], `Kibernum-resumen-${stamp()}.pdf`, { type: 'application/pdf' })]); }, 'Listo para compartir')}><Share2 />Compartir PDF…</button>}
        <button className="btn" disabled={!n} onClick={async () => { const code = ensureCode(); try { await navigator.clipboard.writeText(text(code)); toast('Texto copiado'); } catch { toast('No se pudo copiar automáticamente.', 'err'); } }}><Copy />Copiar texto</button>
      </div></div>
    <p className="tiny muted">El texto compartido incluye el código de selección para que tu ejecutivo de Kibernum lo reconozca. No incluye datos personales de nadie.</p>
  </section>;
}
