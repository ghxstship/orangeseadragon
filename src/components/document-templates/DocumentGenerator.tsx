'use client';

import * as React from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Loader2, FileDown, Eye, CheckCircle, AlertTriangle } from 'lucide-react';
import { useGenerateDocument, type GenerateDocumentInput } from '@/hooks/data/use-document-templates';
import type { DocumentTemplateDefinition } from '@/lib/document-templates/catalog/template-registry';

interface DocumentGeneratorProps {
  template: DocumentTemplateDefinition;
  entityType?: string;
  entityId?: string;
  onGenerated?: (outputId: string, html: string) => void;
}

export function DocumentGenerator({ template, entityType, entityId, onGenerated }: DocumentGeneratorProps) {
  const generateMutation = useGenerateDocument();
  const [variables, setVariables] = React.useState<Record<string, unknown>>({});
  const [title, setTitle] = React.useState(template.name);
  const [outputFormat, setOutputFormat] = React.useState<string>(template.outputFormats[0] ?? 'pdf');
  const [previewHtml, setPreviewHtml] = React.useState<string | null>(null);
  const [showPreview, setShowPreview] = React.useState(false);

  // Initialize variables with defaults
  React.useEffect(() => {
    const defaults: Record<string, unknown> = {};
    for (const v of template.contentSchema.variables) {
      defaults[v.key] = v.default ?? '';
    }
    setVariables(defaults);
  }, [template]);

  const handleGenerate = async () => {
    const input: GenerateDocumentInput = {
      definitionId: template.id,
      entityType,
      entityId,
      title,
      variableOverrides: variables,
      outputFormat,
    };

    try {
      const result = await generateMutation.mutateAsync(input);
      if (result.data?.html) {
        setPreviewHtml(result.data.html);
        setShowPreview(true);
      }
      if (result.data?.outputId) {
        onGenerated?.(result.data.outputId, result.data.html ?? '');
      }
    } catch {
      // Error handled by mutation state
    }
  };

  return (
    <div className="space-y-6">
      {/* Document Title */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm">Document Details</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <Label className="text-sm">Document Title</Label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="h-9"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-sm">Output Format</Label>
            <Select value={outputFormat} onValueChange={setOutputFormat}>
              <SelectTrigger className="h-9">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {template.outputFormats.map((f) => (
                  <SelectItem key={f} value={f} className="uppercase">
                    {f}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {entityType && (
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Badge variant="outline" className="text-[10px]">
                {entityType}
              </Badge>
              {entityId && <span className="font-mono">{entityId.slice(0, 8)}…</span>}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Variables */}
      {template.contentSchema.variables.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm">Template Variables</CardTitle>
            <p className="text-[10px] text-muted-foreground">
              {entityType
                ? 'Variables will be auto-populated from entity data. Override below if needed.'
                : 'Fill in the template variables below.'}
            </p>
          </CardHeader>
          <CardContent className="space-y-4">
            {template.contentSchema.variables.map((v) => (
              <div key={v.key} className="space-y-1.5">
                <Label className="text-sm">
                  {v.label}
                  {v.required && <span className="text-destructive ml-0.5">*</span>}
                </Label>
                {v.description && (
                  <p className="text-[10px] text-muted-foreground">{v.description}</p>
                )}
                {v.type === 'select' && v.options ? (
                  <Select
                    value={String(variables[v.key] ?? '')}
                    onValueChange={(val) => setVariables((prev) => ({ ...prev, [v.key]: val }))}
                  >
                    <SelectTrigger className="h-8 text-xs">
                      <SelectValue placeholder={`Select ${v.label}`} />
                    </SelectTrigger>
                    <SelectContent>
                      {v.options.map((opt) => (
                        <SelectItem key={opt.value} value={opt.value} className="text-xs">
                          {opt.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : v.type === 'boolean' ? (
                  <Select
                    value={String(variables[v.key] ?? 'false')}
                    onValueChange={(val) => setVariables((prev) => ({ ...prev, [v.key]: val === 'true' }))}
                  >
                    <SelectTrigger className="h-8 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="true" className="text-xs">Yes</SelectItem>
                      <SelectItem value="false" className="text-xs">No</SelectItem>
                    </SelectContent>
                  </Select>
                ) : (
                  <Input
                    type={v.type === 'number' || v.type === 'currency' ? 'number' : v.type === 'date' ? 'date' : 'text'}
                    value={String(variables[v.key] ?? '')}
                    placeholder={v.label}
                    className="h-8 text-xs"
                    onChange={(e) => {
                      const val = v.type === 'number' || v.type === 'currency'
                        ? Number(e.target.value)
                        : e.target.value;
                      setVariables((prev) => ({ ...prev, [v.key]: val }));
                    }}
                  />
                )}
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Approval info */}
      {template.approvalConfig.required && (
        <div className="flex items-center gap-2 p-3 rounded-md bg-amber-500/10 text-xs">
          <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
          <div>
            <p className="font-medium text-amber-700 dark:text-amber-400">Approval Required</p>
            <p className="text-muted-foreground mt-0.5">
              This document requires approval from: {template.approvalConfig.approverRoles.join(', ')}
            </p>
          </div>
        </div>
      )}

      {/* Error display */}
      {generateMutation.isError && (
        <div className="p-3 rounded-md bg-destructive/10 text-xs text-destructive">
          {generateMutation.error.message}
        </div>
      )}

      {/* Success display */}
      {generateMutation.isSuccess && (
        <div className="flex items-center gap-2 p-3 rounded-md bg-emerald-500/10 text-xs">
          <CheckCircle className="h-4 w-4 text-emerald-600 shrink-0" />
          <p className="text-emerald-700 dark:text-emerald-400 font-medium">
            Document generated successfully
          </p>
        </div>
      )}

      <Separator />

      {/* Actions */}
      <div className="flex items-center gap-3">
        <Button
          onClick={handleGenerate}
          disabled={generateMutation.isPending}
          className="gap-1.5"
        >
          {generateMutation.isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <FileDown className="h-4 w-4" />
          )}
          Generate Document
        </Button>
        {previewHtml && (
          <Button
            variant="outline"
            className="gap-1.5"
            onClick={() => setShowPreview(!showPreview)}
          >
            <Eye className="h-4 w-4" />
            {showPreview ? 'Hide Preview' : 'Show Preview'}
          </Button>
        )}
      </div>

      {/* Preview */}
      {showPreview && previewHtml && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm">Document Preview</CardTitle>
          </CardHeader>
          <CardContent>
            <div
              className="border rounded-md p-6 bg-white dark:bg-zinc-950 max-h-[600px] overflow-y-auto"
              dangerouslySetInnerHTML={{ __html: previewHtml }}
            />
          </CardContent>
        </Card>
      )}
    </div>
  );
}
