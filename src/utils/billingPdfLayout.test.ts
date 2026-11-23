/// <reference types="node" />
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { generateInvoicePdf } from './invoicePdf';
import { generateQuotationPdf } from './quotationPdf';

// Quantities and prices from the supplied invoice, including its clipped final rows.
const prices = [0, 0, 1500, 0, 0, 0, 3000, 0, 0, 0, 0, 1000, 0, 3000, 1500, 1500, 0, 0, 13000, 15000, 5000, 5000];
const items = prices.map((unit_price, sort_order) => ({
  description: `Service ${sort_order + 1}`,
  details: 'A service with supporting details for this project.',
  qty: 1, unit_price, amount: unit_price, sort_order,
}));
const common = {
  date_issued: '2026-11-23', currency: 'KES',
  client_name: 'Test client', client_address: '', client_email: '',
  project_name: 'Test project', notes: '', items,
};

function expectVisibleTotals(pdf: ReturnType<typeof generateInvoicePdf>, amount: string) {
  // Inspect the actual PDF text drawing commands, not a mocked renderer.
  const positions: number[] = [];
  const escaped = amount.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = new RegExp(`[-\\d.]+ ([-\\d.]+) Td\\s*\\(${escaped}\\) Tj`, 'g');
  for (const match of pdf.output().matchAll(pattern)) positions.push(Number(match[1]));
  // Both subtotal and total must be present inside the printable page area.
  assert.equal(positions.length, 2);
  const pointsPerMm = 72 / 25.4;
  for (const position of positions) {
    assert.ok(position >= 27 * pointsPerMm);
    assert.ok(position <= (297 - 18) * pointsPerMm);
  }
}

describe('billing PDF pagination', () => {
  test('the supplied 22-item invoice shows its KES 49,500.00 total within the page', () => {
    const pdf = generateInvoicePdf({ ...common, invoice_number: 'INV-2026-007', payment_due: '2026-11-30', status: 'unpaid' });
    assert.ok(pdf.getNumberOfPages() > 1);
    expectVisibleTotals(pdf, 'KES 49,500.00');
  });

  test('quotation exports retain the same visible KES 49,500.00 total', () => {
    const pdf = generateQuotationPdf({ ...common, quote_number: 'QUO-2026-007', valid_until: '2026-12-23', status: 'draft' });
    assert.ok(pdf.getNumberOfPages() > 1);
    expectVisibleTotals(pdf, 'KES 49,500.00');
  });

  test('large invoices calculate quantity times price across every page', () => {
    const pdf = generateInvoicePdf({
      ...common, invoice_number: 'INV-TEST', payment_due: '2026-11-30', status: 'unpaid',
      items: Array.from({ length: 100 }, (_, sort_order) => ({
        description: `Service ${sort_order}`, details: '', qty: 2, unit_price: 125,
        amount: 250, sort_order,
      })),
    });
    assert.ok(pdf.getNumberOfPages() > 3);
    expectVisibleTotals(pdf, 'KES 25,000.00');
  });
});