'use client';

import { useParams } from 'next/navigation';
import { TemplateDetailView } from '@/components/document-templates/TemplateDetailView';

export default function TemplateDetailPage() {
  const { id } = useParams<{ id: string }>();
  return <TemplateDetailView templateId={id} />;
}
