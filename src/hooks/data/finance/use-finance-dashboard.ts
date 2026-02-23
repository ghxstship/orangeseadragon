'use client';

import * as React from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  DollarSign,
  TrendingUp,
  CreditCard,
  Receipt,
  Clock,
} from 'lucide-react';
import { formatCurrency } from '@/lib/utils';

export interface FinanceKpi {
  label: string;
  value: string;
  change: number;
  icon: React.ElementType;
}

export interface AgingBucket {
  label: string;
  amount: string;
  count: number;
  color: string;
}

export interface FinanceDashboardData {
  summary: {
    mtdRevenue: number;
    mtdExpenses: number;
    marginPercent: number;
    outstandingAR: number;
    outstandingAP: number;
    cashForecast30d: number;
    avgDaysToPay: number;
  };
  kpis: FinanceKpi[];
  revenueVsExpenses: { month: string; revenue: number; expenses: number }[];
  profitByClient: { client: string; profit: number }[];
  budgetHealth: { name: string; value: number; color: string }[];
  cashFlow: { week: string; inflow: number; outflow: number }[];
  arAging: AgingBucket[];
}

/**
 * Finance dashboard data hook.
 * Fetches aggregated data from /api/finance/dashboard (server-side).
 * KPI icons are mapped client-side since they are React components.
 */
export function useFinanceDashboard(_orgId: string | null) {
  const query = useQuery({
    queryKey: ['finance-dashboard'],
    staleTime: 2 * 60 * 1000,
    gcTime: 15 * 60 * 1000,
    refetchOnWindowFocus: false,
    queryFn: async (): Promise<FinanceDashboardData> => {
      const res = await fetch('/api/finance/dashboard');
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'Failed to load dashboard' }));
        throw new Error(err.error || 'Failed to load dashboard');
      }

      const data = await res.json();
      const { summary } = data;

      // Map KPI icons client-side (React components can't be serialized)
      const kpis: FinanceKpi[] = [
        { label: 'Revenue MTD', value: formatCurrency(summary.mtdRevenue), change: 0, icon: DollarSign },
        { label: 'Profit Margin', value: `${summary.marginPercent.toFixed(1)}%`, change: 0, icon: TrendingUp },
        { label: 'Outstanding AR', value: formatCurrency(summary.outstandingAR), change: 0, icon: Receipt },
        { label: 'Outstanding AP', value: formatCurrency(summary.outstandingAP), change: 0, icon: CreditCard },
        { label: 'Cash Forecast (30d)', value: formatCurrency(summary.cashForecast30d), change: 0, icon: TrendingUp },
        { label: 'Avg Days to Pay', value: `${summary.avgDaysToPay} days`, change: 0, icon: Clock },
      ];

      return {
        summary: data.summary,
        kpis,
        revenueVsExpenses: data.revenueVsExpenses,
        profitByClient: data.profitByClient,
        budgetHealth: data.budgetHealth,
        cashFlow: data.cashFlow,
        arAging: data.arAging,
      };
    },
  });

  return query.data ?? null;
}
