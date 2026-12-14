export const ACCOUNTING_LINE_ITEMS_QUERY_KEY = ['accounting', 'line-items'] as const;

export interface AccountingDocument {
  id?: string;
  invoice_number?: string;
  quote_number?: string;
  date_issued?: string;
  payment_due?: string;
  valid_until?: string;
  status: string;
  client_name?: string;
  currency?: string;
}

export interface AccountingLineItem {
  invoice_id?: string;
  quotation_id?: string;
  qty: number;
  unit_price: number;
}

export interface CurrencyAccountingSummary {
  currency: string;
  collected: number;
  outstanding: number;
  overdue: number;
  billed: number;
  sentQuotes: number;
  draftQuotes: number;
  acceptedQuotes: number;
  lostQuotes: number;
}

export interface AccountingActivity {
  id: string;
  number: string;
  kind: 'Invoice' | 'Quotation';
  date: string;
  client: string;
  status: string;
  currency: string;
  amount: number;
}

export interface AccountingSummary {
  byCurrency: CurrencyAccountingSummary[];
  activity: AccountingActivity[];
  invoiceCount: number;
  quotationCount: number;
}

function itemTotalsByDocument(items: AccountingLineItem[], parentKey: 'invoice_id' | 'quotation_id') {
  const totals = new Map<string, number>();

  for (const item of items) {
    const parentId = item[parentKey];
    if (!parentId) continue;

    const quantity = Number(item.qty);
    const unitPrice = Number(item.unit_price);
    const lineTotal = quantity * unitPrice;
    if (!Number.isFinite(lineTotal)) continue;

    totals.set(parentId, (totals.get(parentId) ?? 0) + lineTotal);
  }

  return totals;
}

function currencyOf(document: AccountingDocument) {
  return document.currency?.trim() || 'Unknown currency';
}

export function buildAccountingSummary(
  invoices: AccountingDocument[],
  invoiceItems: AccountingLineItem[],
  quotations: AccountingDocument[],
  quotationItems: AccountingLineItem[],
): AccountingSummary {
  const invoiceTotals = itemTotalsByDocument(invoiceItems, 'invoice_id');
  const quotationTotals = itemTotalsByDocument(quotationItems, 'quotation_id');
  const currencies = new Set<string>();
  const byCurrency = new Map<string, CurrencyAccountingSummary>();
  const activity: AccountingActivity[] = [];

  const ensureCurrency = (currency: string) => {
    if (!byCurrency.has(currency)) {
      byCurrency.set(currency, {
        currency,
        collected: 0,
        outstanding: 0,
        overdue: 0,
        billed: 0,
        sentQuotes: 0,
        draftQuotes: 0,
        acceptedQuotes: 0,
        lostQuotes: 0,
      });
    }
    return byCurrency.get(currency)!;
  };

  for (const invoice of invoices) {
    const currency = currencyOf(invoice);
    const amount = invoice.id ? invoiceTotals.get(invoice.id) ?? 0 : 0;
    const summary = ensureCurrency(currency);
    currencies.add(currency);

    if (invoice.status !== 'cancelled') {
      summary.billed += amount;
      if (invoice.status === 'paid') summary.collected += amount;
      if (invoice.status === 'unpaid' || invoice.status === 'overdue') summary.outstanding += amount;
      if (invoice.status === 'overdue') summary.overdue += amount;
    }

    activity.push({
      id: `invoice-${invoice.id ?? invoice.invoice_number ?? activity.length}`,
      number: invoice.invoice_number || 'Invoice',
      kind: 'Invoice',
      date: invoice.date_issued || '',
      client: invoice.client_name || 'Unnamed client',
      status: invoice.status,
      currency,
      amount,
    });
  }

  for (const quotation of quotations) {
    const currency = currencyOf(quotation);
    const amount = quotation.id ? quotationTotals.get(quotation.id) ?? 0 : 0;
    const summary = ensureCurrency(currency);
    currencies.add(currency);

    if (quotation.status === 'sent') summary.sentQuotes += amount;
    if (quotation.status === 'draft') summary.draftQuotes += amount;
    if (quotation.status === 'accepted') summary.acceptedQuotes += amount;
    if (quotation.status === 'declined' || quotation.status === 'expired') summary.lostQuotes += amount;

    activity.push({
      id: `quotation-${quotation.id ?? quotation.quote_number ?? activity.length}`,
      number: quotation.quote_number || 'Quotation',
      kind: 'Quotation',
      date: quotation.date_issued || '',
      client: quotation.client_name || 'Unnamed client',
      status: quotation.status,
      currency,
      amount,
    });
  }

  return {
    byCurrency: [...currencies].sort().map(currency => ensureCurrency(currency)),
    activity: activity
      .sort((a, b) => Date.parse(b.date) - Date.parse(a.date))
      .slice(0, 10),
    invoiceCount: invoices.length,
    quotationCount: quotations.length,
  };
}

export interface MonthlyInvoiceTotal {
  month: string; // YYYY-MM
  label: string; // e.g. "Jan 2026"
  paid: number;
  outstanding: number;
}

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/**
 * Paid and outstanding (unpaid + overdue) invoice totals per issue month for one currency,
 * covering the 12 months ending with the month of `now`. Cancelled invoices are excluded.
 */
export function buildMonthlyInvoiceTotals(
  invoices: AccountingDocument[],
  invoiceItems: AccountingLineItem[],
  currency: string,
  now: Date = new Date(),
): MonthlyInvoiceTotal[] {
  const totals = itemTotalsByDocument(invoiceItems, 'invoice_id');
  const months: MonthlyInvoiceTotal[] = [];
  for (let i = 11; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const m = d.getMonth();
    months.push({
      month: `${d.getFullYear()}-${String(m + 1).padStart(2, '0')}`,
      label: `${MONTH_NAMES[m]} ${d.getFullYear()}`,
      paid: 0,
      outstanding: 0,
    });
  }
  const byMonth = new Map(months.map(m => [m.month, m]));

  for (const invoice of invoices) {
    if (currencyOf(invoice) !== currency || !invoice.id) continue;
    const bucket = byMonth.get((invoice.date_issued || '').slice(0, 7));
    if (!bucket) continue;
    const amount = totals.get(invoice.id) ?? 0;
    if (invoice.status === 'paid') bucket.paid += amount;
    else if (invoice.status === 'unpaid' || invoice.status === 'overdue') bucket.outstanding += amount;
  }

  return months;
}
