
"use client";

import { useEffect, useState } from "react";

import {
  Users,
  UserCheck,
  UserX,
  TrendingUp,
  Building2,
  ChartNoAxesCombined,
} from "lucide-react";

type AnalyticsData = {
  summary: {
    total: number;
    active: number;
    inactive: number;
  };
  monthlyGrowth: {
    month: string;
    customers: number;
  }[];
  topCompanies: {
    company: string;
    customers: number;
  }[];
};

export default function AnalyticsPage() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let ignore = false;

    async function fetchAnalytics() {
      try {
        const response = await fetch("/api/analytics");

        if (!response.ok) {
          const result = await response.json();
          throw new Error(result.error || "Failed to load analytics");
        }

        const result: AnalyticsData = await response.json();

        if (!ignore) {
          setData(result);
        }
      } catch (error) {
        if (!ignore) {
          setError(
            error instanceof Error
              ? error.message
              : "Something went wrong"
          );
        }
      } finally {
        if (!ignore) {
          setIsLoading(false);
        }
      }
    }

    fetchAnalytics();

    return () => {
      ignore = true;
    };
  }, []);

  const summary = data?.summary;

  const maxGrowth = Math.max(
    ...(data?.monthlyGrowth.map((item) => item.customers) ?? [0]),
    1
  );

  const maxCompany = Math.max(
    ...(data?.topCompanies.map((item) => item.customers) ?? [0]),
    1
  );

  const activePercentage =
    summary && summary.total > 0
      ? Math.round((summary.active / summary.total) * 100)
      : 0;

  const inactivePercentage =
    summary && summary.total > 0
      ? Math.round((summary.inactive / summary.total) * 100)
      : 0;

  const cards = [
    {
      title: "Total Customers",
      value: summary?.total ?? 0,
      icon: Users,
      color: "text-blue-500 dark:text-blue-400",
      background: "bg-blue-500/10",
    },
    {
      title: "Active Customers",
      value: summary?.active ?? 0,
      icon: UserCheck,
      color: "text-green-600 dark:text-green-400",
      background: "bg-green-500/10",
    },
    {
      title: "Inactive Customers",
      value: summary?.inactive ?? 0,
      icon: UserX,
      color: "text-red-500 dark:text-red-400",
      background: "bg-red-500/10",
    },
  ];

  return (
    <div className="space-y-8">
      {/* Heading */}
      <div>
        <h1 className="text-3xl font-bold">Analytics</h1>
        <p className="mt-2 text-muted-foreground">
          Understand your customer data and business trends.
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-600 dark:text-red-400">
          {error}
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {cards.map((card) => {
          const Icon = card.icon;

          return (
            <div
              key={card.title}
              className="rounded-xl border border-border bg-card p-5 text-card-foreground shadow-sm"
            >
              <div className="flex items-center justify-between">
                <p className="text-muted-foreground">{card.title}</p>

                <div className={`rounded-lg p-3 ${card.background}`}>
                  <Icon size={22} className={card.color} />
                </div>
              </div>

              <h2 className="mt-4 text-3xl font-bold">
                {isLoading ? "..." : card.value}
              </h2>
            </div>
          );
        })}
      </div>

      {/* Status Distribution */}
      <div className="rounded-xl border border-border bg-card p-6 text-card-foreground shadow-sm">
        <div className="mb-6 flex items-center gap-3">
          <ChartNoAxesCombined
            className="text-blue-500 dark:text-blue-400"
            size={22}
          />

          <div>
            <h2 className="text-xl font-semibold">
              Customer Distribution
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Breakdown by customer status
            </p>
          </div>
        </div>

        {isLoading ? (
          <p className="text-muted-foreground">Loading distribution...</p>
        ) : (
          <div className="space-y-6">
            <div>
              <div className="mb-2 flex justify-between">
                <span className="text-sm text-green-600 dark:text-green-400">
                  Active Customers
                </span>
                <span className="text-sm text-muted-foreground">
                  {summary?.active} ({activePercentage}%)
                </span>
              </div>

              <div className="h-3 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-green-500 transition-all"
                  style={{ width: `${activePercentage}%` }}
                />
              </div>
            </div>

            <div>
              <div className="mb-2 flex justify-between">
                <span className="text-sm text-red-600 dark:text-red-400">
                  Inactive Customers
                </span>
                <span className="text-sm text-muted-foreground">
                  {summary?.inactive} ({inactivePercentage}%)
                </span>
              </div>

              <div className="h-3 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-red-500 transition-all"
                  style={{ width: `${inactivePercentage}%` }}
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Monthly Growth */}
      <div className="rounded-xl border border-border bg-card p-6 text-card-foreground shadow-sm">
        <div className="mb-6 flex items-center gap-3">
          <TrendingUp
            className="text-blue-500 dark:text-blue-400"
            size={22}
          />

          <div>
            <h2 className="text-xl font-semibold">
              Customer Growth
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              New customer registrations over the last six months
            </p>
          </div>
        </div>

        {isLoading ? (
          <p className="text-muted-foreground">Loading growth data...</p>
        ) : data?.monthlyGrowth.length ? (
          <div className="flex h-56 items-end justify-between gap-3 pt-5">
            {data.monthlyGrowth.map((item) => (
              <div
                key={item.month}
                className="flex h-full flex-1 flex-col items-center justify-end gap-3"
              >
                <span className="text-xs text-muted-foreground">
                  {item.customers}
                </span>

                <div className="flex w-full flex-1 items-end justify-center">
                  <div
                    className="w-full max-w-14 rounded-t-md bg-blue-500 transition-all hover:bg-blue-400"
                    style={{
                      height: `${Math.max(
                        (item.customers / maxGrowth) * 100,
                        item.customers > 0 ? 5 : 0
                      )}%`,
                    }}
                  />
                </div>

                <span className="text-center text-xs text-muted-foreground">
                  {item.month.split(" ")[0]}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-muted-foreground">
            No growth data available.
          </p>
        )}
      </div>

      {/* Top Companies */}
      <div className="rounded-xl border border-border bg-card p-6 text-card-foreground shadow-sm">
        <div className="mb-6 flex items-center gap-3">
          <Building2
            className="text-purple-500 dark:text-purple-400"
            size={22}
          />

          <div>
            <h2 className="text-xl font-semibold">
              Top Companies
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Companies with the most customer records
            </p>
          </div>
        </div>

        {isLoading ? (
          <p className="text-muted-foreground">Loading companies...</p>
        ) : data?.topCompanies.length ? (
          <div className="space-y-5">
            {data.topCompanies.map((company) => (
              <div key={company.company}>
                <div className="mb-2 flex justify-between gap-4">
                  <span className="text-sm">
                    {company.company}
                  </span>

                  <span className="text-sm text-muted-foreground">
                    {company.customers} customers
                  </span>
                </div>

                <div className="h-2 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-purple-500 transition-all"
                    style={{
                      width: `${(company.customers / maxCompany) * 100}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-muted-foreground">
            No company data available yet.
          </p>
        )}
      </div>
    </div>
  );
}
