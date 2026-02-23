'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import type { ReportTemplateDefinition, ReportDepartment, ReportCategory } from '@/lib/report-templates/catalog/report-registry';
import type { ReportTemplateOutput } from '@/lib/report-templates/cascade/types';

// ─── Query Keys ──────────────────────────────────────────────────────────────

export const reportTemplateKeys = {
  all: ['report-templates'] as const,
  catalog: (filters?: Record<string, string>) => ['report-templates', 'catalog', filters] as const,
  detail: (id: string) => ['report-templates', 'detail', id] as const,
  instances: (templateId?: string) => ['report-templates', 'instances', templateId] as const,
  outputs: (templateId?: string) => ['report-templates', 'outputs', templateId] as const,
  outputDetail: (id: string) => ['report-templates', 'output', id] as const,
};

// ─── Catalog Hooks ───────────────────────────────────────────────────────────

interface CatalogFilters {
  q?: string;
  department?: ReportDepartment;
  category?: ReportCategory;
  team?: string;
  readiness?: string;
  industry?: string;
  tags?: string[];
  meta?: boolean;
}

interface CatalogResponse {
  templates: ReportTemplateDefinition[];
  count: number;
  stats?: {
    total: number;
    byDepartment: Record<string, number>;
    byCategory: Record<string, number>;
  };
}

export function useReportTemplateCatalog(filters?: CatalogFilters) {
  const params = new URLSearchParams();
  if (filters?.q) params.set('q', filters.q);
  if (filters?.department) params.set('department', filters.department);
  if (filters?.category) params.set('category', filters.category);
  if (filters?.team) params.set('team', filters.team);
  if (filters?.readiness) params.set('readiness', filters.readiness);
  if (filters?.industry) params.set('industry', filters.industry);
  if (filters?.tags?.length) params.set('tags', filters.tags.join(','));
  if (filters?.meta) params.set('meta', 'true');

  const qs = params.toString();
  const filterObj = Object.fromEntries(params.entries());

  return useQuery<CatalogResponse>({
    queryKey: reportTemplateKeys.catalog(filterObj),
    queryFn: async () => {
      const res = await fetch(`/api/report-templates/catalog${qs ? `?${qs}` : ''}`);
      if (!res.ok) throw new Error('Failed to fetch catalog');
      return res.json();
    },
  });
}

export function useReportTemplateDetail(id: string) {
  return useQuery<ReportTemplateDefinition>({
    queryKey: reportTemplateKeys.detail(id),
    queryFn: async () => {
      const res = await fetch(`/api/report-templates/catalog/${id}`);
      if (!res.ok) throw new Error('Template not found');
      return res.json();
    },
    enabled: !!id,
  });
}

// ─── Instance Hooks ──────────────────────────────────────────────────────────

export function useReportTemplateInstances(templateId?: string) {
  const params = templateId ? `?templateId=${templateId}` : '';
  return useQuery({
    queryKey: reportTemplateKeys.instances(templateId),
    queryFn: async () => {
      const res = await fetch(`/api/report-templates/instances${params}`);
      if (!res.ok) throw new Error('Failed to fetch instances');
      return res.json();
    },
  });
}

export function useCustomizeTemplate() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (params: {
      templateId: string;
      scope: string;
      scopeTargetId?: string;
      overrides: Record<string, unknown>;
      lockedFields?: Array<{ field: string; lockedBy: string; reason?: string }>;
    }) => {
      const res = await fetch('/api/report-templates/instances', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      });
      if (!res.ok) throw new Error('Failed to customize template');
      return res.json();
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: reportTemplateKeys.instances(variables.templateId) });
    },
  });
}

// ─── Generation Hooks ────────────────────────────────────────────────────────

export function useGenerateReport() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (params: {
      templateId: string;
      periodStart?: string;
      periodEnd?: string;
      instanceId?: string;
    }) => {
      const res = await fetch('/api/report-templates/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      });
      if (!res.ok) throw new Error('Failed to generate report');
      return res.json();
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: reportTemplateKeys.outputs(variables.templateId) });
    },
  });
}

// ─── Output Hooks ────────────────────────────────────────────────────────────

export function useReportOutputs(templateId?: string) {
  const params = templateId ? `?templateId=${templateId}` : '';
  return useQuery<{ outputs: ReportTemplateOutput[] }>({
    queryKey: reportTemplateKeys.outputs(templateId),
    queryFn: async () => {
      const res = await fetch(`/api/report-templates/outputs${params}`);
      if (!res.ok) throw new Error('Failed to fetch outputs');
      return res.json();
    },
  });
}

export function useReportOutputDetail(id: string) {
  return useQuery({
    queryKey: reportTemplateKeys.outputDetail(id),
    queryFn: async () => {
      const res = await fetch(`/api/report-templates/outputs/${id}`);
      if (!res.ok) throw new Error('Output not found');
      return res.json();
    },
    enabled: !!id,
  });
}

export function useArchiveOutput() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (outputId: string) => {
      const res = await fetch(`/api/report-templates/outputs/${outputId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'archive' }),
      });
      if (!res.ok) throw new Error('Failed to archive output');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: reportTemplateKeys.all });
    },
  });
}
