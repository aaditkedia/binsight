import { jsPDF } from 'jspdf';
import QRCode from 'qrcode';
import { ITEMS, ITEM, PACK, route, type Stream } from './shared/catalog';

const hex = (h: string) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)] as [number, number, number];
/** Letter-size bin sign targeting this bin's own top contaminants, with the bin's QR code. */
export async function makeSign(o: { pack: string; stream: Stream; label: string; site: string; url: string; targets: string[] }) {
  const P = PACK[o.pack]; const bin = P.bins.find(b => b.id === o.stream)!; const doc = new jsPDF({ unit: 'pt', format: 'letter' }); const W = 612;
  doc.setFillColor(...hex(bin.color)); doc.rect(0, 0, W, 170, 'F');
  doc.setTextColor(255, 255, 255); doc.setFont('helvetica', 'bold'); doc.setFontSize(54); doc.text(bin.name.toUpperCase(), W / 2, 92, { align: 'center', maxWidth: W - 60 });
  doc.setFont('helvetica', 'normal'); doc.setFontSize(15); doc.text(`${o.label} · ${o.site}`, W / 2, 132, { align: 'center' });
  doc.setTextColor(20, 20, 20); doc.setFont('helvetica', 'bold'); doc.setFontSize(22); doc.text('The top mistakes at THIS bin', 48, 220);
  let y = 256;
  for (const k of o.targets.slice(0, 3)) {
    const it = ITEM[k]; const r = route(o.pack, k);
    doc.setFillColor(196, 69, 58); doc.circle(62, y - 6, 12, 'F'); doc.setTextColor(255, 255, 255); doc.setFontSize(16); doc.text('X', 62, y - 0.5, { align: 'center' });
    doc.setTextColor(20, 20, 20); doc.setFont('helvetica', 'bold'); doc.setFontSize(19); doc.text(`${it.name}`, 86, y);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(13); doc.setTextColor(90, 90, 90); doc.text(`Goes in: ${r.bin.name}. ${it.tip}`, 86, y + 19, { maxWidth: W - 140 }); y += 64;
  }
  doc.setTextColor(20, 20, 20); doc.setFont('helvetica', 'bold'); doc.setFontSize(18); doc.text('Yes, please', 48, y + 6);
  const yes = ITEMS.filter(i => route(o.pack, i.key).stream === o.stream).slice(0, 8).map(i => i.name);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(13); doc.setTextColor(60, 60, 60); doc.text(yes.join('  ·  '), 48, y + 28, { maxWidth: W - 96 });
  const qr = await QRCode.toDataURL(o.url, { margin: 1, width: 600, color: { dark: '#111111', light: '#ffffff' } });
  doc.addImage(qr, 'PNG', W / 2 - 90, 560, 180, 180);
  doc.setTextColor(20, 20, 20); doc.setFont('helvetica', 'bold'); doc.setFontSize(17); doc.text('Not sure? Scan before you toss.', W / 2, 545, { align: 'center' });
  doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(120, 120, 120); doc.text(`Based on BinSight audits of this bin · ${P.name} · ${o.url}`, W / 2, 765, { align: 'center' });
  return doc;
}
export const qrData = (url: string) => QRCode.toDataURL(url, { margin: 1, width: 360 });
