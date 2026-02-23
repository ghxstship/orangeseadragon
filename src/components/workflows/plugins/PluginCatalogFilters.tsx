'use client';

import * as React from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { Search, X, Filter } from 'lucide-react';
import {
  DEPARTMENTS,
  TURNKEY_LABELS,
} from '@/lib/workflows/catalog/plugin-registry';
import type { PluginDepartment, AiAutomationType, TurnkeyStatus } from '@/lib/workflows/catalog/plugin-registry';

export interface CatalogFilters {
  search: string;
  department: PluginDepartment | null;
  aiType: AiAutomationType | null;
  turnkey: TurnkeyStatus | null;
}

interface PluginCatalogFiltersProps {
  filters: CatalogFilters;
  onChange: (filters: CatalogFilters) => void;
  counts?: {
    departments?: Record<string, number>;
    turnkey?: Record<string, number>;
  };
}

export function PluginCatalogFilters({ filters, onChange, counts }: PluginCatalogFiltersProps) {
  const activeFilterCount = [filters.department, filters.aiType, filters.turnkey].filter(Boolean).length;

  return (
    <div className="space-y-3">
      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search workflows... (e.g. 'invoice reminder', 'crew scheduling')"
          value={filters.search}
          onChange={(e) => onChange({ ...filters, search: e.target.value })}
          className="pl-9 h-9 text-sm"
        />
        {filters.search && (
          <Button
            variant="ghost"
            size="icon"
            className="absolute right-1 top-1/2 -translate-y-1/2 h-6 w-6"
            onClick={() => onChange({ ...filters, search: '' })}
          >
            <X className="h-3 w-3" />
          </Button>
        )}
      </div>

      {/* Department chips */}
      <ScrollArea className="w-full">
        <div className="flex items-center gap-1.5 pb-1">
          <Badge
            variant={filters.department === null ? 'default' : 'outline'}
            className="cursor-pointer shrink-0 text-[10px] h-6"
            onClick={() => onChange({ ...filters, department: null })}
          >
            All Departments
          </Badge>
          {DEPARTMENTS.map((dept) => (
            <Badge
              key={dept.id}
              variant={filters.department === dept.id ? 'default' : 'outline'}
              className="cursor-pointer shrink-0 text-[10px] h-6 gap-1"
              onClick={() =>
                onChange({
                  ...filters,
                  department: filters.department === dept.id ? null : dept.id,
                })
              }
            >
              {dept.label}
              {counts?.departments?.[dept.id] != null && (
                <span className="text-[9px] opacity-60">{counts.departments[dept.id]}</span>
              )}
            </Badge>
          ))}
        </div>
        <ScrollBar orientation="horizontal" />
      </ScrollArea>

      {/* Turnkey + AI Type row */}
      <div className="flex items-center gap-2 flex-wrap">
        <div className="flex items-center gap-1">
          <Filter className="h-3 w-3 text-muted-foreground" />
          <span className="text-[10px] font-medium text-muted-foreground uppercase">Status:</span>
        </div>
        {(Object.entries(TURNKEY_LABELS) as [TurnkeyStatus, { label: string; emoji: string }][]).map(
          ([key, val]) => (
            <Badge
              key={key}
              variant={filters.turnkey === key ? 'default' : 'outline'}
              className="cursor-pointer text-[10px] h-6 gap-1"
              onClick={() =>
                onChange({ ...filters, turnkey: filters.turnkey === key ? null : key })
              }
            >
              {val.emoji} {val.label}
              {counts?.turnkey?.[key] != null && (
                <span className="text-[9px] opacity-60">{counts.turnkey[key]}</span>
              )}
            </Badge>
          ),
        )}

        {activeFilterCount > 0 && (
          <Button
            variant="ghost"
            size="sm"
            className="h-6 text-[10px] gap-1 text-muted-foreground"
            onClick={() => onChange({ search: filters.search, department: null, aiType: null, turnkey: null })}
          >
            <X className="h-3 w-3" />
            Clear filters
          </Button>
        )}
      </div>
    </div>
  );
}
