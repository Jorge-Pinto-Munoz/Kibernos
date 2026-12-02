import { describe, it, expect, beforeEach } from 'vitest';
import { unzipSync } from 'fflate';
import * as api from '../src/services/api';
import { getState, setState } from '../src/services/store';
import { buildSeed } from '../src/data/seed';
import { buildCvPdf, buildPack, buildSummaryPdf, cvContent, summaryContent, shareText, safe, whatsappUrl, mailUrl, cvAvailable } from '../src/services/documents';

beforeEach(() => setState({ ...buildSeed(Date.parse('2026-12-02T12:00:00Z')), session: null }));
const all = () => api.listTalent(); const plan = () => getState().settings.plan;
const flat = (b: unknown) => JSON.stringify(b);

describe('documentos anónimos para el cliente', () => {
  it('el CV y el resumen no contienen nombre, correo ni datos de contacto', () => {
    const ts = all().slice(0, 10); const names = getState().professionals.map(p => p.name);
    ts.forEach(t => { const f = flat(cvContent(t)); names.forEach(n => expect(f).not.toContain(n)); expect(f).not.toMatch(/@|\+56|linkedin|whatsapp/i); expect(f).toContain(t.code); });
    const f2 = flat(summaryContent(ts, 'SEL-ABCDE', plan(), 6)); names.forEach(n => expect(f2).not.toContain(n)); expect(f2).toContain('SEL-ABCDE'); expect(f2).toContain('70% de descuento'); expect(flat(summaryContent(ts.slice(0, 1), null, plan(), 6))).toContain('50% de descuento'); expect(flat(summaryContent(ts.slice(0, 2), null, plan(), 6))).toContain('60% de descuento');
  });
  it('genera PDFs válidos con tildes y símbolos sin romperse', async () => {
    const t = all()[0]; const cv = await buildCvPdf(t); const sm = await buildSummaryPdf(all().slice(0, 6), 'SEL-ABCDE', plan(), 6);
    expect(new TextDecoder().decode(cv.slice(0, 5))).toBe('%PDF-'); expect(new TextDecoder().decode(sm.slice(0, 5))).toBe('%PDF-'); expect(cv.length).toBeGreaterThan(1500); expect(safe('Modernización → ≥ 5 años ✓ “ok”')).toBe('Modernización -> >= 5 años v "ok"');
  });
  it('el ZIP incluye solo los CV autorizados y avisa de los faltantes', async () => {
    const ts = all(); const withCv = ts.filter(cvAvailable); const without = ts.filter(t => !cvAvailable(t)); expect(withCv.length).toBeGreaterThan(5); expect(without.length).toBeGreaterThan(0);
    const pick = [...withCv.slice(0, 3), ...without.slice(0, 2)]; const { data, missingCv } = await buildPack(pick, 'SEL-ABCDE', plan(), 6, { summary: true, excel: true, cvs: true });
    const files = unzipSync(data); const names = Object.keys(files); expect(names).toContain('Kibernum-resumen-seleccion.pdf'); expect(names).toContain('Kibernum-resumen-seleccion.xlsx');
    expect(names.filter(n => n.startsWith('CV/'))).toHaveLength(3); withCv.slice(0, 3).forEach(t => expect(names).toContain(`CV/${t.code}-CV-Kibernum.pdf`)); expect(missingCv).toHaveLength(2); expect(names).toContain('LEEME.txt');
    expect(new TextDecoder().decode(files['LEEME.txt'])).toContain(without[0].code);
  });
  it('un perfil sin consentimiento de CV no genera CV; el visitante no ve el original', () => {
    const p = getState().professionals.find(x => x.status === 'Publicado' && !x.consent.cvOnRequest)!; expect(api.listTalent().find(t => t.id === p.id)!.cvOnRequest).toBe(false);
    const q = getState().professionals.find(x => x.status === 'Publicado' && x.consent.cvOnRequest)!; expect(api.listTalent().find(t => t.id === q.id)!.cvOnRequest).toBe(true);
  });
  it('texto para WhatsApp/correo: código, perfiles por código y sin datos personales; URLs bien formadas', () => {
    const ts = all().slice(0, 3); const txt = shareText(ts, 'SEL-ABCDE', 6); expect(txt).toContain('SEL-ABCDE'); ts.forEach(t => expect(txt).toContain(t.code)); expect(txt).not.toMatch(/@/);
    expect(whatsappUrl(txt)).toMatch(/^https:\/\/wa\.me\/\?text=/); expect(decodeURIComponent(whatsappUrl(txt).split('text=')[1])).toBe(txt); expect(mailUrl(txt)).toMatch(/^mailto:\?subject=/);
  });
});
