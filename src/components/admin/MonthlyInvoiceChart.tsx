import { useMemo, useState } from 'react';
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import { BarChart3 } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@/components/ui/chart';
import { buildMonthlyInvoiceTotals, type AccountingDocument, type AccountingLineItem } from '@/utils/accountingSummary';

const chartConfig = {
  paid: { label: 'Paid', color: 'hsl(var(--accounting-paid))' },
  outstanding: { label: 'Outstanding', color: 'hsl(var(--accounting-outstanding))' },
} satisfies ChartConfig;

interface Props {
  currencies: string[];
  invoices: AccountingDocument[];
  invoiceItems: AccountingLineItem[];
}

const compact = (n: number) => n.toLocaleString('en-KE', { notation: 'compact', maximumFractionDigits: 1 });

export function MonthlyInvoiceChart({ currencies, invoices, invoiceItems }: Props) {
  const [picked, setPicked] = useState<string | null>(null);
  const currency = picked && currencies.includes(picked) ? picked : currencies[0];
  const data = useMemo(
    () => (currency ? buildMonthlyInvoiceTotals(invoices, invoiceItems, currency) : []),
    [currency, invoices, invoiceItems],
  );
  if (!currency) return null;
  const hasData = data.some(m => m.paid || m.outstanding);

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 space-y-0 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1.5">
          <CardTitle className="flex items-center gap-2 text-base">
            <BarChart3 className="h-4 w-4 text-primary" aria-hidden="true" /> Paid vs outstanding by month
          </CardTitle>
          <CardDescription>Invoice totals by issue month for the last 12 months. Cancelled invoices are left out.</CardDescription>
        </div>
        <div className="flex items-center gap-2">
          <Label htmlFor="accounting-chart-currency" className="text-sm text-muted-foreground">Currency</Label>
          <Select value={currency} onValueChange={setPicked}>
            <SelectTrigger id="accounting-chart-currency" className="w-[170px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              {currencies.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </CardHeader>
      <CardContent>
        {hasData ? (
          <ChartContainer config={chartConfig} className="h-[300px] w-full" aria-label={`Paid and outstanding ${currency} invoice totals per month`}>
            <BarChart data={data} margin={{ left: 4, right: 4 }}>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} tickFormatter={(v: string) => v.slice(0, 3)} />
              <YAxis tickLine={false} axisLine={false} width={56} tickFormatter={compact} />
              <ChartTooltip
                content={
                  <ChartTooltipContent
                    labelFormatter={(_, payload) => payload?.[0]?.payload?.label}
                    formatter={(value, name) => (
                      <div className="flex w-full items-center justify-between gap-4">
                        <span className="text-muted-foreground">{chartConfig[name as keyof typeof chartConfig]?.label}</span>
                        <span className="font-mono font-medium text-foreground">
                          {currency} {Number(value).toLocaleString('en-KE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </span>
                      </div>
                    )}
                  />
                }
              />
              <ChartLegend content={<ChartLegendContent />} />
              <Bar dataKey="paid" fill="var(--color-paid)" radius={[4, 4, 0, 0]} />
              <Bar dataKey="outstanding" fill="var(--color-outstanding)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ChartContainer>
        ) : (
          <p className="py-10 text-center text-sm text-muted-foreground">No paid or outstanding {currency} invoices in the last 12 months.</p>
        )}
      </CardContent>
    </Card>
  );
}
