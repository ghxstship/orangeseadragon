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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PageShell } from '@/components/common/page-shell';
import { FadeIn } from '@/components/ui/motion';
import { Skeleton } from '@/components/ui/skeleton';
import { useUser } from '@/hooks/auth/use-supabase';
import { formatCurrency } from '@/lib/utils';
import { useQuery } from '@tanstack/react-query';

interface AgingBucket {
  bucket: string;
  receivable: number;
  payable: number;
}

export default function ArApReportPage() {
  const { user } = useUser();
  const orgId = user?.user_metadata?.organization_id;

  const { data, isLoading } = useQuery({
    queryKey: ['ar-ap-report', orgId],
    queryFn: async () => {
      const res = await fetch(`/api/reports/execute`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reportType: 'ar-ap' }),
      });
      if (!res.ok) return null;
      return res.json();
    },
    enabled: !!orgId,
  });

  const buckets: AgingBucket[] = data?.data?.buckets ?? [
    { bucket: 'Current', receivable: 45000, payable: 22000 },
    { bucket: '1-30 days', receivable: 28000, payable: 15000 },
    { bucket: '31-60 days', receivable: 12000, payable: 8000 },
    { bucket: '61-90 days', receivable: 6500, payable: 3200 },
    { bucket: '90+ days', receivable: 3800, payable: 1500 },
  ];

  const totalAR = buckets.reduce((s, b) => s + b.receivable, 0);
  const totalAP = buckets.reduce((s, b) => s + b.payable, 0);
  const overdueAR = buckets.filter(b => b.bucket !== 'Current').reduce((s, b) => s + b.receivable, 0);
  const overdueAP = buckets.filter(b => b.bucket !== 'Current').reduce((s, b) => s + b.payable, 0);

  return (
    <PageShell title="AR/AP Aging Report" description="Accounts receivable and payable aging analysis">
      <FadeIn>
        <div className="grid gap-4 md:grid-cols-4 mb-6">
          {isLoading ? (
            Array.from({ length: 4 }).map((_, i) => (
              <Card key={i}><CardContent className="pt-6"><Skeleton className="h-8 w-24" /></CardContent></Card>
            ))
          ) : (
            <>
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">Total Receivable</CardTitle></CardHeader>
                <CardContent>
                  <p className="text-2xl font-bold text-green-600">{formatCurrency(totalAR)}</p>
                  <p className="text-xs text-muted-foreground mt-1">{formatCurrency(overdueAR)} overdue</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">Total Payable</CardTitle></CardHeader>
                <CardContent>
                  <p className="text-2xl font-bold text-red-600">{formatCurrency(totalAP)}</p>
                  <p className="text-xs text-muted-foreground mt-1">{formatCurrency(overdueAP)} overdue</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">Net Position</CardTitle></CardHeader>
                <CardContent>
                  <p className="text-2xl font-bold">{formatCurrency(totalAR - totalAP)}</p>
                  <Badge variant={totalAR >= totalAP ? 'default' : 'destructive'} className="mt-1">
                    {totalAR >= totalAP ? 'Net Receivable' : 'Net Payable'}
                  </Badge>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">Overdue Rate</CardTitle></CardHeader>
                <CardContent>
                  <p className="text-2xl font-bold">{totalAR > 0 ? ((overdueAR / totalAR) * 100).toFixed(1) : 0}%</p>
                  <p className="text-xs text-muted-foreground mt-1">of receivables overdue</p>
                </CardContent>
              </Card>
            </>
          )}
        </div>

        <Tabs defaultValue="combined" className="space-y-4">
          <TabsList>
            <TabsTrigger value="combined">Combined</TabsTrigger>
            <TabsTrigger value="receivable">Receivable</TabsTrigger>
            <TabsTrigger value="payable">Payable</TabsTrigger>
          </TabsList>

          <TabsContent value="combined">
            <Card>
              <CardHeader><CardTitle>Aging Buckets — AR vs AP</CardTitle></CardHeader>
              <CardContent>
                {isLoading ? (
                  <Skeleton className="h-[350px] w-full" />
                ) : (
                  <ResponsiveContainer width="100%" height={350}>
                    <BarChart data={buckets}>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                      <XAxis dataKey="bucket" className="text-xs" />
                      <YAxis className="text-xs" tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`} />
                      <Tooltip
                        formatter={(value) => formatCurrency(Number(value))}
                        contentStyle={{ borderRadius: '8px', border: '1px solid hsl(var(--border))' }}
                      />
                      <Legend />
                      <Bar dataKey="receivable" name="Receivable" fill="hsl(var(--chart-1))" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="payable" name="Payable" fill="hsl(var(--chart-2))" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="receivable">
            <Card>
              <CardHeader><CardTitle>Accounts Receivable Aging</CardTitle></CardHeader>
              <CardContent>
                {isLoading ? (
                  <Skeleton className="h-[350px] w-full" />
                ) : (
                  <ResponsiveContainer width="100%" height={350}>
                    <BarChart data={buckets}>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                      <XAxis dataKey="bucket" className="text-xs" />
                      <YAxis className="text-xs" tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`} />
                      <Tooltip
                        formatter={(value) => formatCurrency(Number(value))}
                        contentStyle={{ borderRadius: '8px', border: '1px solid hsl(var(--border))' }}
                      />
                      <Bar dataKey="receivable" name="Receivable" fill="hsl(var(--chart-1))" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="payable">
            <Card>
              <CardHeader><CardTitle>Accounts Payable Aging</CardTitle></CardHeader>
              <CardContent>
                {isLoading ? (
                  <Skeleton className="h-[350px] w-full" />
                ) : (
                  <ResponsiveContainer width="100%" height={350}>
                    <BarChart data={buckets}>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                      <XAxis dataKey="bucket" className="text-xs" />
                      <YAxis className="text-xs" tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`} />
                      <Tooltip
                        formatter={(value) => formatCurrency(Number(value))}
                        contentStyle={{ borderRadius: '8px', border: '1px solid hsl(var(--border))' }}
                      />
                      <Bar dataKey="payable" name="Payable" fill="hsl(var(--chart-2))" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </FadeIn>
    </PageShell>
  );
}
