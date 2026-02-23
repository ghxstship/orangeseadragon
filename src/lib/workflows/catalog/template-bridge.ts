/**
 * Plugin-to-Template Bridge
 *
 * Connects the plugin catalog (browsing/discovery) to the workflow engine
 * (execution). Handles install, uninstall, config, and status queries.
 *
 * "Install" = instantiate a WorkflowTemplate as a concrete Workflow scoped
 * to the org, with user-provided config merged in.
 */

import { workflowService } from '@/lib/workflow-engine/service';
import type { Workflow, WorkflowTemplate, WorkflowTrigger } from '@/lib/workflow-engine/types';
import { getPluginById, ALL_PLUGINS } from './index';
import type { WorkflowPlugin } from './plugin-registry';

// ── Types ────────────────────────────────────────────────────────────────

export interface InstallPluginOptions {
  pluginId: string;
  organizationId: string;
  userId: string;
  config?: Record<string, unknown>;
  activate?: boolean;
}

export interface InstalledPlugin {
  pluginId: string;
  workflowId: string;
  name: string;
  department: string;
  status: Workflow['status'];
  config: Record<string, unknown>;
  installedAt: string;
  installedBy: string;
  lastRunAt?: string;
  runCount: number;
  successRate: number;
}

export interface InstallResult {
  success: boolean;
  workflowId?: string;
  error?: string;
}

export interface UninstallResult {
  success: boolean;
  error?: string;
}

// ── Plugin → Template Conversion ─────────────────────────────────────────

function pluginToTemplate(plugin: WorkflowPlugin, config: Record<string, unknown>): WorkflowTemplate {
  const mergedConfig = { ...plugin.defaultConfig, ...config };

  const trigger: WorkflowTrigger = buildTrigger(plugin, mergedConfig);

  return {
    id: `plugin-${plugin.id}`,
    name: plugin.name,
    description: plugin.description,
    category: plugin.category,
    tags: plugin.tags,
    workflow: {
      name: plugin.name,
      version: 1,
      status: 'draft',
      trigger,
      steps: buildDefaultSteps(plugin, mergedConfig),
    },
    variables: plugin.configSchema.map((field) => ({
      name: field.key,
      type: field.type === 'number' ? 'number' : field.type === 'boolean' ? 'boolean' : 'string',
      description: field.description || field.label,
      required: field.required,
      default: mergedConfig[field.key] ?? field.default,
    })),
  };
}

function buildTrigger(plugin: WorkflowPlugin, config: Record<string, unknown>): WorkflowTrigger {
  switch (plugin.triggerType) {
    case 'schedule':
      return {
        type: 'schedule',
        config: {
          cron: (config.cron as string) || plugin.triggerCron || '0 9 * * *',
          timezone: (config.timezone as string) || 'UTC',
        },
      };
    case 'event':
      return {
        type: 'event',
        config: {
          eventType: plugin.triggerEvent || '',
        },
      };
    case 'webhook':
      return {
        type: 'webhook',
        config: {
          path: `/api/webhooks/plugins/${plugin.id}`,
          method: 'POST',
        },
      };
    case 'condition':
      return {
        type: 'condition',
        config: {
          expression: (config.conditionExpression as string) || '',
        },
      };
    case 'manual':
    default:
      return {
        type: 'manual',
        config: {},
      };
  }
}

function buildDefaultSteps(
  plugin: WorkflowPlugin,
  config: Record<string, unknown>,
): WorkflowTemplate['workflow']['steps'] {
  // Generate a sensible default step chain based on AI automation type.
  // These are starter steps — the visual builder can customize further.
  const steps: WorkflowTemplate['workflow']['steps'] = [];

  switch (plugin.aiAutomationType) {
    case 'rule_based':
      steps.push(
        {
          id: 'evaluate-rules',
          name: 'Evaluate Rules',
          type: 'action',
          config: {
            actionType: 'query',
            parameters: {
              entity: plugin.category,
              filters: config.filters || {},
            },
          },
        },
        {
          id: 'apply-rules',
          name: 'Apply Business Rules',
          type: 'condition',
          config: {
            expression: '{{steps.evaluate-rules.output.length > 0}}',
            trueBranch: ['execute-action'],
            falseBranch: [],
          },
        },
        {
          id: 'execute-action',
          name: 'Execute Action',
          type: 'action',
          config: {
            actionType: 'bulkUpdate',
            parameters: {
              entity: plugin.category,
              updates: '{{steps.evaluate-rules.output}}',
            },
          },
        },
      );
      break;

    case 'scheduled_intelligence':
      steps.push(
        {
          id: 'gather-data',
          name: 'Gather Data',
          type: 'action',
          config: {
            actionType: 'query',
            parameters: {
              entity: plugin.category,
              filters: {},
            },
          },
        },
        {
          id: 'analyze',
          name: 'Analyze & Process',
          type: 'transform',
          config: {
            input: '{{steps.gather-data.output}}',
            output: 'analysisResult',
            transformation: 'analyze',
          },
        },
        {
          id: 'notify-stakeholders',
          name: 'Notify Stakeholders',
          type: 'notification',
          config: {
            channel: 'email',
            recipients: [],
            template: `${plugin.id}-notification`,
            data: { result: '{{analysisResult}}' },
          },
        },
      );
      break;

    case 'nlp_text':
      steps.push(
        {
          id: 'extract-text',
          name: 'Extract Text Content',
          type: 'action',
          config: {
            actionType: 'query',
            parameters: { entity: plugin.category },
          },
        },
        {
          id: 'analyze-text',
          name: 'AI Text Analysis',
          type: 'transform',
          config: {
            input: '{{steps.extract-text.output}}',
            output: 'nlpResult',
            transformation: 'nlpAnalyze',
          },
        },
        {
          id: 'act-on-results',
          name: 'Act on Results',
          type: 'action',
          config: {
            actionType: 'updateEntity',
            parameters: {
              entity: plugin.category,
              data: '{{nlpResult}}',
            },
          },
        },
      );
      break;

    case 'predictive_analytics':
      steps.push(
        {
          id: 'collect-features',
          name: 'Collect Feature Data',
          type: 'action',
          config: {
            actionType: 'query',
            parameters: { entity: plugin.category },
          },
        },
        {
          id: 'run-prediction',
          name: 'Run Prediction Model',
          type: 'transform',
          config: {
            input: '{{steps.collect-features.output}}',
            output: 'predictions',
            transformation: 'predict',
          },
        },
        {
          id: 'alert-on-threshold',
          name: 'Alert on Threshold',
          type: 'condition',
          config: {
            expression: '{{predictions.score > threshold}}',
            trueBranch: ['send-alert'],
            falseBranch: [],
          },
        },
        {
          id: 'send-alert',
          name: 'Send Alert',
          type: 'notification',
          config: {
            channel: 'email',
            recipients: [],
            template: `${plugin.id}-alert`,
            data: { predictions: '{{predictions}}' },
          },
        },
      );
      break;

    case 'matching_optimization':
      steps.push(
        {
          id: 'load-candidates',
          name: 'Load Candidates',
          type: 'action',
          config: {
            actionType: 'query',
            parameters: { entity: plugin.category },
          },
        },
        {
          id: 'run-matching',
          name: 'Run Matching Algorithm',
          type: 'transform',
          config: {
            input: '{{steps.load-candidates.output}}',
            output: 'matches',
            transformation: 'match',
          },
        },
        {
          id: 'apply-matches',
          name: 'Apply Best Matches',
          type: 'action',
          config: {
            actionType: 'bulkUpdate',
            parameters: {
              entity: plugin.category,
              updates: '{{matches}}',
            },
          },
        },
      );
      break;

    case 'guided_sequence':
      steps.push(
        {
          id: 'initialize-sequence',
          name: 'Initialize Sequence',
          type: 'action',
          config: {
            actionType: 'createEntity',
            parameters: {
              entity: 'workflow_sequences',
              data: { pluginId: plugin.id, status: 'active' },
            },
          },
        },
        {
          id: 'execute-first-step',
          name: 'Execute First Step',
          type: 'notification',
          config: {
            channel: 'email',
            recipients: [],
            template: `${plugin.id}-step-1`,
            data: {},
          },
        },
      );
      break;

    case 'template_generation':
      steps.push(
        {
          id: 'gather-template-data',
          name: 'Gather Template Data',
          type: 'action',
          config: {
            actionType: 'query',
            parameters: { entity: plugin.category },
          },
        },
        {
          id: 'generate-document',
          name: 'Generate Document',
          type: 'action',
          config: {
            actionType: 'generateDocument',
            parameters: {
              template: plugin.id,
              data: '{{steps.gather-template-data.output}}',
            },
          },
        },
      );
      break;

    case 'content_generation':
      steps.push(
        {
          id: 'gather-context',
          name: 'Gather Context',
          type: 'action',
          config: {
            actionType: 'query',
            parameters: { entity: plugin.category },
          },
        },
        {
          id: 'generate-content',
          name: 'AI Content Generation',
          type: 'transform',
          config: {
            input: '{{steps.gather-context.output}}',
            output: 'generatedContent',
            transformation: 'generateContent',
          },
        },
        {
          id: 'review-content',
          name: 'Submit for Review',
          type: 'approval',
          config: {
            approvers: [],
            requiredApprovals: 1,
            timeout: 86400,
          },
        },
      );
      break;

    case 'anomaly_detection':
      steps.push(
        {
          id: 'collect-metrics',
          name: 'Collect Metrics',
          type: 'action',
          config: {
            actionType: 'query',
            parameters: { entity: plugin.category },
          },
        },
        {
          id: 'detect-anomalies',
          name: 'Detect Anomalies',
          type: 'transform',
          config: {
            input: '{{steps.collect-metrics.output}}',
            output: 'anomalies',
            transformation: 'detectAnomalies',
          },
        },
        {
          id: 'alert-anomalies',
          name: 'Alert on Anomalies',
          type: 'condition',
          config: {
            expression: '{{anomalies.length > 0}}',
            trueBranch: ['send-anomaly-alert'],
            falseBranch: [],
          },
        },
        {
          id: 'send-anomaly-alert',
          name: 'Send Anomaly Alert',
          type: 'notification',
          config: {
            channel: 'email',
            recipients: [],
            template: `${plugin.id}-anomaly`,
            data: { anomalies: '{{anomalies}}' },
          },
        },
      );
      break;

    case 'simulation':
      steps.push(
        {
          id: 'load-parameters',
          name: 'Load Simulation Parameters',
          type: 'action',
          config: {
            actionType: 'query',
            parameters: { entity: plugin.category },
          },
        },
        {
          id: 'run-simulation',
          name: 'Run Simulation',
          type: 'transform',
          config: {
            input: '{{steps.load-parameters.output}}',
            output: 'simulationResult',
            transformation: 'simulate',
          },
        },
        {
          id: 'report-results',
          name: 'Report Results',
          type: 'notification',
          config: {
            channel: 'email',
            recipients: [],
            template: `${plugin.id}-simulation`,
            data: { result: '{{simulationResult}}' },
          },
        },
      );
      break;
  }

  return steps;
}

// ── Install / Uninstall ──────────────────────────────────────────────────

export async function installPlugin(options: InstallPluginOptions): Promise<InstallResult> {
  const plugin = getPluginById(options.pluginId);
  if (!plugin) {
    return { success: false, error: `Plugin "${options.pluginId}" not found in catalog` };
  }

  const config = { ...plugin.defaultConfig, ...options.config };
  const template = pluginToTemplate(plugin, config);

  try {
    const workflow = await workflowService.createWorkflowFromTemplate(
      template.id,
      {
        ...config,
        __pluginId: plugin.id,
        __installedBy: options.userId,
        __installedAt: new Date().toISOString(),
        __organizationId: options.organizationId,
      },
      options.organizationId,
      options.userId,
    );

    if (!workflow) {
      return { success: false, error: 'Failed to create workflow from template' };
    }

    if (options.activate !== false) {
      await workflowService.activateWorkflow(workflow.id);
    }

    return { success: true, workflowId: workflow.id };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error during plugin installation';
    return { success: false, error: message };
  }
}

export async function uninstallPlugin(workflowId: string): Promise<UninstallResult> {
  try {
    await workflowService.deactivateWorkflow(workflowId);
    await workflowService.deleteWorkflow(workflowId);
    return { success: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error during plugin uninstall';
    return { success: false, error: message };
  }
}

export async function togglePlugin(workflowId: string, active: boolean): Promise<{ success: boolean; error?: string }> {
  try {
    if (active) {
      await workflowService.activateWorkflow(workflowId);
    } else {
      await workflowService.deactivateWorkflow(workflowId);
    }
    return { success: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error toggling plugin';
    return { success: false, error: message };
  }
}

// ── Query Installed Plugins ──────────────────────────────────────────────

export async function getInstalledPlugins(organizationId: string): Promise<InstalledPlugin[]> {
  const result = await workflowService.listWorkflows({}, { page: 1, limit: 500 });
  const installed: InstalledPlugin[] = [];

  for (const wf of result.data) {
    const meta = (wf as Workflow & { metadata?: Record<string, unknown> }).metadata;
    const pluginId = meta?.__pluginId as string | undefined;
    const orgId = meta?.__organizationId as string | undefined;

    if (!pluginId || orgId !== organizationId) continue;

    const plugin = getPluginById(pluginId);
    if (!plugin) continue;

    const metrics = await workflowService.getWorkflowMetrics(wf.id);

    installed.push({
      pluginId,
      workflowId: wf.id,
      name: plugin.name,
      department: plugin.department,
      status: wf.status,
      config: (meta ?? {}) as Record<string, unknown>,
      installedAt: (meta?.__installedAt as string) || '',
      installedBy: (meta?.__installedBy as string) || '',
      lastRunAt: metrics?.lastExecutedAt?.toISOString(),
      runCount: metrics?.totalExecutions || 0,
      successRate: metrics ? (metrics.successfulExecutions / Math.max(metrics.totalExecutions, 1)) * 100 : 0,
    });
  }

  return installed;
}

export async function getInstalledPluginByWorkflowId(workflowId: string): Promise<InstalledPlugin | undefined> {
  const wf = await workflowService.getWorkflow(workflowId);
  if (!wf) return undefined;

  const meta = (wf as Workflow & { metadata?: Record<string, unknown> }).metadata;
  const pluginId = meta?.__pluginId as string | undefined;
  if (!pluginId) return undefined;

  const plugin = getPluginById(pluginId);
  if (!plugin) return undefined;

  const metrics = await workflowService.getWorkflowMetrics(wf.id);

  return {
    pluginId,
    workflowId: wf.id,
    name: plugin.name,
    department: plugin.department,
    status: wf.status,
    config: (meta ?? {}) as Record<string, unknown>,
    installedAt: (meta?.__installedAt as string) || '',
    installedBy: (meta?.__installedBy as string) || '',
    lastRunAt: metrics?.lastExecutedAt?.toISOString(),
    runCount: metrics?.totalExecutions || 0,
    successRate: metrics ? (metrics.successfulExecutions / Math.max(metrics.totalExecutions, 1)) * 100 : 0,
  };
}

// ── Execute Plugin ───────────────────────────────────────────────────────

export async function executePlugin(
  workflowId: string,
  triggerData?: Record<string, unknown>,
): Promise<{ success: boolean; executionId?: string; error?: string }> {
  try {
    const execution = await workflowService.executeWorkflow(workflowId, triggerData);
    return { success: true, executionId: execution?.id };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error executing plugin';
    return { success: false, error: message };
  }
}

// ── Catalog Stats ────────────────────────────────────────────────────────

export function getCatalogStats() {
  const total = ALL_PLUGINS.length;
  const ready = ALL_PLUGINS.filter((p) => p.turnkeyStatus === 'ready').length;
  const needsIntegration = ALL_PLUGINS.filter((p) => p.turnkeyStatus === 'needs_integration').length;
  const customBuild = ALL_PLUGINS.filter((p) => p.turnkeyStatus === 'custom_build').length;

  const departments = new Set(ALL_PLUGINS.map((p) => p.department)).size;
  const aiTypes = new Set(ALL_PLUGINS.map((p) => p.aiAutomationType)).size;

  return { total, ready, needsIntegration, customBuild, departments, aiTypes };
}
