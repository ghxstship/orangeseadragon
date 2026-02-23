/**
 * Plugin Catalog Templates
 *
 * Generates WorkflowTemplate objects from all 140 catalog plugins.
 * Lazy-loaded by the main template loader to avoid bundling overhead.
 */

import type { WorkflowTemplate, WorkflowTrigger } from '@/lib/workflow-engine/types';
import { ALL_PLUGINS } from './index';
import type { WorkflowPlugin } from './plugin-registry';

function buildTrigger(plugin: WorkflowPlugin): WorkflowTrigger {
  switch (plugin.triggerType) {
    case 'schedule':
      return {
        type: 'schedule',
        config: { cron: plugin.triggerCron || '0 9 * * *', timezone: 'UTC' },
      };
    case 'event':
      return {
        type: 'event',
        config: { eventType: plugin.triggerEvent || '' },
      };
    case 'webhook':
      return {
        type: 'webhook',
        config: { path: `/api/webhooks/plugins/${plugin.id}`, method: 'POST' },
      };
    case 'condition':
      return { type: 'condition', config: {} };
    case 'manual':
    default:
      return { type: 'manual', config: {} };
  }
}

function buildSteps(plugin: WorkflowPlugin): WorkflowTemplate['workflow']['steps'] {
  switch (plugin.aiAutomationType) {
    case 'rule_based':
      return [
        { id: 'evaluate', name: 'Evaluate Rules', type: 'action', config: { actionType: 'query', parameters: { entity: plugin.category } } },
        { id: 'apply', name: 'Apply Rules', type: 'condition', config: { expression: '{{steps.evaluate.output.length > 0}}', trueBranch: ['execute'], falseBranch: [] } },
        { id: 'execute', name: 'Execute', type: 'action', config: { actionType: 'bulkUpdate', parameters: { entity: plugin.category } } },
      ];
    case 'scheduled_intelligence':
      return [
        { id: 'gather', name: 'Gather Data', type: 'action', config: { actionType: 'query', parameters: { entity: plugin.category } } },
        { id: 'analyze', name: 'Analyze', type: 'transform', config: { input: '{{steps.gather.output}}', output: 'result', transformation: 'analyze' } },
        { id: 'notify', name: 'Notify', type: 'notification', config: { channel: 'email', recipients: [], template: `${plugin.id}-notification`, data: {} } },
      ];
    case 'nlp_text':
      return [
        { id: 'extract', name: 'Extract Text', type: 'action', config: { actionType: 'query', parameters: { entity: plugin.category } } },
        { id: 'analyze', name: 'AI Analysis', type: 'transform', config: { input: '{{steps.extract.output}}', output: 'nlpResult', transformation: 'nlpAnalyze' } },
        { id: 'act', name: 'Act on Results', type: 'action', config: { actionType: 'updateEntity', parameters: { entity: plugin.category } } },
      ];
    case 'predictive_analytics':
      return [
        { id: 'collect', name: 'Collect Features', type: 'action', config: { actionType: 'query', parameters: { entity: plugin.category } } },
        { id: 'predict', name: 'Run Prediction', type: 'transform', config: { input: '{{steps.collect.output}}', output: 'predictions', transformation: 'predict' } },
        { id: 'alert', name: 'Alert', type: 'notification', config: { channel: 'email', recipients: [], template: `${plugin.id}-alert`, data: {} } },
      ];
    case 'matching_optimization':
      return [
        { id: 'load', name: 'Load Candidates', type: 'action', config: { actionType: 'query', parameters: { entity: plugin.category } } },
        { id: 'match', name: 'Run Matching', type: 'transform', config: { input: '{{steps.load.output}}', output: 'matches', transformation: 'match' } },
        { id: 'apply', name: 'Apply Matches', type: 'action', config: { actionType: 'bulkUpdate', parameters: { entity: plugin.category } } },
      ];
    case 'guided_sequence':
      return [
        { id: 'init', name: 'Initialize Sequence', type: 'action', config: { actionType: 'createEntity', parameters: { entity: 'workflow_sequences', data: { pluginId: plugin.id } } } },
        { id: 'step1', name: 'First Step', type: 'notification', config: { channel: 'email', recipients: [], template: `${plugin.id}-step-1`, data: {} } },
      ];
    case 'template_generation':
      return [
        { id: 'gather', name: 'Gather Data', type: 'action', config: { actionType: 'query', parameters: { entity: plugin.category } } },
        { id: 'generate', name: 'Generate Document', type: 'action', config: { actionType: 'generateDocument', parameters: { template: plugin.id } } },
      ];
    case 'content_generation':
      return [
        { id: 'context', name: 'Gather Context', type: 'action', config: { actionType: 'query', parameters: { entity: plugin.category } } },
        { id: 'generate', name: 'Generate Content', type: 'transform', config: { input: '{{steps.context.output}}', output: 'content', transformation: 'generateContent' } },
        { id: 'review', name: 'Submit for Review', type: 'action', config: { actionType: 'createApproval', parameters: { requiredApprovals: 1 } } },
      ];
    case 'anomaly_detection':
      return [
        { id: 'collect', name: 'Collect Metrics', type: 'action', config: { actionType: 'query', parameters: { entity: plugin.category } } },
        { id: 'detect', name: 'Detect Anomalies', type: 'transform', config: { input: '{{steps.collect.output}}', output: 'anomalies', transformation: 'detectAnomalies' } },
        { id: 'alert', name: 'Alert', type: 'condition', config: { expression: '{{anomalies.length > 0}}', trueBranch: ['notify'], falseBranch: [] } },
        { id: 'notify', name: 'Send Alert', type: 'notification', config: { channel: 'email', recipients: [], template: `${plugin.id}-anomaly`, data: {} } },
      ];
    case 'simulation':
      return [
        { id: 'params', name: 'Load Parameters', type: 'action', config: { actionType: 'query', parameters: { entity: plugin.category } } },
        { id: 'simulate', name: 'Run Simulation', type: 'transform', config: { input: '{{steps.params.output}}', output: 'result', transformation: 'simulate' } },
        { id: 'report', name: 'Report Results', type: 'notification', config: { channel: 'email', recipients: [], template: `${plugin.id}-simulation`, data: {} } },
      ];
    default:
      return [
        { id: 'execute', name: 'Execute', type: 'action', config: { actionType: 'query', parameters: { entity: plugin.category } } },
      ];
  }
}

function pluginToTemplate(plugin: WorkflowPlugin): WorkflowTemplate {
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
      trigger: buildTrigger(plugin),
      steps: buildSteps(plugin),
    },
    variables: plugin.configSchema.map((field) => ({
      name: field.key,
      type: field.type === 'number' ? 'number' : field.type === 'boolean' ? 'boolean' : 'string',
      description: field.description || field.label,
      required: field.required,
      default: field.default,
    })),
  };
}

export const pluginCatalogTemplates: WorkflowTemplate[] = ALL_PLUGINS.map(pluginToTemplate);
