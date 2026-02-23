'use client';

import React, { useState } from 'react';
import { ReportTemplateCatalogBrowser } from '@/components/report-templates/ReportTemplateCatalogBrowser';
import { ReportTemplateDetailView } from '@/components/report-templates/ReportTemplateDetailView';
import type { ReportTemplateDefinition } from '@/lib/report-templates/catalog/report-registry';

export default function ReportTemplateCatalogPage() {
  const [selectedTemplate, setSelectedTemplate] = useState<ReportTemplateDefinition | null>(null);

  if (selectedTemplate) {
    return (
      <div className="container mx-auto py-6">
        <ReportTemplateDetailView
          template={selectedTemplate}
          onBack={() => setSelectedTemplate(null)}
        />
      </div>
    );
  }

  return (
    <div className="container mx-auto py-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">Report Template Library</h1>
        <p className="text-muted-foreground">
          Browse, customize, and generate reports from our catalog of templates
        </p>
      </div>
      <ReportTemplateCatalogBrowser onSelectTemplate={setSelectedTemplate} />
    </div>
  );
}
