'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import {
  Briefcase, DollarSign, Users, Clapperboard, Settings, Package,
  BarChart3, Layers, Globe, ShoppingCart, Shield, Headphones,
  Zap, Clock, Radio, MousePointer, CheckCircle, Loader2, Power,
} from 'lucide-react';
import type { WorkflowPlugin, TurnkeyStatus, PluginDepartment } from '@/lib/workflows/catalog/plugin-registry';

// ── Icon Resolver ────────────────────────────────────────────────────────

const DEPARTMENT_ICONS: Record<PluginDepartment, React.ElementType> = {
  business: Briefcase,
  finance: DollarSign,
  people: Users,
  productions: Clapperboard,
  operations: Settings,
  assets: Package,
  analytics: BarChart3,
  core: Layers,
  network: Globe,
  procurement: ShoppingCart,
  compliance: Shield,
  support: Headphones,
};

const TRIGGER_ICONS: Record<string, React.ElementType> = {
  manual: MousePointer,
  schedule: Clock,
  event: Radio,
  webhook: Zap,
  condition: Zap,
};

const TURNKEY_STYLES: Record<TurnkeyStatus, { bg: string; text: string; label: string }> = {
  ready: { bg: 'bg-emerald-500/10', text: 'text-emerald-600 dark:text-emerald-400', label: 'Ready' },
  needs_integration: { bg: 'bg-amber-500/10', text: 'text-amber-600 dark:text-amber-400', label: 'Integration' },
  custom_build: { bg: 'bg-red-500/10', text: 'text-red-600 dark:text-red-400', label: 'Custom' },
};

// ── Props ────────────────────────────────────────────────────────────────

interface PluginCardProps {
  plugin: WorkflowPlugin;
  installed?: boolean;
  active?: boolean;
  installing?: boolean;
  onInstall?: (pluginId: string) => void;
  onToggle?: (pluginId: string, active: boolean) => void;
}

export function PluginCard({
  plugin,
  installed = false,
  active = false,
  installing = false,
  onInstall,
  onToggle,
}: PluginCardProps) {
  const router = useRouter();
  const DeptIcon = DEPARTMENT_ICONS[plugin.department] || Layers;
  const TriggerIcon = TRIGGER_ICONS[plugin.triggerType] || Zap;
  const turnkey = TURNKEY_STYLES[plugin.turnkeyStatus];

  return (
    <Card
      className="group relative flex flex-col transition-all hover:shadow-md hover:border-primary/20 cursor-pointer"
      onClick={() => router.push(`/core/workflows/catalog/${plugin.id}`)}
    >
      <CardHeader className="pb-2 space-y-2">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10">
              <DeptIcon className="h-4 w-4 text-primary" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-semibold leading-tight truncate">{plugin.name}</h3>
              <p className="text-[10px] text-muted-foreground capitalize">{plugin.department} &middot; {plugin.team}</p>
            </div>
          </div>
          <Badge variant="outline" className={`shrink-0 text-[9px] px-1.5 py-0 ${turnkey.bg} ${turnkey.text} border-0`}>
            {turnkey.label}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="flex-1 pb-3">
        <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
          {plugin.description}
        </p>
        <div className="flex items-center gap-2 mt-2.5">
          <Badge variant="secondary" className="text-[9px] gap-1 px-1.5 py-0">
            <TriggerIcon className="h-2.5 w-2.5" />
            {plugin.triggerType}
          </Badge>
          <Badge variant="secondary" className="text-[9px] px-1.5 py-0">
            {plugin.aiAutomationType.replace(/_/g, ' ')}
          </Badge>
        </div>
        {plugin.estimatedImpact && (
          <p className="text-[10px] text-emerald-600 dark:text-emerald-400 mt-2 font-medium">
            {plugin.estimatedImpact}
          </p>
        )}
      </CardContent>

      <CardFooter className="pt-0 pb-3">
        {installed ? (
          <div className="flex items-center gap-2 w-full">
            <Button
              variant={active ? 'default' : 'outline'}
              size="sm"
              className="flex-1 h-7 text-xs gap-1.5"
              onClick={(e) => {
                e.stopPropagation();
                onToggle?.(plugin.id, !active);
              }}
            >
              <Power className="h-3 w-3" />
              {active ? 'Active' : 'Inactive'}
            </Button>
            <Badge variant="outline" className="text-[9px] gap-1 text-emerald-600 dark:text-emerald-400">
              <CheckCircle className="h-2.5 w-2.5" />
              Installed
            </Badge>
          </div>
        ) : (
          <Button
            variant="outline"
            size="sm"
            className="w-full h-7 text-xs gap-1.5 group-hover:bg-primary group-hover:text-primary-foreground transition-colors"
            disabled={installing}
            onClick={(e) => {
              e.stopPropagation();
              onInstall?.(plugin.id);
            }}
          >
            {installing ? (
              <Loader2 className="h-3 w-3 animate-spin" />
            ) : (
              <Zap className="h-3 w-3" />
            )}
            {installing ? 'Installing...' : 'Install'}
          </Button>
        )}
      </CardFooter>
    </Card>
  );
}
