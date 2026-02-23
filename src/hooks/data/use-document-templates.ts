"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type {
  DocumentTemplateDefinition,
  TemplateDepartment,
  TemplateCategory,
  ReadinessStatus,
  OutputFormat,
} from "@/lib/document-templates/catalog/template-registry";

const STALE_TIME = 1000 * 60 * 30; // 30 min — catalog is static

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to fetch ${url}: ${res.status}`);
  const json = await res.json();
  return json.data ?? json;
}

// ── Catalog Queries ─────────────────────────────────────────────────────

export interface UseDocumentTemplatesOptions {
  department?: TemplateDepartment;
  category?: TemplateCategory;
  readiness?: ReadinessStatus;
  format?: OutputFormat;
  entity?: string;
  search?: string;
  tags?: string[];
  meta?: boolean;
  enabled?: boolean;
}

export function useDocumentTemplates(options?: UseDocumentTemplatesOptions) {
  const params = new URLSearchParams();
  if (options?.department) params.set("department", options.department);
  if (options?.category) params.set("category", options.category);
  if (options?.readiness) params.set("readiness", options.readiness);
  if (options?.format) params.set("format", options.format);
  if (options?.entity) params.set("entity", options.entity);
  if (options?.search) params.set("search", options.search);
  if (options?.tags?.length) params.set("tags", options.tags.join(","));
  if (options?.meta) params.set("meta", "true");
  const qs = params.toString() ? `?${params.toString()}` : "";

  return useQuery<DocumentTemplateDefinition[]>({
    queryKey: ["document-templates", "catalog", options ?? {}],
    queryFn: () => fetchJson(`/api/document-templates/catalog${qs}`),
    staleTime: STALE_TIME,
    enabled: options?.enabled !== false,
  });
}

export function useDocumentTemplate(id: string | null) {
  return useQuery<DocumentTemplateDefinition>({
    queryKey: ["document-templates", "catalog", id],
    queryFn: () => fetchJson(`/api/document-templates/catalog/${id}`),
    staleTime: STALE_TIME,
    enabled: !!id,
  });
}

export function useTemplatesForEntity(entityType: string | null) {
  return useDocumentTemplates({
    entity: entityType ?? undefined,
    enabled: !!entityType,
  });
}

// ── Instance Queries ────────────────────────────────────────────────────

export interface TemplateInstance {
  id: string;
  definition_id: string;
  organization_id: string;
  scope: string;
  scope_id: string | null;
  name_override: string | null;
  content_overrides: Record<string, string>;
  variable_overrides: Record<string, unknown>;
  styling_overrides: Record<string, unknown>;
  approval_overrides: Record<string, unknown>;
  locked_fields: string[];
  is_active: boolean;
  is_default: boolean;
  created_at: string;
  updated_at: string;
}

export function useTemplateInstances(options?: {
  definitionId?: string;
  scope?: string;
}) {
  const params = new URLSearchParams();
  if (options?.definitionId) params.set("definition_id", options.definitionId);
  if (options?.scope) params.set("scope", options.scope);
  const qs = params.toString() ? `?${params.toString()}` : "";

  return useQuery<TemplateInstance[]>({
    queryKey: ["document-templates", "instances", options ?? {}],
    queryFn: () => fetchJson(`/api/document-templates/instances${qs}`),
    staleTime: 1000 * 60 * 5,
  });
}

// ── Instance Mutations ──────────────────────────────────────────────────

export interface CustomizeTemplateInput {
  definitionId: string;
  scope: string;
  scopeId?: string | null;
  nameOverride?: string;
  contentOverrides?: Record<string, string>;
  variableOverrides?: Record<string, unknown>;
  stylingOverrides?: Record<string, unknown>;
  approvalOverrides?: Record<string, unknown>;
  lockedFields?: string[];
}

export function useCustomizeTemplate() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: CustomizeTemplateInput) => {
      const res = await fetch("/api/document-templates/instances", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error?.message ?? "Failed to customize template");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["document-templates", "instances"] });
    },
  });
}

// ── Generate Mutation ───────────────────────────────────────────────────

export interface GenerateDocumentInput {
  definitionId: string;
  entityType?: string;
  entityId?: string;
  title?: string;
  variableOverrides?: Record<string, unknown>;
  outputFormat?: string;
  departmentId?: string;
  teamId?: string;
}

export interface GenerateDocumentResult {
  data: {
    outputId: string;
    html: string;
    resolved: {
      definitionId: string;
      name: string;
      content: Record<string, string>;
      variables: Record<string, unknown>;
      styling: Record<string, unknown>;
      lockedFields: string[];
      sourceMap: Record<string, string>;
    };
  };
}

export function useGenerateDocument() {
  const queryClient = useQueryClient();

  return useMutation<GenerateDocumentResult, Error, GenerateDocumentInput>({
    mutationFn: async (input) => {
      const res = await fetch("/api/document-templates/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error?.message ?? "Failed to generate document");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["document-templates", "outputs"] });
    },
  });
}

// ── Output Queries ──────────────────────────────────────────────────────

export interface TemplateOutput {
  id: string;
  instance_id: string | null;
  definition_id: string;
  organization_id: string;
  created_by: string;
  entity_type: string | null;
  entity_id: string | null;
  title: string;
  resolved_content: Record<string, string>;
  resolved_variables: Record<string, unknown>;
  output_format: string;
  file_url: string | null;
  file_size: number | null;
  status: string;
  approved_by: string | null;
  approved_at: string | null;
  sent_at: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export function useTemplateOutputs(options?: {
  definitionId?: string;
  entityType?: string;
  entityId?: string;
  status?: string;
  limit?: number;
  offset?: number;
}) {
  const params = new URLSearchParams();
  if (options?.definitionId) params.set("definition_id", options.definitionId);
  if (options?.entityType) params.set("entity_type", options.entityType);
  if (options?.entityId) params.set("entity_id", options.entityId);
  if (options?.status) params.set("status", options.status);
  if (options?.limit) params.set("limit", String(options.limit));
  if (options?.offset) params.set("offset", String(options.offset));
  const qs = params.toString() ? `?${params.toString()}` : "";

  return useQuery<TemplateOutput[]>({
    queryKey: ["document-templates", "outputs", options ?? {}],
    queryFn: () => fetchJson(`/api/document-templates/outputs${qs}`),
    staleTime: 1000 * 60 * 2,
  });
}

export function useTemplateOutput(id: string | null) {
  return useQuery<TemplateOutput>({
    queryKey: ["document-templates", "outputs", id],
    queryFn: () => fetchJson(`/api/document-templates/outputs/${id}`),
    enabled: !!id,
  });
}

// ── Output Actions ──────────────────────────────────────────────────────

export function useOutputAction() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, action }: { id: string; action: "approve" | "send" | "archive" }) => {
      const res = await fetch(`/api/document-templates/outputs/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error?.message ?? `Failed to ${action} document`);
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["document-templates", "outputs"] });
    },
  });
}
