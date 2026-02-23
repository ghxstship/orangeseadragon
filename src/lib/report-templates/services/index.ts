export { executeReport, aggregateResults } from './report-renderer';
export type { ReportExecutionParams, ReportExecutionResult } from './report-renderer';

export {
  customizeTemplate,
  resolveTemplate,
  generateReport,
  getReportOutputs,
  archiveOutput,
} from './report-bridge';
export type {
  CustomizeTemplateParams,
  ResolveTemplateParams,
  GenerateReportParams,
} from './report-bridge';
