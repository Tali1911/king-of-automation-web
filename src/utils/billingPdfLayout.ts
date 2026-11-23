import type jsPDF from 'jspdf';

interface BillingItem {
  description: string;
  details: string;
  qty: number;
  unit_price: number;
}

const NAVY: [number, number, number] = [10, 36, 99];
const DARK: [number, number, number] = [30, 30, 30];
const GRAY: [number, number, number] = [100, 100, 100];
const LIGHT_GRAY: [number, number, number] = [200, 200, 200];
const WHITE: [number, number, number] = [255, 255, 255];
const TABLE_BG: [number, number, number] = [245, 247, 250];

export function renderBillingItemsAndTotals(
  doc: jsPDF,
  items: BillingItem[],
  currency: string,
  startY: number,
  totalLabel: string,
): number {
  const margin = 18;
  const right = doc.internal.pageSize.getWidth() - margin;
  const width = right - margin;
  const bottom = doc.internal.pageSize.getHeight() - 27;
  const descriptionWidth = width * 0.6 - 7;
  const money = (amount: number) => `${currency} ${amount.toLocaleString('en-KE', {
    minimumFractionDigits: 2, maximumFractionDigits: 2,
  })}`;
  let y = startY;
  const nextPage = () => {
    doc.addPage();
    y = margin;
  };
  const header = () => {
    doc.setFillColor(...NAVY);
    doc.rect(margin, y, width, 7, 'F');
    doc.setFontSize(7);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...WHITE);
    doc.text('DESCRIPTION', margin + 3, y + 5);
    doc.text('QTY', margin + width * 0.6, y + 5);
    doc.text('UNIT PRICE', margin + width * 0.72, y + 5);
    doc.text('AMOUNT', right - 3, y + 5, { align: 'right' });
    y += 7;
  };
  header();

  items.forEach((item, index) => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    const description = doc.splitTextToSize(item.description || '', descriptionWidth) as string[];
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6);
    const details = item.details ? doc.splitTextToSize(item.details, descriptionWidth) as string[] : [];
    const lines = [
      ...description.map(text => ({ text, bold: true, size: 7 })),
      ...details.map(text => ({ text, bold: false, size: 6 })),
    ];
    // Split exceptionally long descriptions as well as breaking between regular rows.
    let offset = 0;
    do {
      const remaining = Math.max(1, lines.length - offset);
      const rowHeight = Math.max(10, remaining * 3.5 + 4);
      if (y + Math.min(rowHeight, bottom - margin - 7) > bottom) {
        nextPage();
        header();
      }
      const count = Math.min(remaining, Math.max(1, Math.floor((bottom - y - 4) / 3.5)));
      const height = Math.max(10, count * 3.5 + 4);
      if (index % 2 === 0) {
        doc.setFillColor(...TABLE_BG);
        doc.rect(margin, y, width, height, 'F');
      }
      lines.slice(offset, offset + count).forEach((line, lineIndex) => {
        doc.setFont('helvetica', line.bold ? 'bold' : 'normal');
        doc.setFontSize(line.size);
        doc.setTextColor(...(line.bold ? DARK : GRAY));
        doc.text(line.text, margin + 3, y + 4 + lineIndex * 3.5);
      });
      if (offset === 0) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7);
        doc.setTextColor(...DARK);
        doc.text(String(item.qty), margin + width * 0.6, y + 4);
        doc.text(money(item.unit_price), margin + width * 0.72, y + 4);
        doc.text(money(item.qty * item.unit_price), right - 3, y + 4, { align: 'right' });
      }
      y += height;
      offset += count;
    } while (offset < lines.length);
  });

  // Reserve the complete subtotal/total block before drawing any part of it.
  if (y + 30 > bottom) nextPage();
  y += 4;
  const total = items.reduce((sum, item) => sum + item.qty * item.unit_price, 0);
  doc.setDrawColor(...LIGHT_GRAY);
  doc.line(margin + width * 0.6, y, right, y);
  y += 5;
  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...GRAY);
  doc.text('Subtotal', margin + width * 0.6, y);
  doc.setTextColor(...DARK);
  doc.text(money(total), right, y, { align: 'right' });
  y += 8;
  doc.setFillColor(...NAVY);
  doc.rect(margin, y - 4, width, 9, 'F');
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...WHITE);
  doc.text(totalLabel, margin + 3, y + 2);
  doc.text(money(total), right - 3, y + 2, { align: 'right' });
  return y + 16;
}