'use client';

import React, { useState } from 'react';
import {
  BarChart3,
  Calendar,
  Download,
  Play,
  Settings,
  ArrowLeft,
  Clock,
  Layers,
  Target,
  FileText,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import { useGenerateReport, useReportOutputs } from '@/hooks/data/use-report-templates';
import type { ReportTemplateDefinition } from '@/lib/report-templates/catalog/report-registry';

// ─── Props ───────────────────────────────────────────────────────────────────

interface ReportTemplateDetailViewProps {
  template: ReportTemplateDefinition;
  onBack?: () => void;
}

// ─── Component ───────────────────────────────────────────────────────────────

export function ReportTemplateDetailView({ template, onBack }: ReportTemplateDetailViewProps) {
  const [activeTab, setActiveTab] = useState('overview');
  const generateMutation = useGenerateReport();
  const { data: outputsData } = useReportOutputs(template.id);
  const outputs = outputsData?.outputs ?? [];

  const handleGenerate = () => {
    generateMutation.mutate({ templateId: template.id });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="space-y-1">
          {onBack && (
            <Button variant="ghost" size="sm" onClick={onBack} className="mb-2 -ml-2">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to catalog
            </Button>
          )}
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
              <BarChart3 className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h1 className="text-xl font-semibold">{template.name}</h1>
              <p className="text-sm text-muted-foreground">{template.description}</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 pt-2">
            <Badge variant="outline">{template.department}</Badge>
            <Badge variant="outline">{template.team}</Badge>
            <Badge variant="outline">{template.category}</Badge>
            <Badge variant="secondary">{template.chartType}</Badge>
            {template.tags.slice(0, 4).map((tag) => (
              <Badge key={tag} variant="secondary" className="text-xs">{tag}</Badge>
            ))}
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm">
            <Settings className="mr-2 h-4 w-4" />
            Customize
          </Button>
          <Button
            size="sm"
            onClick={handleGenerate}
            disabled={generateMutation.isPending}
          >
            <Play className="mr-2 h-4 w-4" />
            {generateMutation.isPending ? 'Generating...' : 'Generate Report'}
          </Button>
        </div>
      </div>

      <Separator />

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="metrics">Metrics & Dimensions</TabsTrigger>
          <TabsTrigger value="outputs">
            Outputs
            {outputs.length > 0 && (
              <Badge variant="secondary" className="ml-2 text-xs">{outputs.length}</Badge>
            )}
          </TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="pb-2">
                <CardDescription className="flex items-center gap-1">
                  <BarChart3 className="h-3 w-3" />
                  Chart Type
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-lg font-semibold capitalize">{template.chartType}</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardDescription className="flex items-center gap-1">
                  <Calendar className="h-3 w-3" />
                  Default Period
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-lg font-semibold capitalize">{template.defaultPeriod.replace('_', ' ')}</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardDescription className="flex items-center gap-1">
                  <Layers className="h-3 w-3" />
                  Data Source
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-lg font-semibold">{template.dataSource}</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardDescription className="flex items-center gap-1">
                  <Download className="h-3 w-3" />
                  Export Formats
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-lg font-semibold uppercase">
                  {template.outputFormats.join(', ')}
                </p>
              </CardContent>
            </Card>
          </div>

          {template.longDescription && (
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Description</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">{template.longDescription}</p>
              </CardContent>
            </Card>
          )}

          {template.entityBindings && template.entityBindings.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Entity Bindings</CardTitle>
                <CardDescription>Entities this report can be generated from</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {template.entityBindings.map((binding) => (
                    <Badge key={binding} variant="outline">{binding}</Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {template.industryRelevance.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Industry Relevance</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {template.industryRelevance.map((industry) => (
                    <Badge key={industry} variant="secondary" className="capitalize">{industry}</Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Metrics Tab */}
        <TabsContent value="metrics" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm flex items-center gap-2">
                <Target className="h-4 w-4" />
                Metrics ({template.metrics.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {template.metrics.length === 0 ? (
                <p className="text-sm text-muted-foreground">No metrics defined (custom report)</p>
              ) : (
                <div className="space-y-3">
                  {template.metrics.map((metric) => (
                    <div key={metric.key} className="flex items-center justify-between rounded-md border p-3">
                      <div>
                        <p className="text-sm font-medium">{metric.label}</p>
                        <p className="text-xs text-muted-foreground">
                          {metric.aggregation}({metric.field})
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <Badge variant="secondary" className="text-xs">{metric.aggregation}</Badge>
                        {metric.format && (
                          <Badge variant="outline" className="text-xs">{metric.format}</Badge>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm flex items-center gap-2">
                <Layers className="h-4 w-4" />
                Dimensions ({template.dimensions.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {template.dimensions.length === 0 ? (
                <p className="text-sm text-muted-foreground">No dimensions defined</p>
              ) : (
                <div className="space-y-3">
                  {template.dimensions.map((dim) => (
                    <div key={dim.key} className="flex items-center justify-between rounded-md border p-3">
                      <div>
                        <p className="text-sm font-medium">{dim.label}</p>
                        <p className="text-xs text-muted-foreground">{dim.field}</p>
                      </div>
                      <div className="flex gap-2">
                        {dim.groupBy && <Badge variant="secondary" className="text-xs">Group By</Badge>}
                        {dim.sortDirection && (
                          <Badge variant="outline" className="text-xs">{dim.sortDirection}</Badge>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {template.filters && template.filters.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Default Filters ({template.filters.length})</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {template.filters.map((filter, i) => (
                    <div key={i} className="flex items-center gap-2 text-sm">
                      <Badge variant="outline" className="text-xs">{filter.field}</Badge>
                      <span className="text-muted-foreground">{filter.operator}</span>
                      <Badge variant="secondary" className="text-xs">
                        {Array.isArray(filter.value) ? filter.value.join(', ') : String(filter.value)}
                      </Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {template.targets && template.targets.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Targets</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {template.targets.map((target, i) => (
                    <div key={i} className="flex items-center justify-between rounded-md border p-3">
                      <span className="text-sm font-medium">{target.label ?? target.metricKey}</span>
                      <Badge variant="outline">{target.value}</Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Outputs Tab */}
        <TabsContent value="outputs" className="space-y-4">
          {outputs.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <FileText className="h-12 w-12 text-muted-foreground/50" />
                <p className="mt-4 text-sm text-muted-foreground">No outputs generated yet</p>
                <Button size="sm" className="mt-4" onClick={handleGenerate} disabled={generateMutation.isPending}>
                  <Play className="mr-2 h-4 w-4" />
                  Generate First Report
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {outputs.map((output) => (
                <Card key={output.id}>
                  <CardContent className="flex items-center justify-between py-4">
                    <div className="flex items-center gap-3">
                      <FileText className="h-5 w-5 text-muted-foreground" />
                      <div>
                        <p className="text-sm font-medium">
                          Generated {new Date(output.generatedAt).toLocaleDateString()}
                        </p>
                        <p className="text-xs text-muted-foreground flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {output.metadata?.executionMs ?? 0}ms
                          {output.metadata?.rowCount !== undefined && (
                            <span className="ml-2">{output.metadata.rowCount} rows</span>
                          )}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={output.status === 'completed' ? 'default' : 'secondary'}>
                        {output.status}
                      </Badge>
                      <Badge variant="outline" className="uppercase text-xs">{output.format}</Badge>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
