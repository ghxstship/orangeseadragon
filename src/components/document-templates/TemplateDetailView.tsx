'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  ArrowLeft, FileText, FileDown, Settings2, Eye, Lock,
  Briefcase, DollarSign, Users, Clapperboard, Settings, Package,
  BarChart3, Layers, Globe, ShoppingCart, Shield, Headphones,
} from 'lucide-react';
import { useDocumentTemplate } from '@/hooks/data/use-document-templates';
import { DocumentGenerator } from './DocumentGenerator';
import {
  TEMPLATE_DEPARTMENTS,
  CATEGORY_LABELS,
  READINESS_LABELS,
  type TemplateDepartment,
} from '@/lib/document-templates/catalog/template-registry';

const DEPT_ICONS: Record<TemplateDepartment, React.ElementType> = {
  business: Briefcase, finance: DollarSign, people: Users,
  productions: Clapperboard, operations: Settings, assets: Package,
  analytics: BarChart3, core: Layers, network: Globe,
  procurement: ShoppingCart, compliance: Shield, support: Headphones,
};

export function TemplateDetailView({ templateId }: { templateId: string }) {
  const router = useRouter();
  const { data: template, isLoading } = useDocumentTemplate(templateId);

  if (isLoading) {
    return (
      <div className="container max-w-4xl py-6 space-y-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-64 w-full" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  if (!template) {
    return (
      <div className="container max-w-4xl py-6">
        <p className="text-muted-foreground">Template not found.</p>
        <Button variant="ghost" className="mt-4" onClick={() => router.push('/core/documents/templates/catalog')}>
          Back to Catalog
        </Button>
      </div>
    );
  }

  const DeptIcon = DEPT_ICONS[template.department] || FileText;
  const dept = TEMPLATE_DEPARTMENTS.find((d) => d.id === template.department);
  const readiness = READINESS_LABELS[template.readinessStatus];

  return (
    <div className="container max-w-4xl py-6 space-y-6">
      {/* Back nav */}
      <Button
        variant="ghost"
        size="sm"
        className="gap-1.5 -ml-2"
        onClick={() => router.push('/core/documents/templates/catalog')}
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Catalog
      </Button>

      {/* Header */}
      <div className="flex items-start gap-4">
        <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${dept?.color ?? 'bg-muted'} text-white`}>
          <DeptIcon className="h-6 w-6" />
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold">{template.name}</h1>
            <Badge variant="outline" className={`text-[10px] ${readiness.color}`}>
              {readiness.label}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground mt-1 capitalize">
            {template.department} &middot; {template.team}
          </p>
          <div className="flex items-center gap-1.5 mt-2 flex-wrap">
            <Badge variant="secondary" className="text-[10px]">
              #{template.catalogNumber}
            </Badge>
            <Badge variant="secondary" className="text-[10px]">
              {CATEGORY_LABELS[template.category]}
            </Badge>
            {template.outputFormats.map((f) => (
              <Badge key={f} variant="outline" className="text-[10px] uppercase">
                {f}
              </Badge>
            ))}
            <Badge variant="outline" className="text-[10px]">
              ~{template.estimatedPages} {template.estimatedPages === 1 ? 'page' : 'pages'}
            </Badge>
          </div>
        </div>
      </div>

      <Separator />

      {/* Tabs */}
      <Tabs defaultValue="generate" className="space-y-6">
        <TabsList>
          <TabsTrigger value="generate" className="gap-1.5 text-xs">
            <FileDown className="h-3.5 w-3.5" />
            Generate
          </TabsTrigger>
          <TabsTrigger value="details" className="gap-1.5 text-xs">
            <Eye className="h-3.5 w-3.5" />
            Details
          </TabsTrigger>
          <TabsTrigger value="customize" className="gap-1.5 text-xs">
            <Settings2 className="h-3.5 w-3.5" />
            Customize
          </TabsTrigger>
        </TabsList>

        {/* Generate Tab */}
        <TabsContent value="generate">
          <DocumentGenerator template={template} />
        </TabsContent>

        {/* Details Tab */}
        <TabsContent value="details" className="space-y-6">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm">About this Template</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground leading-relaxed">
                {template.longDescription || template.description}
              </p>
            </CardContent>
          </Card>

          {/* Content Schema */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm">Document Sections</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {template.contentSchema.sections.map((section) => (
                  <div key={section.key} className="flex items-center justify-between py-2 border-b last:border-0">
                    <div className="flex items-center gap-2">
                      <FileText className="h-3.5 w-3.5 text-muted-foreground" />
                      <span className="text-sm">{section.label}</span>
                      {section.lockable && <Lock className="h-3 w-3 text-muted-foreground/50" />}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Badge variant="outline" className="text-[10px]">{section.contentType}</Badge>
                      {section.required && <Badge variant="secondary" className="text-[10px]">Required</Badge>}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Variables */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm">Variables ({template.contentSchema.variables.length})</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {template.contentSchema.variables.map((v) => (
                  <div key={v.key} className="flex items-center justify-between py-2 border-b last:border-0">
                    <div>
                      <span className="text-sm">{v.label}</span>
                      {v.description && (
                        <p className="text-[10px] text-muted-foreground">{v.description}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Badge variant="outline" className="text-[10px]">{v.type}</Badge>
                      {v.required && <Badge variant="secondary" className="text-[10px]">Required</Badge>}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Tags & Entity Bindings */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm">Tags</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-1.5">
                  {template.tags.map((tag) => (
                    <Badge key={tag} variant="secondary" className="text-[10px]">{tag}</Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm">Entity Bindings</CardTitle>
              </CardHeader>
              <CardContent>
                {template.entityBindings.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {template.entityBindings.map((e) => (
                      <Badge key={e} variant="outline" className="text-[10px]">{e}</Badge>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground">No entity bindings — standalone template</p>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Customize Tab */}
        <TabsContent value="customize">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center gap-1.5">
                <Settings2 className="h-3.5 w-3.5" />
                Template Customization
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Customize this template at your organization, department, team, or individual level.
                Changes cascade down — organization-level customizations apply to all teams unless overridden.
              </p>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {(['organization', 'department', 'team', 'individual'] as const).map((scope) => (
                  <Card key={scope} className="cursor-pointer hover:border-primary/30 transition-colors">
                    <CardContent className="p-4 text-center">
                      <p className="text-sm font-medium capitalize">{scope}</p>
                      <p className="text-[10px] text-muted-foreground mt-1">
                        {scope === 'organization' && 'Applies to all users'}
                        {scope === 'department' && 'Department-wide defaults'}
                        {scope === 'team' && 'Team-specific overrides'}
                        {scope === 'individual' && 'Your personal version'}
                      </p>
                    </CardContent>
                  </Card>
                ))}
              </div>
              <p className="text-[10px] text-muted-foreground italic">
                Full customization editor coming in a future update.
              </p>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
