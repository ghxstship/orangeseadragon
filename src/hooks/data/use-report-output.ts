'use client';

/**
 * Hook for managing report template outputs (generated report snapshots).
 * Provides generation, listing, export, and scheduling operations.
 */

import { useState, useCallback } from 'react';
import type { OutputFormat } from '@/lib/report-templates/catalog/report-registry';

interface ReportOutput {
  id: string;
  template_id: string;
  instance_id: string | null;
  organization_id: string;
  generated_by: string;
  generated_at: string | null;
  format: string;
  status: string;
  result_data: unknown;
  file_url: string | null;
  metadata: unknown;
  created_at: string | null;
}

interface UseReportOutputReturn {
  output: ReportOutput | null;
  outputs: ReportOutput[];
  loading: boolean;
  error: string | null;
  fetchOutput: (id: string) => Promise<void>;
  fetchOutputs: (templateId?: string) => Promise<void>;
  generateReport: (params: {
    templateId: string;
    instanceId?: string;
    periodStart?: string;
    periodEnd?: string;
    filters?: Record<string, unknown>;
    format?: OutputFormat;
  }) => Promise<ReportOutput | null>;
  exportOutput: (id: string, format: OutputFormat) => Promise<void>;
  scheduleOutput: (id: string, params: {
    frequency: string;
    format?: string;
    recipients?: string[];
  }) => Promise<boolean>;
  archiveOutput: (id: string) => Promise<boolean>;
}

export function useReportOutput(): UseReportOutputReturn {
  const [output, setOutput] = useState<ReportOutput | null>(null);
  const [outputs, setOutputs] = useState<ReportOutput[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchOutput = useCallback(async (id: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/report-templates/outputs/${id}`);
      if (!res.ok) throw new Error((await res.json()).error ?? 'Failed to fetch');
      setOutput(await res.json());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchOutputs = useCallback(async (templateId?: string) => {
    setLoading(true);
    setError(null);
    try {
      const url = templateId
        ? `/api/report-templates/outputs?templateId=${templateId}`
        : '/api/report-templates/outputs';
      const res = await fetch(url);
      if (!res.ok) throw new Error((await res.json()).error ?? 'Failed to fetch');
      const data = await res.json();
      setOutputs(data.outputs ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  }, []);

  const generateReport = useCallback(async (params: {
    templateId: string;
    instanceId?: string;
    periodStart?: string;
    periodEnd?: string;
    filters?: Record<string, unknown>;
    format?: OutputFormat;
  }): Promise<ReportOutput | null> => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/report-templates/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      });
      if (!res.ok) throw new Error((await res.json()).error ?? 'Failed to generate');
      const data = await res.json();
      setOutput(data);
      return data;
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unknown error');
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  const exportOutput = useCallback(async (id: string, format: OutputFormat) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/report-templates/outputs/${id}/export`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ format }),
      });
      if (!res.ok) throw new Error('Failed to export');

      const contentDisposition = res.headers.get('Content-Disposition');
      const filename = contentDisposition?.match(/filename="(.+)"/)?.[1] ?? `report.${format}`;
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  }, []);

  const scheduleOutput = useCallback(async (id: string, params: {
    frequency: string;
    format?: string;
    recipients?: string[];
  }): Promise<boolean> => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/report-templates/outputs/${id}/schedule`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      });
      if (!res.ok) throw new Error((await res.json()).error ?? 'Failed to schedule');
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unknown error');
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  const archiveOutput = useCallback(async (id: string): Promise<boolean> => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/report-templates/outputs/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'archive' }),
      });
      if (!res.ok) throw new Error((await res.json()).error ?? 'Failed to archive');
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unknown error');
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    output,
    outputs,
    loading,
    error,
    fetchOutput,
    fetchOutputs,
    generateReport,
    exportOutput,
    scheduleOutput,
    archiveOutput,
  };
}
