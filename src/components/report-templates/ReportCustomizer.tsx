'use client';

/**
 * ═══════════════════════════════════════════════════════════════════════════
 * REPORT CUSTOMIZER — Scope-Aware Template Configuration
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * Allows users to customize a report template at their scope level.
 * - Scope selector (org / department / team / individual)
 * - Metrics editor (add/remove/reorder)
 * - Chart type selector
 * - Filter builder
 * - Schedule configuration
 * - Lock toggle per field (admin only)
 */

import { useState, useCallback } from 'react';
import type {
  ReportTemplateDefinition,
  ReportChartType,
  ReportPeriod,
} from '@/lib/report-templates/catalog/report-registry';
import type { ReportCascadeScope, ReportTemplateOverride } from '@/lib/report-templates/cascade/types';

// ─── Props ───────────────────────────────────────────────────────────────────

export interface ReportCustomizerProps {
  template: ReportTemplateDefinition;
  initialOverrides?: Partial<ReportTemplateOverride>;
  initialScope?: ReportCascadeScope;
  lockedFields?: string[];
  onSave: (overrides: ReportTemplateOverride, scope: ReportCascadeScope) => void;
  onCancel: () => void;
}

// ─── Scope Options ───────────────────────────────────────────────────────────

const SCOPE_OPTIONS: { value: ReportCascadeScope; label: string; description: string }[] = [
  { value: 'individual', label: 'Personal', description: 'Only visible to you' },
  { value: 'team', label: 'Team', description: 'Shared with your team' },
  { value: 'department', label: 'Department', description: 'Shared with your department' },
  { value: 'organization', label: 'Organization', description: 'Shared with entire organization' },
];

const CHART_TYPES: { value: ReportChartType; label: string }[] = [
  { value: 'bar', label: 'Bar' },
  { value: 'horizontal-bar', label: 'Horizontal Bar' },
  { value: 'line', label: 'Line' },
  { value: 'area', label: 'Area' },
  { value: 'stacked-area', label: 'Stacked Area' },
  { value: 'pie', label: 'Pie' },
  { value: 'donut', label: 'Donut' },
  { value: 'scatter', label: 'Scatter' },
  { value: 'radar', label: 'Radar' },
  { value: 'funnel', label: 'Funnel' },
  { value: 'table', label: 'Table' },
  { value: 'kpi', label: 'KPI Card' },
  { value: 'heatmap', label: 'Heatmap' },
  { value: 'gauge', label: 'Gauge' },
  { value: 'treemap', label: 'Treemap' },
  { value: 'waterfall', label: 'Waterfall' },
  { value: 'combo', label: 'Combo' },
];

const PERIOD_OPTIONS: { value: ReportPeriod; label: string }[] = [
  { value: 'day', label: 'Daily' },
  { value: 'week', label: 'Weekly' },
  { value: 'month', label: 'Monthly' },
  { value: 'quarter', label: 'Quarterly' },
  { value: 'year', label: 'Yearly' },
  { value: 'fiscal_quarter', label: 'Fiscal Quarter' },
  { value: 'fiscal_year', label: 'Fiscal Year' },
  { value: 'custom', label: 'Custom' },
];

// ─── Component ───────────────────────────────────────────────────────────────

export function ReportCustomizer({
  template,
  initialOverrides = {},
  initialScope = 'individual',
  lockedFields = [],
  onSave,
  onCancel,
}: ReportCustomizerProps) {
  const [scope, setScope] = useState<ReportCascadeScope>(initialScope);
  const [overrides, setOverrides] = useState<Partial<ReportTemplateOverride>>(initialOverrides);

  const isLocked = useCallback(
    (field: string) => lockedFields.includes(field),
    [lockedFields],
  );

  const updateOverride = useCallback(
    <K extends keyof ReportTemplateOverride>(key: K, value: ReportTemplateOverride[K]) => {
      setOverrides((prev) => ({ ...prev, [key]: value }));
    },
    [],
  );

  const handleSave = useCallback(() => {
    onSave(overrides as ReportTemplateOverride, scope);
  }, [overrides, scope, onSave]);

  return (
    <div className="flex flex-col gap-6 p-6">
      {/* Header */}
      <div className="flex items-center justify-between border-b pb-4">
        <div>
          <h2 className="text-lg font-semibold">{template.name}</h2>
          <p className="text-sm text-muted-foreground">{template.description}</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={onCancel}
            className="rounded-md border px-4 py-2 text-sm font-medium hover:bg-muted"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            Save Customization
          </button>
        </div>
      </div>

      {/* Scope Selector */}
      <section>
        <h3 className="mb-2 text-sm font-medium">Scope</h3>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {SCOPE_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              onClick={() => setScope(opt.value)}
              className={`rounded-lg border p-3 text-left transition-colors ${
                scope === opt.value
                  ? 'border-primary bg-primary/5'
                  : 'border-border hover:border-primary/50'
              }`}
            >
              <div className="text-sm font-medium">{opt.label}</div>
              <div className="text-xs text-muted-foreground">{opt.description}</div>
            </button>
          ))}
        </div>
      </section>

      {/* Display Name */}
      <section>
        <label className="mb-1 block text-sm font-medium">
          Display Name
          {isLocked('displayName') && <span className="ml-1 text-xs text-destructive">🔒 Locked</span>}
        </label>
        <input
          type="text"
          value={overrides.displayName ?? ''}
          onChange={(e) => updateOverride('displayName', e.target.value || undefined)}
          placeholder={template.name}
          disabled={isLocked('displayName')}
          className="w-full rounded-md border bg-background px-3 py-2 text-sm disabled:opacity-50"
        />
      </section>

      {/* Chart Type */}
      <section>
        <label className="mb-1 block text-sm font-medium">
          Chart Type
          {isLocked('chartType') && <span className="ml-1 text-xs text-destructive">🔒 Locked</span>}
        </label>
        <select
          value={overrides.chartType ?? template.chartType}
          onChange={(e) => updateOverride('chartType', e.target.value as ReportChartType)}
          disabled={isLocked('chartType')}
          className="w-full rounded-md border bg-background px-3 py-2 text-sm disabled:opacity-50"
        >
          {CHART_TYPES.map((ct) => (
            <option key={ct.value} value={ct.value}>{ct.label}</option>
          ))}
        </select>
      </section>

      {/* Default Period */}
      <section>
        <label className="mb-1 block text-sm font-medium">
          Default Period
          {isLocked('defaultPeriod') && <span className="ml-1 text-xs text-destructive">🔒 Locked</span>}
        </label>
        <select
          value={overrides.defaultPeriod ?? template.defaultPeriod}
          onChange={(e) => updateOverride('defaultPeriod', e.target.value as ReportPeriod)}
          disabled={isLocked('defaultPeriod')}
          className="w-full rounded-md border bg-background px-3 py-2 text-sm disabled:opacity-50"
        >
          {PERIOD_OPTIONS.map((p) => (
            <option key={p.value} value={p.value}>{p.label}</option>
          ))}
        </select>
      </section>

      {/* Metrics Summary */}
      <section>
        <h3 className="mb-2 text-sm font-medium">
          Metrics ({(overrides.metrics ?? template.metrics).length})
          {isLocked('metrics') && <span className="ml-1 text-xs text-destructive">🔒 Locked</span>}
        </h3>
        <div className="space-y-1">
          {(overrides.metrics ?? template.metrics).map((m) => (
            <div key={m.key} className="flex items-center justify-between rounded border px-3 py-2 text-sm">
              <span>{m.label}</span>
              <span className="text-xs text-muted-foreground">{m.aggregation} · {m.format ?? 'number'}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Dimensions Summary */}
      <section>
        <h3 className="mb-2 text-sm font-medium">
          Dimensions ({(overrides.dimensions ?? template.dimensions).length})
        </h3>
        <div className="space-y-1">
          {(overrides.dimensions ?? template.dimensions).map((d) => (
            <div key={d.key} className="flex items-center justify-between rounded border px-3 py-2 text-sm">
              <span>{d.label}</span>
              <span className="text-xs text-muted-foreground">{d.field}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Schedule */}
      <section>
        <h3 className="mb-2 text-sm font-medium">Schedule</h3>
        <select
          value={overrides.scheduleFrequency ?? ''}
          onChange={(e) =>
            updateOverride(
              'scheduleFrequency',
              (e.target.value || undefined) as ReportTemplateOverride['scheduleFrequency'],
            )
          }
          className="w-full rounded-md border bg-background px-3 py-2 text-sm"
        >
          <option value="">No schedule</option>
          <option value="daily">Daily</option>
          <option value="weekly">Weekly</option>
          <option value="monthly">Monthly</option>
          <option value="quarterly">Quarterly</option>
        </select>
      </section>
    </div>
  );
}
