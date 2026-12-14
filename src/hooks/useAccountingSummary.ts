import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useInvoices } from '@/hooks/useInvoices';
import { useQuotations } from '@/hooks/useQuotations';
import {
  ACCOUNTING_LINE_ITEMS_QUERY_KEY,
  buildAccountingSummary,
  type AccountingLineItem,
} from '@/utils/accountingSummary';

export function useAccountingSummary() {
  const { invoices, isLoading: invoicesLoading, isError: invoicesError, error: invoiceError } = useInvoices();
  const { quotations, isLoading: quotationsLoading, isError: quotationsError, error: quotationError } = useQuotations();

  const lineItemsQuery = useQuery({
    queryKey: ACCOUNTING_LINE_ITEMS_QUERY_KEY,
    queryFn: async () => {
      const [invoicesResult, quotationsResult] = await Promise.all([
        supabase.from('invoice_items').select('invoice_id, qty, unit_price'),
        (supabase as any).from('quotation_items').select('quotation_id, qty, unit_price'),
      ]);

      if (invoicesResult.error) throw invoicesResult.error;
      if (quotationsResult.error) throw quotationsResult.error;

      return {
        invoiceItems: (invoicesResult.data ?? []) as AccountingLineItem[],
        quotationItems: (quotationsResult.data ?? []) as AccountingLineItem[],
      };
    },
  });

  const summary = useMemo(() => buildAccountingSummary(
    invoices,
    lineItemsQuery.data?.invoiceItems ?? [],
    quotations,
    lineItemsQuery.data?.quotationItems ?? [],
  ), [invoices, quotations, lineItemsQuery.data]);

  return {
    ...summary,
    invoices,
    invoiceItems: lineItemsQuery.data?.invoiceItems ?? [],
    isLoading: invoicesLoading || quotationsLoading || lineItemsQuery.isLoading,
    isError: invoicesError || quotationsError || lineItemsQuery.isError,
    error: invoiceError ?? quotationError ?? lineItemsQuery.error,
    refetch: lineItemsQuery.refetch,
  };
}