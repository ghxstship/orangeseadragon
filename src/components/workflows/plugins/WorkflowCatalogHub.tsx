'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Zap, GitBranch, Play, BarChart3, Loader2, CheckCircle, XCircle,
} from 'lucide-react';
import { PluginCard } from './PluginCard';
import { PluginCatalogFilters, type CatalogFilters } from './PluginCatalogFilters';
import type { WorkflowPlugin } from '@/lib/workflows/catalog/plugin-registry';
import type { InstalledPlugin } from '@/lib/workflows/catalog/template-bridge';

// ── Data Fetching ────────────────────────────────────────────────────────

function useCatalog(filters: CatalogFilters) {
  const params = new URLSearchParams();
  if (filters.search) params.set('search', filters.search);
  if (filters.department) params.set('department', filters.department);
  if (filters.aiType) params.set('aiType', filters.aiType);
  if (filters.turnkey) params.set('turnkey', filters.turnkey);
  params.set('pageSize', '200');
  params.set('stats', 'true');

  return useQuery<{ data: WorkflowPlugin[]; meta?: Record<string, unknown> }>({
    queryKey: ['workflow-catalog', filters],
    queryFn: async () => {
      const res = await fetch(`/api/workflows/catalog?${params.toString()}`);
      if (!res.ok) throw new Error('Failed to load catalog');
      return res.json();
    },
    staleTime: 5 * 60 * 1000,
  });
}

function useInstalledPlugins() {
  return useQuery<{ data: InstalledPlugin[] }>({
    queryKey: ['workflow-plugins-installed'],
    queryFn: async () => {
      const res = await fetch('/api/workflows/plugins');
      if (!res.ok) throw new Error('Failed to load installed plugins');
      return res.json();
    },
    staleTime: 30 * 1000,
  });
}

function useInstallPlugin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (pluginId: string) => {
      const res = await fetch('/api/workflows/plugins', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pluginId, activate: true }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error?.message || 'Install failed');
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['workflow-plugins-installed'] });
    },
  });
}

function useTogglePlugin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ workflowId, active }: { workflowId: string; active: boolean }) => {
      const res = await fetch(`/api/workflows/plugins/${workflowId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ active }),
      });
      if (!res.ok) throw new Error('Toggle failed');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['workflow-plugins-installed'] });
    },
  });
}

// ── Stats Bar ────────────────────────────────────────────────────────────

function StatsBar({ stats, installedCount }: { stats?: Record<string, unknown>; installedCount: number }) {
  const items = [
    { label: 'Total Automations', value: (stats?.total as number) ?? 140, icon: Zap },
    { label: 'Ready to Install', value: (stats?.ready as number) ?? 0, icon: CheckCircle },
    { label: 'Active Workflows', value: installedCount, icon: Play },
    { label: 'Departments', value: (stats?.departments as number) ?? 12, icon: BarChart3 },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
      {items.map((item) => (
        <div key={item.label} className="flex items-center gap-3 rounded-lg border border-border bg-card/50 px-4 py-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary/10">
            <item.icon className="h-4 w-4 text-primary" />
          </div>
          <div>
            <p className="text-lg font-bold leading-none">{item.value}</p>
            <p className="text-[10px] text-muted-foreground mt-0.5">{item.label}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

// ── Runs Tab ─────────────────────────────────────────────────────────────

function RunsTab() {
  const { data, isLoading } = useQuery<{ data: { runs: Array<Record<string, unknown>> } }>({
    queryKey: ['workflow-runs-recent'],
    queryFn: async () => {
      const res = await fetch('/api/workflows/plugins/recent/runs?pageSize=50');
      if (!res.ok) return { data: { runs: [] } };
      return res.json();
    },
    staleTime: 15 * 1000,
  });

  if (isLoading) {
    return (
      <div className="space-y-2">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-12 w-full" />
        ))}
      </div>
    );
  }

  const runs = data?.data?.runs || [];

  if (runs.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
        <Play className="h-10 w-10 mb-3 opacity-30" />
        <p className="text-sm font-medium">No workflow runs yet</p>
        <p className="text-xs mt-1">Install and activate workflows to see execution history here.</p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {runs.map((run, i) => (
        <div key={i} className="flex items-center justify-between rounded-lg border border-border px-4 py-2.5">
          <div className="flex items-center gap-3">
            <div className={`h-2 w-2 rounded-full ${run.status === 'completed' ? 'bg-emerald-500' : run.status === 'failed' ? 'bg-red-500' : 'bg-amber-500'}`} />
            <div>
              <p className="text-sm font-medium">{String(run.workflow_name || run.workflow_template_id || 'Workflow')}</p>
              <p className="text-[10px] text-muted-foreground">
                {run.started_at ? new Date(String(run.started_at)).toLocaleString() : 'Unknown'}
              </p>
            </div>
          </div>
          <Badge variant="outline" className="text-[9px]">
            {String(run.status || 'unknown')}
          </Badge>
        </div>
      ))}
    </div>
  );
}

// ── Main Hub ─────────────────────────────────────────────────────────────

export function WorkflowCatalogHub() {
  const router = useRouter();
  const [filters, setFilters] = React.useState<CatalogFilters>({
    search: '',
    department: null,
    aiType: null,
    turnkey: null,
  });

  const catalog = useCatalog(filters);
  const installed = useInstalledPlugins();
  const installMutation = useInstallPlugin();
  const toggleMutation = useTogglePlugin();

  const plugins = catalog.data?.data || [];
  const stats = catalog.data?.meta?.stats as Record<string, unknown> | undefined;
  const installedList = React.useMemo(() => installed.data?.data ?? [], [installed.data]);
  const installedMap = React.useMemo(
    () => new Map(installedList.map((ip) => [ip.pluginId, ip])),
    [installedList],
  );
  const activeCount = React.useMemo(
    () => installedList.filter((ip) => ip.status === 'active').length,
    [installedList],
  );

  const handleInstall = React.useCallback(
    (pluginId: string) => {
      installMutation.mutate(pluginId);
    },
    [installMutation],
  );

  const handleToggle = React.useCallback(
    (pluginId: string, active: boolean) => {
      const ip = installedMap.get(pluginId);
      if (ip) {
        toggleMutation.mutate({ workflowId: ip.workflowId, active });
      }
    },
    [installedMap, toggleMutation],
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Workflows</h1>
          <p className="text-sm text-muted-foreground mt-1">
            AI-powered automation library &middot; {plugins.length} automations available
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          className="gap-1.5"
          onClick={() => router.push('/operations/workflows/builder')}
        >
          <GitBranch className="h-3.5 w-3.5" />
          Visual Builder
        </Button>
      </div>

      {/* Stats */}
      <StatsBar stats={stats} installedCount={activeCount} />

      {/* Tabs */}
      <Tabs defaultValue="catalog" className="space-y-4">
        <TabsList>
          <TabsTrigger value="catalog" className="gap-1.5">
            <Zap className="h-3.5 w-3.5" />
            Catalog
          </TabsTrigger>
          <TabsTrigger value="installed" className="gap-1.5">
            <CheckCircle className="h-3.5 w-3.5" />
            My Workflows
            {activeCount > 0 && (
              <Badge variant="secondary" className="ml-1 h-4 text-[9px] px-1.5">
                {activeCount}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="runs" className="gap-1.5">
            <Play className="h-3.5 w-3.5" />
            Runs
          </TabsTrigger>
        </TabsList>

        {/* Catalog Tab */}
        <TabsContent value="catalog" className="space-y-4">
          <PluginCatalogFilters filters={filters} onChange={setFilters} />

          {catalog.isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
              {Array.from({ length: 12 }).map((_, i) => (
                <Skeleton key={i} className="h-48 w-full rounded-lg" />
              ))}
            </div>
          ) : plugins.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
              <XCircle className="h-10 w-10 mb-3 opacity-30" />
              <p className="text-sm font-medium">No workflows match your filters</p>
              <Button
                variant="ghost"
                size="sm"
                className="mt-2"
                onClick={() => setFilters({ search: '', department: null, aiType: null, turnkey: null })}
              >
                Clear filters
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
              {plugins.map((plugin) => {
                const ip = installedMap.get(plugin.id);
                return (
                  <PluginCard
                    key={plugin.id}
                    plugin={plugin}
                    installed={!!ip}
                    active={ip?.status === 'active'}
                    installing={installMutation.isPending && installMutation.variables === plugin.id}
                    onInstall={handleInstall}
                    onToggle={handleToggle}
                  />
                );
              })}
            </div>
          )}
        </TabsContent>

        {/* Installed Tab */}
        <TabsContent value="installed" className="space-y-4">
          {installed.isLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          ) : installedList.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
              <Zap className="h-10 w-10 mb-3 opacity-30" />
              <p className="text-sm font-medium">No workflows installed yet</p>
              <p className="text-xs mt-1">Browse the catalog to install your first automation.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {installedList.map((ip) => (
                <div
                  key={ip.workflowId}
                  className="flex items-center justify-between rounded-lg border border-border px-4 py-3 hover:bg-accent/50 cursor-pointer transition-colors"
                  onClick={() => router.push(`/core/workflows/catalog/${ip.pluginId}`)}
                >
                  <div className="flex items-center gap-3">
                    <div className={`h-2.5 w-2.5 rounded-full ${ip.status === 'active' ? 'bg-emerald-500' : 'bg-muted-foreground/30'}`} />
                    <div>
                      <p className="text-sm font-medium">{ip.name}</p>
                      <p className="text-[10px] text-muted-foreground capitalize">
                        {ip.department} &middot; {ip.runCount} runs &middot; {ip.successRate.toFixed(0)}% success
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {ip.lastRunAt && (
                      <span className="text-[10px] text-muted-foreground">
                        Last: {new Date(ip.lastRunAt).toLocaleDateString()}
                      </span>
                    )}
                    <Button
                      variant={ip.status === 'active' ? 'default' : 'outline'}
                      size="sm"
                      className="h-7 text-xs"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleMutation.mutate({
                          workflowId: ip.workflowId,
                          active: ip.status !== 'active',
                        });
                      }}
                      disabled={toggleMutation.isPending}
                    >
                      {toggleMutation.isPending ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : ip.status === 'active' ? (
                        'Active'
                      ) : (
                        'Activate'
                      )}
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        {/* Runs Tab */}
        <TabsContent value="runs">
          <RunsTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}
