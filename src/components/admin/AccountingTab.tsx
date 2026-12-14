import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { CheckCircle2, Clock3, DollarSign, FileText, TrendingDown, TrendingUp } from 'lucide-react';
import { useAccountingSummary } from '@/hooks/useAccountingSummary';
import { MonthlyInvoiceChart } from '@/components/admin/MonthlyInvoiceChart';
import type { CurrencyAccountingSummary } from '@/utils/accountingSummary';

interface AccountingTabProps {
  onViewInvoices: () => void;
  onViewQuotations: () => void;
}

function formatAmount(currency: string, amount: number) {
  return `${currency} ${amount.toLocaleString('en-KE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function dateLabel(date: string) {
  if (!date) return '—';
  const parsed = new Date(date);
  return Number.isNaN(parsed.getTime()) ? '—' : parsed.toLocaleDateString();
}

function MetricCard({ title, amount, description, icon: Icon }: {
  title: string;
  amount: string;
  description: string;
  icon: typeof DollarSign;
}) {
  return (
    <Card>
      <CardContent className="flex items-start justify-between gap-3 p-4 sm:p-5">
        <div className="min-w-0">
          <p className="text-sm text-muted-foreground">{title}</p>
          <p className="mt-1 break-words text-xl font-bold text-foreground">{amount}</p>
          <p className="mt-1 text-xs text-muted-foreground">{description}</p>
        </div>
        <span className="rounded-lg bg-primary/10 p-2 text-primary" aria-hidden="true">
          <Icon className="h-4 w-4" />
        </span>
      </CardContent>
    </Card>
  );
}

function CurrencySection({ summary }: { summary: CurrencyAccountingSummary }) {
  return (
    <section aria-labelledby={`accounting-${summary.currency.replace(/\s+/g, '-').toLowerCase()}`} className="space-y-4">
      <h3 id={`accounting-${summary.currency.replace(/\s+/g, '-').toLowerCase()}`} className="text-lg font-semibold text-foreground">
        {summary.currency} overview
      </h3>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard title="Collected" amount={formatAmount(summary.currency, summary.collected)} description="Paid invoices" icon={DollarSign} />
        <MetricCard title="Awaiting payment" amount={formatAmount(summary.currency, summary.outstanding)} description="Unpaid and overdue invoices" icon={Clock3} />
        <MetricCard title="Past due" amount={formatAmount(summary.currency, summary.overdue)} description="Overdue invoices only" icon={TrendingDown} />
        <MetricCard title="Total billed" amount={formatAmount(summary.currency, summary.billed)} description="Invoices, excluding cancelled" icon={FileText} />
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Quotation estimates</CardTitle>
          <CardDescription>Potential and won work, shown separately from invoice revenue.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div>
            <p className="text-sm text-muted-foreground">Sent pipeline</p>
            <p className="mt-1 font-semibold text-foreground">{formatAmount(summary.currency, summary.sentQuotes)}</p>
            <p className="text-xs text-muted-foreground">Awaiting a client decision</p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Draft estimates</p>
            <p className="mt-1 font-semibold text-foreground">{formatAmount(summary.currency, summary.draftQuotes)}</p>
            <p className="text-xs text-muted-foreground">Not yet sent</p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Accepted estimates</p>
            <p className="mt-1 font-semibold text-foreground">{formatAmount(summary.currency, summary.acceptedQuotes)}</p>
            <p className="text-xs text-muted-foreground">May already be represented by an invoice</p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Declined or expired</p>
            <p className="mt-1 font-semibold text-foreground">{formatAmount(summary.currency, summary.lostQuotes)}</p>
            <p className="text-xs text-muted-foreground">Estimates not won</p>
          </div>
        </CardContent>
      </Card>
    </section>
  );
}

export function AccountingTab({ onViewInvoices, onViewQuotations }: AccountingTabProps) {
  const { byCurrency, activity, invoices, invoiceItems, invoiceCount, quotationCount, isLoading, isError, error, refetch } = useAccountingSummary();

  if (isLoading) {
    return <p role="status" className="py-8 text-center text-muted-foreground">Loading your accounting overview…</p>;
  }

  if (isError) {
    return (
      <Card>
        <CardContent className="space-y-3 py-8 text-center">
          <p className="font-medium text-foreground">Your accounting overview could not be loaded.</p>
          <p className="text-sm text-muted-foreground">{error instanceof Error ? error.message : 'Please try again.'}</p>
          <Button variant="outline" onClick={() => void refetch()}>Try again</Button>
        </CardContent>
      </Card>
    );
  }

  const hasRecords = invoiceCount + quotationCount > 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-foreground">Accounting overview</h2>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
            Track invoice payments and estimated work from your quotations. Figures stay separate by currency.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={onViewQuotations}>View quotations</Button>
          <Button onClick={onViewInvoices}>View invoices</Button>
        </div>
      </div>

      {!hasRecords ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
            <TrendingUp className="h-10 w-10 text-muted-foreground/60" aria-hidden="true" />
            <div>
              <p className="font-semibold text-foreground">No financial records yet</p>
              <p className="mt-1 text-sm text-muted-foreground">Create a quotation or invoice to start seeing estimates and payment totals here.</p>
            </div>
            <div className="flex flex-wrap justify-center gap-2">
              <Button variant="outline" onClick={onViewQuotations}>Create a quotation</Button>
              <Button onClick={onViewInvoices}>Create an invoice</Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="rounded-lg border border-border bg-muted/40 px-4 py-3 text-sm text-muted-foreground">
            Totals are calculated from each document’s line items. Accepted quotation values are shown separately and are not added to invoice totals.
          </div>

          <div className="space-y-8">
            {byCurrency.map(summary => <CurrencySection key={summary.currency} summary={summary} />)}
          </div>

          <MonthlyInvoiceChart currencies={byCurrency.map(s => s.currency)} invoices={invoices} invoiceItems={invoiceItems} />

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <CheckCircle2 className="h-4 w-4 text-primary" aria-hidden="true" /> Recent financial activity
              </CardTitle>
              <CardDescription>Latest invoices and quotations, with each amount shown in its own currency.</CardDescription>
            </CardHeader>
            <CardContent>
              {activity.length === 0 ? (
                <p className="text-sm text-muted-foreground">No recent activity.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[640px] text-left text-sm">
                    <thead>
                      <tr className="border-b text-muted-foreground">
                        <th className="px-3 py-2 font-medium">Date</th>
                        <th className="px-3 py-2 font-medium">Document</th>
                        <th className="px-3 py-2 font-medium">Client</th>
                        <th className="px-3 py-2 font-medium">Status</th>
                        <th className="px-3 py-2 text-right font-medium">Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {activity.map(entry => (
                        <tr key={entry.id} className="border-b last:border-0">
                          <td className="whitespace-nowrap px-3 py-3 text-muted-foreground">{dateLabel(entry.date)}</td>
                          <td className="px-3 py-3">
                            <span className="font-medium text-foreground">{entry.number}</span>
                            <span className="ml-2 text-xs text-muted-foreground">{entry.kind}</span>
                          </td>
                          <td className="max-w-[200px] truncate px-3 py-3 text-foreground">{entry.client}</td>
                          <td className="px-3 py-3"><Badge variant="outline">{entry.status}</Badge></td>
                          <td className="whitespace-nowrap px-3 py-3 text-right font-medium text-foreground">{formatAmount(entry.currency, entry.amount)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}