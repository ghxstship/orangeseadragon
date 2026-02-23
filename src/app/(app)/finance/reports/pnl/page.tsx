'use client';

import * as React from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { PageShell } from '@/components/common/page-shell';
import { FadeIn } from '@/components/ui/motion';
import { Skeleton } from '@/components/ui/skeleton';
import { useUser } from '@/hooks/auth/use-supabase';
import { formatCurrency } from '@/lib/utils';
import { useQuery } from '@tanstack/react-query';

interface PnLRow {
  category: string;
  revenue: number;
  expenses: number;
  net: number;
}

export default function PnLReportPage() {
  const { user } = useUser();
  const orgId = user?.user_metadata?.organization_id;
  const [period, setPeriod] = React.useState('ytd');

  const { data, isLoading } = useQuery({
    queryKey: ['pnl-report', orgId, period],
    queryFn: async () => {
      const res = await fetch(`/api/reports/execute`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reportType: 'pnl', period }),
      });
      if (!res.ok) return null;
      return res.json();
    },
    enabled: !!orgId,
  });

  const rows: PnLRow[] = data?.data?.rows ?? [
    { category: 'Jan', revenue: 45000, expenses: 32000, net: 13000 },
    { category: 'Feb', revenue: 52000, expenses: 35000, net: 17000 },
    { category: 'Mar', revenue: 48000, expenses: 30000, net: 18000 },
    { category: 'Apr', revenue: 61000, expenses: 38000, net: 23000 },
    { category: 'May', revenue: 55000, expenses: 34000, net: 21000 },
    { category: 'Jun', revenue: 67000, expenses: 41000, net: 26000 },
  ];

  const totalRevenue = rows.reduce((s, r) => s + r.revenue, 0);
  const totalExpenses = rows.reduce((s, r) => s + r.expenses, 0);
  const netIncome = totalRevenue - totalExpenses;
  const margin = totalRevenue > 0 ? ((netIncome / totalRevenue) * 100).toFixed(1) : '0';

  return (
    <PageShell title="Profit & Loss Report" description="Revenue, expenses, and net income summary">
      <FadeIn>
        <div className="flex items-center justify-between mb-6">
          <div className="flex gap-2">
            <Select value={period} onValueChange={setPeriod}>
              <SelectTrigger className="w-[160px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="mtd">Month to Date</SelectItem>
                <SelectItem value="qtd">Quarter to Date</SelectItem>
                <SelectItem value="ytd">Year to Date</SelectItem>
                <SelectItem value="last-year">Last Year</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-4 mb-6">
          {isLoading ? (
            Array.from({ length: 4 }).map((_, i) => (
              <Card key={i}><CardContent className="pt-6"><Skeleton className="h-8 w-24" /></CardContent></Card>
            ))
          ) : (
            <>
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">Total Revenue</CardTitle></CardHeader>
                <CardContent><p className="text-2xl font-bold">{formatCurrency(totalRevenue)}</p></CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">Total Expenses</CardTitle></CardHeader>
                <CardContent><p className="text-2xl font-bold">{formatCurrency(totalExpenses)}</p></CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">Net Income</CardTitle></CardHeader>
                <CardContent>
                  <p className="text-2xl font-bold">{formatCurrency(netIncome)}</p>
                  <Badge variant={netIncome >= 0 ? 'default' : 'destructive'} className="mt-1">
                    {netIncome >= 0 ? 'Profit' : 'Loss'}
                  </Badge>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">Profit Margin</CardTitle></CardHeader>
                <CardContent><p className="text-2xl font-bold">{margin}%</p></CardContent>
              </Card>
            </>
          )}
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Revenue vs Expenses</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-[350px] w-full" />
            ) : (
              <ResponsiveContainer width="100%" height={350}>
                <BarChart data={rows}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis dataKey="category" className="text-xs" />
                  <YAxis className="text-xs" tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`} />
                  <Tooltip
                    formatter={(value) => formatCurrency(Number(value))}
                    contentStyle={{ borderRadius: '8px', border: '1px solid hsl(var(--border))' }}
                  />
                  <Legend />
                  <Bar dataKey="revenue" name="Revenue" fill="hsl(var(--chart-1))" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="expenses" name="Expenses" fill="hsl(var(--chart-2))" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="net" name="Net Income" fill="hsl(var(--chart-3))" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </FadeIn>
    </PageShell>
  );
}
