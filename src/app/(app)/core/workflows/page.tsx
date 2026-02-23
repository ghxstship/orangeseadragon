'use client';

import { WorkflowCatalogHub } from '@/components/workflows/plugins/WorkflowCatalogHub';

export default function WorkflowsPage() {
  return (
    <div className="container max-w-7xl py-6 space-y-6">
      <WorkflowCatalogHub />
    </div>
  );
}
