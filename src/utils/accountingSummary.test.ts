import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { buildAccountingSummary } from './accountingSummary';

describe('accounting summaries', () => {
  test('separates paid, outstanding, overdue, and cancelled invoice amounts', () => {
    const summary = buildAccountingSummary(
      [
        { id: 'paid', status: 'paid', currency: 'KES' },
        { id: 'unpaid', status: 'unpaid', currency: 'KES' },
        { id: 'late', status: 'overdue', currency: 'KES' },
        { id: 'cancelled', status: 'cancelled', currency: 'KES' },
      ],
      [
        { invoice_id: 'paid', qty: 2, unit_price: 50 },
        { invoice_id: 'unpaid', qty: 1, unit_price: 40 },
        { invoice_id: 'late', qty: 1, unit_price: 60 },
        { invoice_id: 'cancelled', qty: 1, unit_price: 900 },
      ],
      [],
      [],
    );

    assert.deepEqual(summary.byCurrency[0], {
      currency: 'KES',
      collected: 100,
      outstanding: 100,
      overdue: 60,
      billed: 200,
      sentQuotes: 0,
      draftQuotes: 0,
      acceptedQuotes: 0,
      lostQuotes: 0,
    });
  });

  test('shows quotation estimates separately and does not add accepted quotes to invoice totals', () => {
    const summary = buildAccountingSummary(
      [{ id: 'invoice', status: 'unpaid', currency: 'USD' }],
      [{ invoice_id: 'invoice', qty: 1, unit_price: 125 }],
      [
        { id: 'sent', status: 'sent', currency: 'USD' },
        { id: 'draft', status: 'draft', currency: 'USD' },
        { id: 'won', status: 'accepted', currency: 'USD' },
        { id: 'lost', status: 'expired', currency: 'USD' },
      ],
      [
        { quotation_id: 'sent', qty: 2, unit_price: 100 },
        { quotation_id: 'draft', qty: 1, unit_price: 80 },
        { quotation_id: 'won', qty: 1, unit_price: 300 },
        { quotation_id: 'lost', qty: 1, unit_price: 50 },
      ],
    );

    assert.deepEqual(summary.byCurrency[0], {
      currency: 'USD',
      collected: 0,
      outstanding: 125,
      overdue: 0,
      billed: 125,
      sentQuotes: 200,
      draftQuotes: 80,
      acceptedQuotes: 300,
      lostQuotes: 50,
    });
  });

  test('keeps totals in separate currencies', () => {
    const summary = buildAccountingSummary(
      [
        { id: 'kes', status: 'paid', currency: 'KES' },
        { id: 'usd', status: 'paid', currency: 'USD' },
      ],
      [
        { invoice_id: 'kes', qty: 1, unit_price: 1200 },
        { invoice_id: 'usd', qty: 1, unit_price: 40 },
      ],
      [],
      [],
    );

    assert.deepEqual(summary.byCurrency.map(({ currency, collected }) => ({ currency, collected })), [
      { currency: 'KES', collected: 1200 },
      { currency: 'USD', collected: 40 },
    ]);
  });
});