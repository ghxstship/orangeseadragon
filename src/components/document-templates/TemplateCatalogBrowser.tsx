'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Search, FileText, Filter, X,
  Briefcase, DollarSign, Users, Clapperboard, Settings, Package,
  BarChart3, Layers, Globe, ShoppingCart, Shield, Headphones,
} from 'lucide-react';
import {
  useDocumentTemplates,
  type UseDocumentTemplatesOptions,
} from '@/hooks/data/use-document-templates';
import {
  TEMPLATE_DEPARTMENTS,
  CATEGORY_LABELS,
  READINESS_LABELS,
  type TemplateDepartment,
  type TemplateCategory,
  type DocumentTemplateDefinition,
} from '@/lib/document-templates/catalog/template-registry';

const DEPT_ICONS: Record<TemplateDepartment, React.ElementType> = {
  business: Briefcase, finance: DollarSign, people: Users,
  productions: Clapperboard, operations: Settings, assets: Package,
  analytics: BarChart3, core: Layers, network: Globe,
  procurement: ShoppingCart, compliance: Shield, support: Headphones,
};

function TemplateCard({ template, onClick }: { template: DocumentTemplateDefinition; onClick: () => void }) {
  const DeptIcon = DEPT_ICONS[template.department] || FileText;
  const readiness = READINESS_LABELS[template.readinessStatus];
  const dept = TEMPLATE_DEPARTMENTS.find((d) => d.id === template.department);

  return (
    <Card
      className="group cursor-pointer hover:shadow-md transition-all duration-200 hover:border-primary/30"
      onClick={onClick}
    >
      <CardContent className="p-4 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${dept?.color ?? 'bg-muted'} text-white`}>
            <DeptIcon className="h-4 w-4" />
          </div>
          <Badge variant="outline" className={`text-[10px] shrink-0 ${readiness.color}`}>
            {readiness.label}
          </Badge>
        </div>

        <div>
          <h3 className="text-sm font-semibold leading-tight group-hover:text-primary transition-colors">
            {template.name}
          </h3>
          <p className="text-[11px] text-muted-foreground mt-1 line-clamp-2">
            {template.description}
          </p>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <Badge variant="secondary" className="text-[10px]">
            {CATEGORY_LABELS[template.category]}
          </Badge>
          <Badge variant="outline" className="text-[10px] capitalize">
            {template.department}
          </Badge>
          {template.outputFormats.map((f) => (
            <Badge key={f} variant="outline" className="text-[10px] uppercase">
              {f}
            </Badge>
          ))}
        </div>

        <div className="flex items-center justify-between text-[10px] text-muted-foreground">
          <span>{template.team}</span>
          <span>~{template.estimatedPages} {template.estimatedPages === 1 ? 'page' : 'pages'}</span>
        </div>
      </CardContent>
    </Card>
  );
}

function DepartmentSidebar({
  selected,
  onSelect,
  counts,
}: {
  selected: TemplateDepartment | null;
  onSelect: (dept: TemplateDepartment | null) => void;
  counts: Record<string, number>;
}) {
  return (
    <div className="space-y-1">
      <button
        className={`w-full flex items-center justify-between px-3 py-2 rounded-md text-sm transition-colors ${
          !selected ? 'bg-primary/10 text-primary font-medium' : 'hover:bg-muted text-muted-foreground'
        }`}
        onClick={() => onSelect(null)}
      >
        <span>All Departments</span>
        <span className="text-[10px]">{Object.values(counts).reduce((a, b) => a + b, 0)}</span>
      </button>
      {TEMPLATE_DEPARTMENTS.map((dept) => {
        const Icon = DEPT_ICONS[dept.id];
        const count = counts[dept.id] ?? 0;
        return (
          <button
            key={dept.id}
            className={`w-full flex items-center justify-between px-3 py-2 rounded-md text-sm transition-colors ${
              selected === dept.id ? 'bg-primary/10 text-primary font-medium' : 'hover:bg-muted text-muted-foreground'
            }`}
            onClick={() => onSelect(dept.id)}
          >
            <span className="flex items-center gap-2">
              <Icon className="h-3.5 w-3.5" />
              {dept.label}
            </span>
            <span className="text-[10px]">{count}</span>
          </button>
        );
      })}
    </div>
  );
}

function CategoryFilter({
  selected,
  onSelect,
}: {
  selected: TemplateCategory | null;
  onSelect: (cat: TemplateCategory | null) => void;
}) {
  const categories = Object.entries(CATEGORY_LABELS).sort(([, a], [, b]) => a.localeCompare(b));

  return (
    <div className="flex flex-wrap gap-1.5">
      <Badge
        variant={!selected ? 'default' : 'outline'}
        className="cursor-pointer text-[10px]"
        onClick={() => onSelect(null)}
      >
        All
      </Badge>
      {categories.map(([key, label]) => (
        <Badge
          key={key}
          variant={selected === key ? 'default' : 'outline'}
          className="cursor-pointer text-[10px]"
          onClick={() => onSelect(key as TemplateCategory)}
        >
          {label}
        </Badge>
      ))}
    </div>
  );
}

export function TemplateCatalogBrowser() {
  const router = useRouter();
  const [search, setSearch] = React.useState('');
  const [department, setDepartment] = React.useState<TemplateDepartment | null>(null);
  const [category, setCategory] = React.useState<TemplateCategory | null>(null);
  const [showFilters, setShowFilters] = React.useState(false);

  const debouncedSearch = React.useDeferredValue(search);

  const queryOptions: UseDocumentTemplatesOptions = {
    department: department ?? undefined,
    category: category ?? undefined,
    search: debouncedSearch || undefined,
    meta: true,
  };

  const { data: templates, isLoading } = useDocumentTemplates(queryOptions);

  // Compute department counts from full catalog (no department filter)
  const { data: allTemplates } = useDocumentTemplates({ meta: true });
  const deptCounts = React.useMemo(() => {
    const counts: Record<string, number> = {};
    for (const t of allTemplates ?? []) {
      counts[t.department] = (counts[t.department] ?? 0) + 1;
    }
    return counts;
  }, [allTemplates]);

  const hasActiveFilters = !!department || !!category || !!search;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Document Templates</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Browse {allTemplates?.length ?? '...'} templates across {TEMPLATE_DEPARTMENTS.length} departments
          </p>
        </div>
      </div>

      {/* Search + Filter Toggle */}
      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search templates..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 h-9"
          />
          {search && (
            <button
              className="absolute right-3 top-1/2 -translate-y-1/2"
              onClick={() => setSearch('')}
            >
              <X className="h-3.5 w-3.5 text-muted-foreground" />
            </button>
          )}
        </div>
        <Button
          variant={showFilters ? 'default' : 'outline'}
          size="sm"
          className="gap-1.5"
          onClick={() => setShowFilters(!showFilters)}
        >
          <Filter className="h-3.5 w-3.5" />
          Filters
        </Button>
        {hasActiveFilters && (
          <Button
            variant="ghost"
            size="sm"
            className="gap-1.5 text-muted-foreground"
            onClick={() => { setDepartment(null); setCategory(null); setSearch(''); }}
          >
            <X className="h-3.5 w-3.5" />
            Clear
          </Button>
        )}
      </div>

      {/* Category filter bar */}
      {showFilters && (
        <CategoryFilter selected={category} onSelect={setCategory} />
      )}

      {/* Main layout */}
      <div className="flex gap-6">
        {/* Sidebar */}
        <div className="hidden lg:block w-56 shrink-0">
          <DepartmentSidebar
            selected={department}
            onSelect={setDepartment}
            counts={deptCounts}
          />
        </div>

        {/* Grid */}
        <div className="flex-1">
          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {Array.from({ length: 9 }).map((_, i) => (
                <Skeleton key={i} className="h-44 w-full rounded-lg" />
              ))}
            </div>
          ) : templates && templates.length > 0 ? (
            <>
              <p className="text-xs text-muted-foreground mb-3">
                {templates.length} template{templates.length !== 1 ? 's' : ''}
                {department ? ` in ${TEMPLATE_DEPARTMENTS.find((d) => d.id === department)?.label}` : ''}
                {category ? ` · ${CATEGORY_LABELS[category]}` : ''}
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {templates.map((t) => (
                  <TemplateCard
                    key={t.id}
                    template={t}
                    onClick={() => router.push(`/core/documents/templates/catalog/${t.id}`)}
                  />
                ))}
              </div>
            </>
          ) : (
            <div className="text-center py-16">
              <FileText className="h-10 w-10 text-muted-foreground/40 mx-auto mb-3" />
              <p className="text-sm text-muted-foreground">No templates found</p>
              <p className="text-xs text-muted-foreground mt-1">Try adjusting your search or filters</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
