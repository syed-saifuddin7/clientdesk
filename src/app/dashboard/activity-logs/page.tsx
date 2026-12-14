
"use client";

import { Fragment, useEffect, useState } from "react";
import {
  Activity,
  Search,
  Filter,
  RotateCcw,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  Loader2,
  History,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type ActivityLog = {
  id: number;
  action: string;
  entity_type: string;
  entity_id: number | null;
  description: string;
  old_values: Record<string, unknown> | null;
  new_values: Record<string, unknown> | null;
  metadata: Record<string, unknown>;
  created_at: string;
};


type ActivityResponse = {
  logs: ActivityLog[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  filters: {
    actions: string[];
    entities: string[];
  };
};

export default function ActivityLogsPage() {
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [actions, setActions] = useState<string[]>([]);
  const [entities, setEntities] = useState<string[]>([]);

  const [search, setSearch] = useState("");
  const [action, setAction] = useState("all");
  const [entity, setEntity] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function loadLogs() {
      try {
        const params = new URLSearchParams({
          search,
          action,
          entity,
          dateFrom,
          dateTo,
          page: String(page),
          limit: "10",
        });

        const response = await fetch(
          `/api/activity-logs?${params.toString()}`,
          { signal: controller.signal }
        );

        if (!response.ok) {
          throw new Error("Failed to fetch activity logs.");
        }

        const data: ActivityResponse = await response.json();

        setLogs(data.logs);
        setActions(data.filters.actions);
        setEntities(data.filters.entities);
        setTotal(data.pagination.total);
        setTotalPages(data.pagination.totalPages);
        setError("");
      } catch (err) {
        if (err instanceof Error && err.name !== "AbortError") {
          setError(err.message);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadLogs();

    return () => controller.abort();
  }, [search, action, entity, dateFrom, dateTo, page]);

  const resetFilters = () => {
    setSearch("");
    setAction("all");
    setEntity("all");
    setDateFrom("");
    setDateTo("");
    setPage(1);
    setExpandedId(null);
  };

  const formatAction = (value: string) =>
    value
      .split(".")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");

  const formatEntity = (value: string) =>
    value.charAt(0).toUpperCase() + value.slice(1);

  const formatDate = (value: string) =>
    new Date(value).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

  const formatJson = (value: Record<string, unknown> | null) =>
    value && Object.keys(value).length > 0
      ? JSON.stringify(value, null, 2)
      : "No data available";

  const selectClassName =
    "h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground outline-none transition-colors focus-visible:border-blue-500 focus-visible:ring-2 focus-visible:ring-blue-500/20";

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center gap-3">
        <div className="rounded-xl bg-blue-500/10 p-2.5 text-blue-500">
          <History className="h-6 w-6" />
        </div>

        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            Activity Logs
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Track and review activities performed in your workspace.
          </p>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              Total Activities
            </p>
            <Activity className="h-5 w-5 text-blue-500" />
          </div>

          <p className="mt-3 text-2xl font-bold">
            {loading ? "—" : total.toLocaleString("en-IN")}
          </p>

          <p className="mt-1 text-xs text-muted-foreground">
            Activities matching your filters
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              Showing
            </p>
            <History className="h-5 w-5 text-blue-500" />
          </div>

          <p className="mt-3 text-2xl font-bold">
            {loading ? "—" : logs.length}
          </p>

          <p className="mt-1 text-xs text-muted-foreground">
            Activities on this page
          </p>
        </div>
      </div>

      {/* Main Activity Card */}
      <div className="overflow-hidden rounded-xl border border-border bg-card text-card-foreground shadow-sm">
        {/* Card Header */}
        <div className="flex flex-col gap-2 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold">
              All Activities
            </h2>
            <p className="text-sm text-muted-foreground">
              A record of changes made across your workspace.
            </p>
          </div>

          <p className="text-sm text-muted-foreground">
            {total.toLocaleString("en-IN")} records
          </p>
        </div>

        {/* Filters */}
        <div className="space-y-4 border-y border-border bg-muted/30 p-5">
          <div className="flex items-center gap-2 text-sm font-medium">
            <Filter className="h-4 w-4" />
            Filters
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

              <Input
                placeholder="Search activities..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                  setExpandedId(null);
                }}
                className="border-input bg-background pl-9"
              />
            </div>

            {/* Action Filter */}
            <select
              value={action}
              onChange={(e) => {
                setAction(e.target.value);
                setPage(1);
                setExpandedId(null);
              }}
              className={selectClassName}
            >
              <option value="all">All actions</option>

              {actions.map((item) => (
                <option key={item} value={item}>
                  {formatAction(item)}
                </option>
              ))}
            </select>

            {/* Entity Filter */}
            <select
              value={entity}
              onChange={(e) => {
                setEntity(e.target.value);
                setPage(1);
                setExpandedId(null);
              }}
              className={selectClassName}
            >
              <option value="all">All entities</option>

              {entities.map((item) => (
                <option key={item} value={item}>
                  {formatEntity(item)}
                </option>
              ))}
            </select>

            {/* From Date */}
            <div className="space-y-1">
              <label className="text-xs text-muted-foreground">
                From date
              </label>

              <Input
                type="date"
                value={dateFrom}
                onChange={(e) => {
                  setDateFrom(e.target.value);
                  setPage(1);
                  setExpandedId(null);
                }}
                className="bg-background"
              />
            </div>

            {/* To Date */}
            <div className="space-y-1">
              <label className="text-xs text-muted-foreground">
                To date
              </label>

              <Input
                type="date"
                value={dateTo}
                min={dateFrom || undefined}
                onChange={(e) => {
                  setDateTo(e.target.value);
                  setPage(1);
                  setExpandedId(null);
                }}
                className="bg-background"
              />
            </div>

            {/* Reset */}
            <Button
              variant="outline"
              onClick={resetFilters}
              className="mt-[22px] w-full bg-blue-600 text-white hover:bg-blue-700 focus-visible:ring-blue-500/50"
            >
              <RotateCcw className="h-4 w-4" />
              Reset Filters
            </Button>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/70">
              <tr className="text-left text-muted-foreground">
                <th className="px-5 py-3 font-medium">
                  Activity
                </th>
                <th className="px-5 py-3 font-medium">
                  Entity
                </th>
                <th className="px-5 py-3 font-medium">
                  Action
                </th>
                <th className="px-5 py-3 font-medium">
                  Date & Time
                </th>
                <th className="px-5 py-3 text-right font-medium">
                  Details
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-border">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center">
                    <Loader2 className="mx-auto h-6 w-6 animate-spin text-blue-500" />
                    <p className="mt-2 text-muted-foreground">
                      Loading activities...
                    </p>
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td
                    colSpan={5}
                    className="py-12 text-center text-sm text-destructive"
                  >
                    {error}
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="py-12 text-center text-muted-foreground"
                  >
                    No activities found.
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <Fragment key={log.id}>
                    <tr className="transition-colors hover:bg-muted/60">
                      <td className="max-w-md px-5 py-4">
                        <p className="font-medium">
                          {log.description}
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          ID: {log.id}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <span className="rounded-md bg-muted px-2 py-1 text-xs font-medium">
                          {formatEntity(log.entity_type)}
                        </span>

                        <p className="mt-1 text-xs text-muted-foreground">
                          {log.entity_id !== null
                            ? `#${log.entity_id}`
                            : "—"}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <span className="rounded-full border border-blue-500/20 bg-blue-500/10 px-2.5 py-1 text-xs font-medium text-blue-500">
                          {formatAction(log.action)}
                        </span>
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-muted-foreground">
                        {formatDate(log.created_at)}
                      </td>

                      <td className="px-5 py-4 text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() =>
                            setExpandedId(
                              expandedId === log.id ? null : log.id
                            )
                          }
                          className="gap-1"
                        >
                          {expandedId === log.id ? (
                            <>
                              Hide
                              <ChevronUp className="h-4 w-4" />
                            </>
                          ) : (
                            <>
                              View
                              <ChevronDown className="h-4 w-4" />
                            </>
                          )}
                        </Button>
                      </td>
                    </tr>

                    {/* Expanded Details */}
                    {expandedId === log.id && (
                      <tr className="bg-muted/20">
                        <td colSpan={5} className="px-5 py-5">
                          <div className="grid gap-4 md:grid-cols-3">
                            <div>
                              <h4 className="mb-2 text-sm font-semibold">
                                Previous Values
                              </h4>

                              <pre className="max-h-64 overflow-auto whitespace-pre-wrap break-words rounded-lg border border-border bg-background p-3 text-xs leading-relaxed">
                                {formatJson(log.old_values)}
                              </pre>
                            </div>

                            <div>
                              <h4 className="mb-2 text-sm font-semibold">
                                New Values
                              </h4>

                              <pre className="max-h-64 overflow-auto whitespace-pre-wrap break-words rounded-lg border border-border bg-background p-3 text-xs leading-relaxed">
                                {formatJson(log.new_values)}
                              </pre>
                            </div>

                            <div>
                              <h4 className="mb-2 text-sm font-semibold">
                                Metadata
                              </h4>

                              <pre className="max-h-64 overflow-auto whitespace-pre-wrap break-words rounded-lg border border-border bg-background p-3 text-xs leading-relaxed">
                                {formatJson(log.metadata)}
                              </pre>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex flex-col gap-3 border-t border-border p-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted-foreground">
            Showing{" "}
            {logs.length > 0 ? (page - 1) * 10 + 1 : 0}
            –
            {(page - 1) * 10 + logs.length} of {total} activities
          </p>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1 || loading}
              onClick={() => {
                setPage((current) => current - 1);
                setExpandedId(null);
              }}
            >
              <ChevronLeft className="h-4 w-4" />
              Previous
            </Button>

            <span className="px-2 text-sm text-muted-foreground">
              Page {page} of {Math.max(totalPages, 1)}
            </span>

            <Button
              variant="outline"
              size="sm"
              disabled={page >= totalPages || loading || totalPages === 0}
              onClick={() => {
                setPage((current) => current + 1);
                setExpandedId(null);
              }}
            >
              Next
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
