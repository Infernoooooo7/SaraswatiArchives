"use client";

import { useTransition } from "react";
import { Search, X } from "lucide-react";
import { debounce, useQueryStates } from "nuqs";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { CATEGORIES, LANGUAGES, REGIONS, SORTS } from "@/lib/constants";
import { exploreParsers } from "@/lib/search-params";

const ALL = "__all";

export function ExploreFilters() {
  const [isPending, startTransition] = useTransition();
  const [params, setParams] = useQueryStates(exploreParsers, {
    shallow: false,
    startTransition,
  });

  const hasFilters =
    Boolean(params.q || params.category || params.region || params.language || params.tag || params.audio) ||
    params.sort !== "recent";

  return (
    <div className="flex flex-col gap-4" aria-busy={isPending}>
      <div className="relative">
        <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2" aria-hidden="true" />
        <Input
          id="search"
          type="search"
          inputMode="search"
          autoComplete="off"
          placeholder="Search stories, places, traditions, in any language"
          aria-label="Search the archive"
          value={params.q}
          onChange={(e) =>
            void setParams(
              { q: e.target.value || null, page: null },
              // The box updates instantly; the URL (and the server search) waits for a pause.
              { limitUrlUpdates: e.target.value ? debounce(350) : undefined },
            )
          }
          className="h-12 rounded-lg pl-11 text-base md:text-base"
        />
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-[repeat(4,minmax(0,1fr))_auto] md:items-end">
        <FilterSelect
          label="Tradition"
          value={params.category ?? ALL}
          onChange={(v) => setParams({ category: v === ALL ? null : (v as typeof params.category), page: null })}
          allLabel="All traditions"
          options={CATEGORIES.map((c) => ({ value: c.value, label: c.label }))}
        />
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="filter-region" className="text-muted-foreground text-xs">
            Region
          </Label>
          <Select
            value={params.region ?? ALL}
            onValueChange={(v) => setParams({ region: v === ALL ? null : (v as typeof params.region), page: null })}
          >
            <SelectTrigger id="filter-region" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All regions</SelectItem>
              <SelectGroup>
                <SelectLabel>States</SelectLabel>
                {REGIONS.slice(0, 28).map((r) => (
                  <SelectItem key={r.value} value={r.value}>
                    {r.label}
                  </SelectItem>
                ))}
              </SelectGroup>
              <SelectGroup>
                <SelectLabel>Union territories</SelectLabel>
                {REGIONS.slice(28, 36).map((r) => (
                  <SelectItem key={r.value} value={r.value}>
                    {r.label}
                  </SelectItem>
                ))}
              </SelectGroup>
              <SelectItem value="diaspora">Diaspora</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <FilterSelect
          label="Language"
          value={params.language ?? ALL}
          onChange={(v) => setParams({ language: v === ALL ? null : (v as typeof params.language), page: null })}
          allLabel="All languages"
          options={LANGUAGES.map((l) => ({
            value: l.code,
            label: l.code === "en" ? l.name : `${l.native} (${l.name})`,
          }))}
        />
        <FilterSelect
          label="Sort by"
          value={params.sort}
          onChange={(v) => setParams({ sort: v === "recent" ? null : (v as typeof params.sort), page: null })}
          options={SORTS.map((s) => ({ value: s.value, label: s.label }))}
        />
        <div className="col-span-2 flex items-center justify-between gap-4 md:col-span-1 md:h-9 md:justify-end">
          <Label htmlFor="filter-audio" className="cursor-pointer text-sm">
            <Switch
              id="filter-audio"
              checked={params.audio}
              onCheckedChange={(checked) => setParams({ audio: checked || null, page: null })}
            />
            With recordings
          </Label>
          {hasFilters ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => void setParams(null)}
            >
              <X className="size-4" aria-hidden="true" />
              Clear
            </Button>
          ) : null}
        </div>
      </div>

      {params.tag ? (
        <p className="text-sm">
          Showing stories tagged <strong>{params.tag}</strong>.{" "}
          <button type="button" className="text-primary underline-offset-4 hover:underline" onClick={() => setParams({ tag: null, page: null })}>
            Remove tag
          </button>
        </p>
      ) : null}
    </div>
  );
}

function FilterSelect({
  label,
  value,
  onChange,
  options,
  allLabel,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: Array<{ value: string; label: string }>;
  allLabel?: string;
}) {
  const id = `filter-${label.toLowerCase().replace(/\s+/g, "-")}`;
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id} className="text-muted-foreground text-xs">
        {label}
      </Label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger id={id} className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {allLabel ? <SelectItem value={ALL}>{allLabel}</SelectItem> : null}
          {options.map((o) => (
            <SelectItem key={o.value} value={o.value}>
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
