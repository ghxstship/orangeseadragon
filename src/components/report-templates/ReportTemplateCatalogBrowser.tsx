'use client';

import React, { useState, useMemo } from 'react';
import { Search, Filter, BarChart3, ChevronRight, Sparkles } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  ALL_REPORT_TEMPLATES,
  searchReportTemplates,
  getReportsByDepartment,
  getReportsByCategory,
  getReportCatalogStats,
} from '@/lib/report-templates/catalog';
import type { ReportDepartment, ReportCategory, ReportTemplateDefinition } from '@/lib/report-templates/catalog/report-registry';

// ─── Department Config ───────────────────────────────────────────────────────

const DEPARTMENT_LABELS: Record<ReportDepartment, string> = {
  productions: 'Productions',
  finance: 'Finance',
  people: 'People & HR',
  business: 'Business & CRM',
  operations: 'Operations',
  assets: 'Assets',
  compliance: 'Compliance',
  core: 'Core',
  network: 'Network',
  procurement: 'Procurement',
  analytics: 'Analytics & BI',
  support: 'Support',
};

const CATEGORY_LABELS: Record<ReportCategory, string> = {
  financial: 'Financial',
  utilization: 'Utilization',
  sales: 'Sales & CRM',
  project: 'Project',
  people: 'People',
  operations: 'Operations',
  compliance: 'Compliance',
  executive: 'Executive',
  custom: 'Custom',
  production: 'Production',
  asset: 'Asset',
  procurement: 'Procurement',
  support: 'Support',
  network: 'Network',
  marketing: 'Marketing',
};

const READINESS_COLORS: Record<string, string> = {
  ready: 'bg-semantic-success/10 text-semantic-success border-semantic-success/20',
  needs_customization: 'bg-semantic-warning/10 text-semantic-warning border-semantic-warning/20',
  framework_only: 'bg-muted text-muted-foreground border-border',
};

const READINESS_LABELS: Record<string, string> = {
  ready: 'Ready',
  needs_customization: 'Needs Setup',
  framework_only: 'Framework',
};

// ─── Component ───────────────────────────────────────────────────────────────

interface ReportTemplateCatalogBrowserProps {
  onSelectTemplate?: (template: ReportTemplateDefinition) => void;
}

export function ReportTemplateCatalogBrowser({ onSelectTemplate }: ReportTemplateCatalogBrowserProps) {
  const [search, setSearch] = useState('');
  const [selectedDepartment, setSelectedDepartment] = useState<ReportDepartment | 'all'>('all');
  const [selectedCategory, setSelectedCategory] = useState<ReportCategory | 'all'>('all');

  const stats = useMemo(() => getReportCatalogStats(), []);

  const filteredTemplates = useMemo(() => {
    let results = ALL_REPORT_TEMPLATES;

    if (selectedDepartment !== 'all') {
      results = getReportsByDepartment(selectedDepartment);
    }

    if (selectedCategory !== 'all') {
      const catResults = getReportsByCategory(selectedCategory);
      const catIds = new Set(catResults.map((t) => t.id));
      results = results.filter((t) => catIds.has(t.id));
    }

    if (search.trim()) {
      const searchResults = searchReportTemplates(search);
      const searchIds = new Set(searchResults.map((t) => t.id));
      results = results.filter((t) => searchIds.has(t.id));
    }

    return results;
  }, [search, selectedDepartment, selectedCategory]);

  // Group by department for display
  const grouped = useMemo(() => {
    const map = new Map<string, ReportTemplateDefinition[]>();
    for (const t of filteredTemplates) {
      const group = map.get(t.department) ?? [];
      group.push(t);
      map.set(t.department, group);
    }
    return map;
  }, [filteredTemplates]);

  return (
    <div className="flex h-full gap-6">
      {/* Sidebar */}
      <aside className="w-64 shrink-0 space-y-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search reports..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>

        <div className="space-y-1">
          <p className="px-2 text-xs font-medium text-muted-foreground uppercase tracking-wider">Departments</p>
          <ScrollArea className="h-[calc(100vh-20rem)]">
            <button
              onClick={() => setSelectedDepartment('all')}
              className={`flex w-full items-center justify-between rounded-md px-2 py-1.5 text-sm transition-colors ${
                selectedDepartment === 'all'
                  ? 'bg-primary/10 text-primary font-medium'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground'
              }`}
            >
              <span>All Departments</span>
              <Badge variant="secondary" className="text-xs">{stats.total}</Badge>
            </button>
            {(Object.entries(DEPARTMENT_LABELS) as [ReportDepartment, string][]).map(([key, label]) => {
              const count = stats.byDepartment[key] ?? 0;
              if (count === 0) return null;
              return (
                <button
                  key={key}
                  onClick={() => setSelectedDepartment(key)}
                  className={`flex w-full items-center justify-between rounded-md px-2 py-1.5 text-sm transition-colors ${
                    selectedDepartment === key
                      ? 'bg-primary/10 text-primary font-medium'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                  }`}
                >
                  <span>{label}</span>
                  <Badge variant="secondary" className="text-xs">{count}</Badge>
                </button>
              );
            })}
          </ScrollArea>
        </div>

        <div className="space-y-1">
          <p className="px-2 text-xs font-medium text-muted-foreground uppercase tracking-wider">Categories</p>
          <button
            onClick={() => setSelectedCategory('all')}
            className={`flex w-full items-center rounded-md px-2 py-1.5 text-sm transition-colors ${
              selectedCategory === 'all'
                ? 'bg-primary/10 text-primary font-medium'
                : 'text-muted-foreground hover:bg-muted hover:text-foreground'
            }`}
          >
            All Categories
          </button>
          {(Object.entries(CATEGORY_LABELS) as [ReportCategory, string][]).map(([key, label]) => {
            const count = stats.byCategory[key] ?? 0;
            if (count === 0) return null;
            return (
              <button
                key={key}
                onClick={() => setSelectedCategory(key)}
                className={`flex w-full items-center justify-between rounded-md px-2 py-1.5 text-sm transition-colors ${
                  selectedCategory === key
                    ? 'bg-primary/10 text-primary font-medium'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                }`}
              >
                <span>{label}</span>
                <Badge variant="secondary" className="text-xs">{count}</Badge>
              </button>
            );
          })}
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 space-y-6 overflow-auto">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold">
              {selectedDepartment !== 'all'
                ? DEPARTMENT_LABELS[selectedDepartment]
                : 'All Report Templates'}
            </h2>
            <p className="text-sm text-muted-foreground">
              {filteredTemplates.length} template{filteredTemplates.length !== 1 ? 's' : ''}
              {search && ` matching "${search}"`}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm">
              <Filter className="mr-2 h-4 w-4" />
              Filters
            </Button>
          </div>
        </div>

        {filteredTemplates.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <BarChart3 className="h-12 w-12 text-muted-foreground/50" />
              <p className="mt-4 text-sm text-muted-foreground">No templates match your criteria</p>
              <Button
                variant="ghost"
                size="sm"
                className="mt-2"
                onClick={() => { setSearch(''); setSelectedDepartment('all'); setSelectedCategory('all'); }}
              >
                Clear filters
              </Button>
            </CardContent>
          </Card>
        ) : (
          Array.from(grouped.entries()).map(([dept, templates]) => (
            <div key={dept} className="space-y-3">
              <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
                {DEPARTMENT_LABELS[dept as ReportDepartment] ?? dept} ({templates.length})
              </h3>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {templates.map((template) => (
                  <Card
                    key={template.id}
                    className="cursor-pointer transition-colors hover:border-primary/50"
                    onClick={() => onSelectTemplate?.(template)}
                  >
                    <CardHeader className="pb-2">
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-2">
                          <BarChart3 className="h-4 w-4 text-primary" />
                          <CardTitle className="text-sm">{template.name}</CardTitle>
                        </div>
                        <ChevronRight className="h-4 w-4 text-muted-foreground" />
                      </div>
                      <CardDescription className="text-xs line-clamp-2">
                        {template.description}
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="pt-0">
                      <div className="flex flex-wrap gap-1">
                        <Badge variant="outline" className="text-[10px]">
                          {CATEGORY_LABELS[template.category] ?? template.category}
                        </Badge>
                        <Badge
                          variant="outline"
                          className={`text-[10px] ${READINESS_COLORS[template.readinessStatus] ?? ''}`}
                        >
                          {template.readinessStatus === 'framework_only' && (
                            <Sparkles className="mr-1 h-3 w-3" />
                          )}
                          {READINESS_LABELS[template.readinessStatus] ?? template.readinessStatus}
                        </Badge>
                        <Badge variant="secondary" className="text-[10px]">
                          {template.chartType}
                        </Badge>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          ))
        )}
      </main>
    </div>
  );
}
