import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { formatCurrency } from '@/lib/utils';

/**
 * GET /api/finance/dashboard
 * Server-side finance dashboard aggregation.
 * SSOT: All data fetching routes through API — no direct Supabase in hooks.
 */
export async function GET() {
  try {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const orgId = user.user_metadata?.organization_id;
    if (!orgId) {
      return NextResponse.json({ error: 'No organization found' }, { status: 400 });
    }

    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const sixMonthWindowStart = new Date(now.getFullYear(), now.getMonth() - 5, 1).toISOString();

    const [
      paidInvoicesRes,
      openInvoicesRes,
      recentExpensesRes,
      openExpensesRes,
      budgetsRes,
      companiesRes,
    ] = await Promise.all([
      supabase
        .from('invoices')
        .select('id, total_amount, due_date, paid_at, company_id')
        .eq('organization_id', orgId)
        .eq('status', 'paid')
        .gte('paid_at', sixMonthWindowStart),
      supabase
        .from('invoices')
        .select('id, total_amount, due_date, status')
        .eq('organization_id', orgId)
        .in('status', ['sent', 'overdue']),
      supabase
        .from('expenses')
        .select('id, amount, status, created_at')
        .eq('organization_id', orgId)
        .gte('created_at', sixMonthWindowStart),
      supabase
        .from('expenses')
        .select('id, amount, status')
        .eq('organization_id', orgId)
        .in('status', ['submitted', 'approved']),
      supabase
        .from('budgets')
        .select('id, total_amount, status')
        .eq('organization_id', orgId),
      supabase
        .from('companies')
        .select('id, name')
        .eq('organization_id', orgId),
    ]);

    if (paidInvoicesRes.error) throw paidInvoicesRes.error;
    if (openInvoicesRes.error) throw openInvoicesRes.error;
    if (recentExpensesRes.error) throw recentExpensesRes.error;
    if (openExpensesRes.error) throw openExpensesRes.error;
    if (budgetsRes.error) throw budgetsRes.error;
    if (companiesRes.error) throw companiesRes.error;

    const paidInvoices = paidInvoicesRes.data ?? [];
    const openInvoices = openInvoicesRes.data ?? [];
    const recentExpenses = recentExpensesRes.data ?? [];
    const openExpenses = openExpensesRes.data ?? [];
    const budgets = budgetsRes.data ?? [];
    const companies = companiesRes.data ?? [];

    const companyMap = new Map(companies.map((c) => [c.id, c.name]));

    const mtdRevenue = paidInvoices
      .filter((inv) => inv.paid_at && new Date(inv.paid_at) >= monthStart)
      .reduce((sum, inv) => sum + (inv.total_amount ?? 0), 0);

    const mtdExpenses = recentExpenses
      .filter((exp) => exp.created_at && new Date(exp.created_at) >= monthStart)
      .reduce((sum, exp) => sum + (exp.amount ?? 0), 0);

    const marginPercent = mtdRevenue > 0 ? ((mtdRevenue - mtdExpenses) / mtdRevenue) * 100 : 0;
    const outstandingAR = openInvoices.reduce((sum, inv) => sum + (inv.total_amount ?? 0), 0);
    const outstandingAP = openExpenses.reduce((sum, exp) => sum + (exp.amount ?? 0), 0);
    const cashForecast30d = mtdRevenue - mtdExpenses;

    const avgDaysToPay =
      paidInvoices.length > 0
        ? Math.round(
            paidInvoices.reduce((sum, inv) => {
              const dueDate = inv.due_date ? new Date(inv.due_date).getTime() : 0;
              const paidDate = inv.paid_at ? new Date(inv.paid_at).getTime() : 0;
              return sum + Math.max(0, (paidDate - dueDate) / (1000 * 60 * 60 * 24));
            }, 0) / paidInvoices.length
          )
        : 0;

    // Revenue vs Expenses (6 months)
    const revenueVsExpenses: { month: string; revenue: number; expenses: number }[] = [];
    for (let i = 5; i >= 0; i--) {
      const mStart = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const mEnd = new Date(now.getFullYear(), now.getMonth() - i + 1, 0);
      const label = mStart.toLocaleString('en-US', { month: 'short' });

      const rev = paidInvoices
        .filter((inv) => inv.paid_at && new Date(inv.paid_at) >= mStart && new Date(inv.paid_at) <= mEnd)
        .reduce((sum, inv) => sum + (inv.total_amount ?? 0), 0);

      const exp = recentExpenses
        .filter((e) => e.created_at && new Date(e.created_at) >= mStart && new Date(e.created_at) <= mEnd)
        .reduce((sum, e) => sum + (e.amount ?? 0), 0);

      revenueVsExpenses.push({ month: label, revenue: rev, expenses: exp });
    }

    // Profit by client
    const clientProfits = new Map<string, number>();
    for (const inv of paidInvoices) {
      const name = companyMap.get(inv.company_id ?? '') ?? 'Unknown';
      clientProfits.set(name, (clientProfits.get(name) ?? 0) + (inv.total_amount ?? 0));
    }
    const profitByClient = Array.from(clientProfits.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([client, profit]) => ({ client, profit }));

    // Budget health
    const onTrack = budgets.filter((b) => b.status === 'active' || b.status === 'approved').length;
    const atRisk = budgets.filter((b) => b.status === 'pending_approval' || b.status === 'draft').length;
    const overBudget = budgets.filter((b) => b.status === 'closed').length;

    // AR Aging
    const agingConfig = [
      { label: 'Current', color: 'bg-semantic-success' },
      { label: '1-15 days', color: 'bg-semantic-warning' },
      { label: '16-30 days', color: 'bg-semantic-warning/80' },
      { label: '31-60 days', color: 'bg-destructive/70' },
      { label: '60+ days', color: 'bg-destructive' },
    ];
    const agingAmounts = [0, 0, 0, 0, 0];
    const agingCounts = [0, 0, 0, 0, 0];

    for (const inv of openInvoices) {
      const daysOverdue = inv.due_date
        ? Math.max(0, Math.floor((now.getTime() - new Date(inv.due_date).getTime()) / (1000 * 60 * 60 * 24)))
        : 0;
      const idx = daysOverdue === 0 ? 0 : daysOverdue <= 15 ? 1 : daysOverdue <= 30 ? 2 : daysOverdue <= 60 ? 3 : 4;
      agingAmounts[idx] = (agingAmounts[idx] ?? 0) + (inv.total_amount ?? 0);
      agingCounts[idx] = (agingCounts[idx] ?? 0) + 1;
    }

    const arAging = agingConfig.map((bucket, index) => ({
      label: bucket.label,
      amount: formatCurrency(agingAmounts[index] ?? 0),
      count: agingCounts[index] ?? 0,
      color: bucket.color,
    }));

    return NextResponse.json({
      summary: { mtdRevenue, mtdExpenses, marginPercent, outstandingAR, outstandingAP, cashForecast30d, avgDaysToPay },
      revenueVsExpenses,
      profitByClient,
      budgetHealth: [
        { name: 'On Track', value: onTrack, color: 'hsl(var(--semantic-success))' },
        { name: 'At Risk', value: atRisk, color: 'hsl(var(--semantic-warning))' },
        { name: 'Over Budget', value: overBudget, color: 'hsl(var(--destructive))' },
      ],
      cashFlow: revenueVsExpenses.map((m, i) => ({ week: `W${i + 1}`, inflow: m.revenue, outflow: m.expenses })),
      arAging,
    });
  } catch (_err) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
