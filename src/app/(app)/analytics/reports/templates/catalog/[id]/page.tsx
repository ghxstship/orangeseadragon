'use client';

import React from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ReportTemplateDetailView } from '@/components/report-templates/ReportTemplateDetailView';
import { useReportTemplateDetail } from '@/hooks/data/use-report-templates';

export default function ReportTemplateDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;
  const { data: template, isLoading, error } = useReportTemplateDetail(id);

  if (isLoading) {
    return (
      <div className="container mx-auto py-6">
        <div className="flex items-center justify-center py-24">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        </div>
      </div>
    );
  }

  if (error || !template) {
    return (
      <div className="container mx-auto py-6">
        <div className="flex flex-col items-center justify-center py-24">
          <p className="text-muted-foreground">Report template not found</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-6">
      <ReportTemplateDetailView
        template={template}
        onBack={() => router.push('/analytics/reports/templates/catalog')}
      />
    </div>
  );
}
