'use client';

import * as React from 'react';
import {
  AreaChart,
  Area,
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

interface CashFlowRow {
  period: string;
  inflows: number;
  outflows: number;
  net: number;
  cumulative: number;
}

export default function CashFlowReportPage() {
  const { user } = useUser();
  const orgId = user?.user_metadata?.organization_id;
  const [period, setPeriod] = React.useState('ytd');

  const { data, isLoading } = useQuery({
    queryKey: ['cash-flow-report', orgId, period],
    queryFn: async () => {
      const res = await fetch(`/api/reports/execute`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reportType: 'cash-flow', period }),
      });
      if (!res.ok) return null;
      return res.json();
    },
    enabled: !!orgId,
  });

  const rows: CashFlowRow[] = data?.data?.rows ?? [
    { period: 'Jan', inflows: 52000, outflows: 38000, net: 14000, cumulative: 14000 },
    { period: 'Feb', inflows: 48000, outflows: 35000, net: 13000, cumulative: 27000 },
    { period: 'Mar', inflows: 61000, outflows: 42000, net: 19000, cumulative: 46000 },
    { period: 'Apr', inflows: 55000, outflows: 39000, net: 16000, cumulative: 62000 },
    { period: 'May', inflows: 67000, outflows: 44000, net: 23000, cumulative: 85000 },
    { period: 'Jun', inflows: 72000, outflows: 47000, net: 25000, cumulative: 110000 },
  ];

  const totalInflows = rows.reduce((s, r) => s + r.inflows, 0);
  const totalOutflows = rows.reduce((s, r) => s + r.outflows, 0);
  const netCashFlow = totalInflows - totalOutflows;
  const lastRow = rows[rows.length - 1];
  const endingBalance = lastRow?.cumulative ?? 0;

  return (
    <PageShell title="Cash Flow Report" description="Track cash inflows and outflows">
      <FadeIn>
        <div className="flex items-center justify-between mb-6">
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

        <div className="grid gap-4 md:grid-cols-4 mb-6">
          {isLoading ? (
            Array.from({ length: 4 }).map((_, i) => (
              <Card key={i}><CardContent className="pt-6"><Skeleton className="h-8 w-24" /></CardContent></Card>
            ))
          ) : (
            <>
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">Total Inflows</CardTitle></CardHeader>
                <CardContent><p className="text-2xl font-bold text-green-600">{formatCurrency(totalInflows)}</p></CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">Total Outflows</CardTitle></CardHeader>
                <CardContent><p className="text-2xl font-bold text-red-600">{formatCurrency(totalOutflows)}</p></CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">Net Cash Flow</CardTitle></CardHeader>
                <CardContent>
                  <p className="text-2xl font-bold">{formatCurrency(netCashFlow)}</p>
                  <Badge variant={netCashFlow >= 0 ? 'default' : 'destructive'} className="mt-1">
                    {netCashFlow >= 0 ? 'Positive' : 'Negative'}
                  </Badge>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">Ending Balance</CardTitle></CardHeader>
                <CardContent><p className="text-2xl font-bold">{formatCurrency(endingBalance)}</p></CardContent>
              </Card>
            </>
          )}
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Cash Flow Over Time</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-[350px] w-full" />
            ) : (
              <ResponsiveContainer width="100%" height={350}>
                <AreaChart data={rows}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis dataKey="period" className="text-xs" />
                  <YAxis className="text-xs" tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`} />
                  <Tooltip
                    formatter={(value) => formatCurrency(Number(value))}
                    contentStyle={{ borderRadius: '8px', border: '1px solid hsl(var(--border))' }}
                  />
                  <Legend />
                  <Area type="monotone" dataKey="inflows" name="Inflows" stroke="hsl(var(--chart-1))" fill="hsl(var(--chart-1))" fillOpacity={0.3} />
                  <Area type="monotone" dataKey="outflows" name="Outflows" stroke="hsl(var(--chart-2))" fill="hsl(var(--chart-2))" fillOpacity={0.3} />
                  <Area type="monotone" dataKey="cumulative" name="Cumulative" stroke="hsl(var(--chart-3))" fill="hsl(var(--chart-3))" fillOpacity={0.1} strokeDasharray="5 5" />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </FadeIn>
    </PageShell>
  );
}
