'use client';

import * as React from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import {
  ArrowLeft, Zap, Clock, Radio, MousePointer, Play, Power,
  CheckCircle, Loader2, Trash2, Settings2,
  Briefcase, DollarSign, Users, Clapperboard, Settings, Package,
  BarChart3, Layers, Globe, ShoppingCart, Shield, Headphones,
} from 'lucide-react';
import type { WorkflowPlugin, PluginDepartment, TurnkeyStatus } from '@/lib/workflows/catalog/plugin-registry';
import type { InstalledPlugin } from '@/lib/workflows/catalog/template-bridge';

// ── Icon Maps ────────────────────────────────────────────────────────────

const DEPT_ICONS: Record<PluginDepartment, React.ElementType> = {
  business: Briefcase, finance: DollarSign, people: Users,
  productions: Clapperboard, operations: Settings, assets: Package,
  analytics: BarChart3, core: Layers, network: Globe,
  procurement: ShoppingCart, compliance: Shield, support: Headphones,
};

const TRIGGER_META: Record<string, { icon: React.ElementType; label: string }> = {
  manual: { icon: MousePointer, label: 'Manual Trigger' },
  schedule: { icon: Clock, label: 'Scheduled' },
  event: { icon: Radio, label: 'Event-Driven' },
  webhook: { icon: Zap, label: 'Webhook' },
  condition: { icon: Zap, label: 'Condition' },
};

const TURNKEY_STYLES: Record<TurnkeyStatus, { bg: string; text: string; label: string; desc: string }> = {
  ready: { bg: 'bg-emerald-500/10', text: 'text-emerald-600 dark:text-emerald-400', label: '🟢 Ready', desc: 'This workflow is fully functional and can be activated immediately.' },
  needs_integration: { bg: 'bg-amber-500/10', text: 'text-amber-600 dark:text-amber-400', label: '🟡 Needs Integration', desc: 'This workflow requires external service configuration before activation.' },
  custom_build: { bg: 'bg-red-500/10', text: 'text-red-600 dark:text-red-400', label: '🔴 Custom Build', desc: 'This workflow requires specialized logic and custom development.' },
};

// ── Data Hooks ───────────────────────────────────────────────────────────

function usePluginDetail(id: string) {
  return useQuery<{ data: WorkflowPlugin }>({
    queryKey: ['workflow-catalog', id],
    queryFn: async () => {
      const res = await fetch(`/api/workflows/catalog/${id}`);
      if (!res.ok) throw new Error('Plugin not found');
      return res.json();
    },
  });
}

function useInstalledStatus() {
  return useQuery<{ data: InstalledPlugin[] }>({
    queryKey: ['workflow-plugins-installed'],
    queryFn: async () => {
      const res = await fetch('/api/workflows/plugins');
      if (!res.ok) throw new Error('Failed to load');
      return res.json();
    },
    staleTime: 30_000,
  });
}

// ── Config Form ──────────────────────────────────────────────────────────

function ConfigForm({
  plugin,
  config,
  onChange,
}: {
  plugin: WorkflowPlugin;
  config: Record<string, unknown>;
  onChange: (config: Record<string, unknown>) => void;
}) {
  if (plugin.configSchema.length === 0) {
    return (
      <p className="text-xs text-muted-foreground italic">
        This workflow has no configurable parameters — it works out of the box.
      </p>
    );
  }

  return (
    <div className="space-y-4">
      {plugin.configSchema.map((field) => {
        const value = config[field.key] ?? field.default ?? '';

        switch (field.type) {
          case 'boolean':
            return (
              <div key={field.key} className="flex items-center justify-between">
                <div>
                  <Label className="text-sm">{field.label}</Label>
                  {field.description && (
                    <p className="text-[10px] text-muted-foreground">{field.description}</p>
                  )}
                </div>
                <Switch
                  checked={!!value}
                  onCheckedChange={(v) => onChange({ ...config, [field.key]: v })}
                />
              </div>
            );

          case 'select':
            return (
              <div key={field.key} className="space-y-1.5">
                <Label className="text-sm">{field.label}</Label>
                {field.description && (
                  <p className="text-[10px] text-muted-foreground">{field.description}</p>
                )}
                <Select
                  value={String(value)}
                  onValueChange={(v) => onChange({ ...config, [field.key]: v })}
                >
                  <SelectTrigger className="h-8 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {field.options?.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value} className="text-xs">
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            );

          case 'number':
            return (
              <div key={field.key} className="space-y-1.5">
                <Label className="text-sm">{field.label}</Label>
                {field.description && (
                  <p className="text-[10px] text-muted-foreground">{field.description}</p>
                )}
                <Input
                  type="number"
                  value={String(value)}
                  min={field.min}
                  max={field.max}
                  className="h-8 text-xs"
                  onChange={(e) => onChange({ ...config, [field.key]: Number(e.target.value) })}
                />
              </div>
            );

          default:
            return (
              <div key={field.key} className="space-y-1.5">
                <Label className="text-sm">{field.label}</Label>
                {field.description && (
                  <p className="text-[10px] text-muted-foreground">{field.description}</p>
                )}
                <Input
                  value={String(value)}
                  placeholder={field.placeholder}
                  className="h-8 text-xs"
                  onChange={(e) => onChange({ ...config, [field.key]: e.target.value })}
                />
              </div>
            );
        }
      })}
    </div>
  );
}

// ── Main Page ────────────────────────────────────────────────────────────

export default function PluginDetailPage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();

  const { data: pluginRes, isLoading } = usePluginDetail(id);
  const { data: installedRes } = useInstalledStatus();

  const plugin = pluginRes?.data;
  const installedList = installedRes?.data ?? [];
  const installedPlugin = installedList.find((ip) => ip.pluginId === id);

  const [config, setConfig] = React.useState<Record<string, unknown>>({});

  React.useEffect(() => {
    if (plugin) {
      setConfig({ ...plugin.defaultConfig });
    }
  }, [plugin]);

  const installMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch('/api/workflows/plugins', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pluginId: id, config, activate: true }),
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

  const toggleMutation = useMutation({
    mutationFn: async (active: boolean) => {
      if (!installedPlugin) return;
      const res = await fetch(`/api/workflows/plugins/${installedPlugin.workflowId}`, {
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

  const uninstallMutation = useMutation({
    mutationFn: async () => {
      if (!installedPlugin) return;
      const res = await fetch(`/api/workflows/plugins/${installedPlugin.workflowId}`, {
        method: 'DELETE',
      });
      if (!res.ok) throw new Error('Uninstall failed');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['workflow-plugins-installed'] });
    },
  });

  const executeMutation = useMutation({
    mutationFn: async () => {
      if (!installedPlugin) return;
      const res = await fetch(`/api/workflows/plugins/${installedPlugin.workflowId}/execute`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      if (!res.ok) throw new Error('Execution failed');
      return res.json();
    },
  });

  if (isLoading) {
    return (
      <div className="container max-w-4xl py-6 space-y-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-64 w-full" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  if (!plugin) {
    return (
      <div className="container max-w-4xl py-6">
        <p className="text-muted-foreground">Plugin not found.</p>
        <Button variant="ghost" className="mt-4" onClick={() => router.push('/core/workflows')}>
          Back to Catalog
        </Button>
      </div>
    );
  }

  const DeptIcon = DEPT_ICONS[plugin.department] || Layers;
  const trigger = TRIGGER_META[plugin.triggerType] ?? TRIGGER_META.manual!;
  const turnkey = TURNKEY_STYLES[plugin.turnkeyStatus];
  const TriggerIcon = trigger?.icon ?? Zap;

  return (
    <div className="container max-w-4xl py-6 space-y-6">
      {/* Back nav */}
      <Button
        variant="ghost"
        size="sm"
        className="gap-1.5 -ml-2"
        onClick={() => router.push('/core/workflows')}
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Catalog
      </Button>

      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10">
            <DeptIcon className="h-6 w-6 text-primary" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold">{plugin.name}</h1>
              <Badge variant="outline" className={`text-[10px] ${turnkey.bg} ${turnkey.text} border-0`}>
                {turnkey.label}
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground mt-1 capitalize">
              {plugin.department} &middot; {plugin.team}
            </p>
            <div className="flex items-center gap-2 mt-2">
              <Badge variant="secondary" className="text-[10px] gap-1">
                <TriggerIcon className="h-3 w-3" />
                {trigger.label}
                {plugin.triggerCron && <span className="font-mono opacity-60 ml-1">{plugin.triggerCron}</span>}
                {plugin.triggerEvent && <span className="font-mono opacity-60 ml-1">{plugin.triggerEvent}</span>}
              </Badge>
              <Badge variant="secondary" className="text-[10px]">
                {plugin.aiAutomationType.replace(/_/g, ' ')}
              </Badge>
            </div>
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex flex-col gap-2 shrink-0">
          {installedPlugin ? (
            <>
              <Button
                variant={installedPlugin.status === 'active' ? 'default' : 'outline'}
                size="sm"
                className="gap-1.5"
                onClick={() => toggleMutation.mutate(installedPlugin.status !== 'active')}
                disabled={toggleMutation.isPending}
              >
                {toggleMutation.isPending ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Power className="h-3.5 w-3.5" />
                )}
                {installedPlugin.status === 'active' ? 'Active' : 'Activate'}
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="gap-1.5"
                onClick={() => executeMutation.mutate()}
                disabled={executeMutation.isPending || installedPlugin.status !== 'active'}
              >
                {executeMutation.isPending ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Play className="h-3.5 w-3.5" />
                )}
                Run Now
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="gap-1.5 text-destructive hover:text-destructive"
                onClick={() => uninstallMutation.mutate()}
                disabled={uninstallMutation.isPending}
              >
                {uninstallMutation.isPending ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Trash2 className="h-3.5 w-3.5" />
                )}
                Uninstall
              </Button>
            </>
          ) : (
            <Button
              size="sm"
              className="gap-1.5"
              onClick={() => installMutation.mutate()}
              disabled={installMutation.isPending}
            >
              {installMutation.isPending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Zap className="h-3.5 w-3.5" />
              )}
              Install & Activate
            </Button>
          )}
        </div>
      </div>

      <Separator />

      {/* Content grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Description */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm">About this Workflow</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-sm text-muted-foreground leading-relaxed">
                {plugin.longDescription || plugin.description}
              </p>
              <div className={`rounded-md p-3 ${turnkey.bg}`}>
                <p className={`text-xs font-medium ${turnkey.text}`}>{turnkey.label}</p>
                <p className="text-[10px] text-muted-foreground mt-0.5">{turnkey.desc}</p>
              </div>
              {plugin.estimatedImpact && (
                <div className="rounded-md p-3 bg-emerald-500/10">
                  <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">Estimated Impact</p>
                  <p className="text-[10px] text-muted-foreground mt-0.5">{plugin.estimatedImpact}</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Roles & Tags */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm">Roles & Tags</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <p className="text-[10px] font-medium text-muted-foreground uppercase mb-1.5">Primary Roles</p>
                <div className="flex flex-wrap gap-1">
                  {plugin.primaryRoles.map((role) => (
                    <Badge key={role} variant="outline" className="text-[10px] capitalize">
                      {role}
                    </Badge>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-[10px] font-medium text-muted-foreground uppercase mb-1.5">Tags</p>
                <div className="flex flex-wrap gap-1">
                  {plugin.tags.map((tag) => (
                    <Badge key={tag} variant="secondary" className="text-[10px]">
                      {tag}
                    </Badge>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Installed metrics */}
          {installedPlugin && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm">Execution Metrics</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <p className="text-lg font-bold">{installedPlugin.runCount}</p>
                    <p className="text-[10px] text-muted-foreground">Total Runs</p>
                  </div>
                  <div>
                    <p className="text-lg font-bold">{installedPlugin.successRate.toFixed(0)}%</p>
                    <p className="text-[10px] text-muted-foreground">Success Rate</p>
                  </div>
                  <div>
                    <p className="text-lg font-bold">
                      {installedPlugin.lastRunAt
                        ? new Date(installedPlugin.lastRunAt).toLocaleDateString()
                        : '—'}
                    </p>
                    <p className="text-[10px] text-muted-foreground">Last Run</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Sidebar — Configuration */}
        <div className="space-y-6">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center gap-1.5">
                <Settings2 className="h-3.5 w-3.5" />
                Configuration
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ConfigForm plugin={plugin} config={config} onChange={setConfig} />
            </CardContent>
          </Card>

          {/* Quick install card (if not installed) */}
          {!installedPlugin && (
            <Card className="border-primary/20 bg-primary/5">
              <CardContent className="pt-6 text-center space-y-3">
                <CheckCircle className="h-8 w-8 text-primary mx-auto" />
                <div>
                  <p className="text-sm font-medium">Ready to automate?</p>
                  <p className="text-[10px] text-muted-foreground mt-1">
                    Install this workflow to start automating. You can customize it anytime.
                  </p>
                </div>
                <Button
                  className="w-full gap-1.5"
                  onClick={() => installMutation.mutate()}
                  disabled={installMutation.isPending}
                >
                  {installMutation.isPending ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Zap className="h-3.5 w-3.5" />
                  )}
                  Install & Activate
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
