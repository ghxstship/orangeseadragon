'use client';

/**
 * Hook for managing report template instances (installed/customized reports).
 * Provides CRUD operations for instances and cascade resolution.
 */

import { useState, useCallback } from 'react';
import type { ReportCascadeScope } from '@/lib/report-templates/cascade/types';

interface ReportInstance {
  id: string;
  template_id: string;
  organization_id: string;
  scope: string;
  scope_target_id: string;
  overrides: Record<string, unknown>;
  locked_fields: unknown[];
  created_by: string;
  created_at: string | null;
  updated_at: string | null;
}

interface UseReportInstanceReturn {
  instance: ReportInstance | null;
  instances: ReportInstance[];
  loading: boolean;
  error: string | null;
  fetchInstance: (id: string) => Promise<void>;
  fetchInstances: (templateId?: string) => Promise<void>;
  createInstance: (params: {
    templateId: string;
    scope: ReportCascadeScope;
    scopeTargetId?: string;
    overrides?: Record<string, unknown>;
    lockedFields?: unknown[];
  }) => Promise<ReportInstance | null>;
  updateInstance: (id: string, updates: Record<string, unknown>) => Promise<boolean>;
  deleteInstance: (id: string) => Promise<boolean>;
  forkInstance: (id: string, name?: string, scope?: ReportCascadeScope) => Promise<ReportInstance | null>;
  resolveInstance: (id: string) => Promise<Record<string, unknown> | null>;
}

export function useReportInstance(): UseReportInstanceReturn {
  const [instance, setInstance] = useState<ReportInstance | null>(null);
  const [instances, setInstances] = useState<ReportInstance[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchInstance = useCallback(async (id: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/report-templates/instances/${id}`);
      if (!res.ok) throw new Error((await res.json()).error ?? 'Failed to fetch');
      const data = await res.json();
      setInstance(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchInstances = useCallback(async (templateId?: string) => {
    setLoading(true);
    setError(null);
    try {
      const url = templateId
        ? `/api/report-templates/instances?templateId=${templateId}`
        : '/api/report-templates/instances';
      const res = await fetch(url);
      if (!res.ok) throw new Error((await res.json()).error ?? 'Failed to fetch');
      const data = await res.json();
      setInstances(data.instances ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  }, []);

  const createInstance = useCallback(async (params: {
    templateId: string;
    scope: ReportCascadeScope;
    scopeTargetId?: string;
    overrides?: Record<string, unknown>;
    lockedFields?: unknown[];
  }): Promise<ReportInstance | null> => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/report-templates/instances', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      });
      if (!res.ok) throw new Error((await res.json()).error ?? 'Failed to create');
      const data = await res.json();
      return data;
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unknown error');
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  const updateInstance = useCallback(async (id: string, updates: Record<string, unknown>): Promise<boolean> => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/report-templates/instances/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      });
      if (!res.ok) throw new Error((await res.json()).error ?? 'Failed to update');
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unknown error');
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  const deleteInstance = useCallback(async (id: string): Promise<boolean> => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/report-templates/instances/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error((await res.json()).error ?? 'Failed to delete');
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unknown error');
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  const forkInstance = useCallback(async (
    id: string,
    name?: string,
    scope?: ReportCascadeScope,
  ): Promise<ReportInstance | null> => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/report-templates/instances/${id}/fork`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, scope }),
      });
      if (!res.ok) throw new Error((await res.json()).error ?? 'Failed to fork');
      return await res.json();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unknown error');
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  const resolveInstance = useCallback(async (id: string): Promise<Record<string, unknown> | null> => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/report-templates/instances/${id}/resolve`);
      if (!res.ok) throw new Error((await res.json()).error ?? 'Failed to resolve');
      return await res.json();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unknown error');
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    instance,
    instances,
    loading,
    error,
    fetchInstance,
    fetchInstances,
    createInstance,
    updateInstance,
    deleteInstance,
    forkInstance,
    resolveInstance,
  };
}
