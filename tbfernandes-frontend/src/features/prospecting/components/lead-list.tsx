"use client";

import { useState } from "react";
import { Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { StatusBadge } from "@/features/prospecting/components/status-badge";
import {
  classificationLabel,
  relativeTime,
  statusMeta,
  statusOrder,
} from "@/features/prospecting/lib/prospecting";
import type {
  LeadStatus,
  ProspectLead,
} from "@/features/prospecting/types/prospecting";
import { cn } from "@/lib/utils";

export const ALL = "all";
export const WAITING = "waiting";
export type LeadFilter = LeadStatus | typeof ALL | typeof WAITING;

const PAGE_SIZE = 30;

export type LeadActivity = {
  at: string;
  preview?: string;
};

export function LeadList({
  leads,
  total,
  waiting,
  activity,
  chatOpen,
  selectedId,
  now,
  query,
  onQuery,
  filter,
  onFilter,
  onSelect,
}: {
  leads: ProspectLead[];
  total: number;
  waiting: Set<string>;
  activity: Map<string, LeadActivity>;
  chatOpen: boolean;
  selectedId?: string;
  now: Date;
  query: string;
  onQuery: (value: string) => void;
  filter: LeadFilter;
  onFilter: (value: LeadFilter) => void;
  onSelect: (id: string) => void;
}) {
  const [limit, setLimit] = useState(PAGE_SIZE);
  const shown = leads.slice(0, limit);

  return (
    <aside
      aria-label="Lista de leads"
      className={cn(
        "flex max-h-[calc(100svh-6.5rem)] min-h-0 min-w-0 flex-col overflow-hidden rounded-2xl border bg-card lg:sticky lg:top-20",
        chatOpen && "hidden lg:flex",
      )}
    >
      <div className="flex shrink-0 flex-col gap-3 border-b p-3">
        <label className="relative">
          <span className="sr-only">Buscar leads</span>
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            value={query}
            onChange={(event) => {
              onQuery(event.target.value);
              setLimit(PAGE_SIZE);
            }}
            placeholder="Buscar leads"
            className="pl-9"
          />
        </label>
        <Select
          value={filter}
          onValueChange={(value) => {
            onFilter(value as LeadFilter);
            setLimit(PAGE_SIZE);
          }}
        >
          <SelectTrigger className="w-full" aria-label="Filtrar por status">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>Todos os leads</SelectItem>
            <SelectItem value={WAITING}>Aguardando você</SelectItem>
            {statusOrder.map((value) => (
              <SelectItem key={value} value={value}>
                {statusMeta[value].label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <p className="text-xs text-muted-foreground" aria-live="polite">
          {leads.length === total
            ? `${total} ${total === 1 ? "lead" : "leads"}`
            : `${leads.length} de ${total} leads`}
        </p>
      </div>

      <ul className="flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto overscroll-contain p-2">
        {shown.map((lead) => {
          const selected = lead.id === selectedId;
          const latest = activity.get(lead.id);
          const last = relativeTime(latest?.at, now);
          return (
            <li key={lead.id}>
              <button
                type="button"
                aria-current={selected ? "true" : undefined}
                onClick={() => onSelect(lead.id)}
                className={cn(
                  "relative flex w-full gap-3 rounded-lg px-3 py-2.5 text-left transition-colors outline-none hover:bg-muted/60 focus-visible:ring-[3px] focus-visible:ring-ring/50",
                  selected &&
                    "bg-primary/10 before:absolute before:inset-y-2 before:left-0 before:w-px before:bg-primary hover:bg-primary/10",
                )}
              >
                <span className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="flex items-baseline justify-between gap-2">
                    <span
                      className={cn(
                        "truncate text-sm font-medium",
                        selected && "text-primary",
                      )}
                    >
                      {lead.name}
                    </span>
                    {last && (
                      <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                        {last}
                      </span>
                    )}
                  </span>
                  {latest?.preview && (
                    <span className="truncate text-xs text-muted-foreground">
                      {latest.preview}
                    </span>
                  )}
                  <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                    {lead.city && <span>{lead.city}</span>}
                    {lead.classification && (
                      <span
                        className={cn(
                          lead.classification === "hot" && "text-primary",
                        )}
                      >
                        {classificationLabel[lead.classification]}
                      </span>
                    )}
                    {waiting.has(lead.id) ? (
                      <span className="rounded-md border border-primary/50 bg-primary/10 px-1.5 py-px text-primary">
                        Aguardando você
                      </span>
                    ) : (
                      <StatusBadge status={lead.status} />
                    )}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
        {shown.length === 0 && (
          <li className="px-4 py-10 text-center text-sm text-muted-foreground">
            Nenhum lead com esse filtro.
          </li>
        )}
        {leads.length > shown.length && (
          <li className="p-2">
            <Button
              variant="outline"
              size="sm"
              className="w-full"
              onClick={() => setLimit((value) => value + PAGE_SIZE)}
            >
              Mostrar mais ({leads.length - shown.length})
            </Button>
          </li>
        )}
      </ul>
    </aside>
  );
}
