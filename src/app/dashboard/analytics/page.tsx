
"use client";

import { useEffect, useState } from "react";

import {
  Users,
  UserCheck,
  UserX,
  TrendingUp,
  Building2,
  ChartNoAxesCombined,
  IndianRupee,
  ShoppingCart,
  Receipt,
  Package,
  BarChart3,
} from "lucide-react";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
} from "recharts";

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

  revenueSummary: {
    total_revenue: string | number;
    total_orders: number;
    average_order_value: string | number;
  };

  monthlyRevenue: {
    month: string;
    revenue: string | number;
  }[];

  orderStatus: {
    status: string;
    count: number;
  }[];

  topProducts: {
    id: number | string;
    name: string;
    sku: string | null;
    units_sold: number;
    sales_value: string | number;
  }[];
};

const formatCurrency = (amount: number | string) => {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(amount));
};

const formatCompactCurrency = (amount: number) => {
  return new Intl.NumberFormat("en-IN", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(amount);
};

const statusColors: Record<string, string> = {
  Draft: "#64748b",
  Pending: "#eab308",
  Confirmed: "#6366f1",
  Processing: "#3b82f6",
  Shipped: "#a855f7",
  Delivered: "#22c55e",
  Cancelled: "#ef4444",
};

const tooltipStyle = {
  backgroundColor: "var(--card)",
  border: "1px solid var(--border)",
  borderRadius: "8px",
  color: "var(--card-foreground)",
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
  const revenueSummary = data?.revenueSummary;

  const monthlyRevenue =
    data?.monthlyRevenue.map((item) => ({
      ...item,
      revenue: Number(item.revenue),
    })) ?? [];

  const monthlyGrowth = data?.monthlyGrowth ?? [];

  const orderStatus =
    data?.orderStatus.map((item) => ({
      ...item,
      count: Number(item.count),
    })) ?? [];

  const topProducts = data?.topProducts ?? [];
  const topCompanies = data?.topCompanies ?? [];

  const maxCompany = Math.max(
    ...topCompanies.map((item) => item.customers),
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

  const revenueCards = [
    {
      title: "Total Revenue",
      value: revenueSummary
        ? formatCurrency(revenueSummary.total_revenue)
        : "₹0",
      icon: IndianRupee,
      color: "text-green-600 dark:text-green-400",
      background: "bg-green-500/10",
    },
    {
      title: "Non-Cancelled Orders",
      value: revenueSummary?.total_orders ?? 0,
      icon: ShoppingCart,
      color: "text-blue-500 dark:text-blue-400",
      background: "bg-blue-500/10",
    },
    {
      title: "Average Order Value",
      value: revenueSummary
        ? formatCurrency(revenueSummary.average_order_value)
        : "₹0",
      icon: Receipt,
      color: "text-orange-500 dark:text-orange-400",
      background: "bg-orange-500/10",
    },
  ];

  const customerCards = [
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
          Understand your revenue, customers, orders and product performance.
        </p>
      </div>

      {/* Error Message */}
      {error && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-600 dark:text-red-400">
          {error}
        </div>
      )}

      {/* Revenue Summary */}
      <section className="space-y-4">
        <div className="flex items-center gap-3">
          <IndianRupee
            className="text-green-600 dark:text-green-400"
            size={22}
          />

          <h2 className="text-xl font-semibold">
            Revenue Overview
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {revenueCards.map((card) => {
            const Icon = card.icon;

            return (
              <div
                key={card.title}
                className="rounded-xl border border-border bg-card p-5 text-card-foreground shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-muted-foreground">
                    {card.title}
                  </p>

                  <div className={`rounded-lg p-3 ${card.background}`}>
                    <Icon size={22} className={card.color} />
                  </div>
                </div>

                <h3 className="mt-4 text-2xl font-bold">
                  {isLoading ? "..." : card.value}
                </h3>
              </div>
            );
          })}
        </div>
      </section>

      {/* Monthly Revenue */}
      <section className="rounded-xl border border-border bg-card p-6 text-card-foreground shadow-sm">
        <div className="mb-6 flex items-center gap-3">
          <TrendingUp
            className="text-green-600 dark:text-green-400"
            size={22}
          />

          <div>
            <h2 className="text-xl font-semibold">
              Monthly Revenue
            </h2>

            <p className="mt-1 text-sm text-muted-foreground">
              Revenue generated over the last six months, excluding cancelled orders
            </p>
          </div>
        </div>

        {isLoading ? (
          <p className="py-16 text-center text-muted-foreground">
            Loading revenue data...
          </p>
        ) : monthlyRevenue.length ? (
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={monthlyRevenue}
                margin={{ top: 10, right: 10, left: 10, bottom: 5 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="var(--border)"
                />

                <XAxis
                  dataKey="month"
                  tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />

                <YAxis
                  tickFormatter={formatCompactCurrency}
                  tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                  width={65}
                />

                <Tooltip
                  contentStyle={tooltipStyle}
                  formatter={(value) => [
                    formatCurrency(Number(value ?? 0)),
                    "Revenue",
                  ]}
                />

                <Bar
                  dataKey="revenue"
                  name="Revenue"
                  fill="#22c55e"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={55}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <p className="py-12 text-center text-muted-foreground">
            No revenue data available.
          </p>
        )}
      </section>

      {/* Customer Analytics */}
      <section className="space-y-6">
        <div className="flex items-center gap-3">
          <Users
            className="text-blue-500 dark:text-blue-400"
            size={22}
          />

          <h2 className="text-xl font-semibold">
            Customer Analytics
          </h2>
        </div>

        {/* Customer Summary Cards */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {customerCards.map((card) => {
            const Icon = card.icon;

            return (
              <div
                key={card.title}
                className="rounded-xl border border-border bg-card p-5 text-card-foreground shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-muted-foreground">
                    {card.title}
                  </p>

                  <div className={`rounded-lg p-3 ${card.background}`}>
                    <Icon size={22} className={card.color} />
                  </div>
                </div>

                <h3 className="mt-4 text-2xl font-bold">
                  {isLoading ? "..." : card.value}
                </h3>
              </div>
            );
          })}
        </div>

        {/* Customer Distribution */}
        <div className="rounded-xl border border-border bg-card p-6 text-card-foreground shadow-sm">
          <div className="mb-6 flex items-center gap-3">
            <ChartNoAxesCombined
              className="text-blue-500 dark:text-blue-400"
              size={22}
            />

            <div>
              <h3 className="text-lg font-semibold">
                Customer Distribution
              </h3>

              <p className="mt-1 text-sm text-muted-foreground">
                Breakdown by customer status
              </p>
            </div>
          </div>

          {isLoading ? (
            <p className="text-muted-foreground">
              Loading distribution...
            </p>
          ) : (
            <div className="space-y-6">
              <div>
                <div className="mb-2 flex justify-between">
                  <span className="text-sm text-green-600 dark:text-green-400">
                    Active Customers
                  </span>

                  <span className="text-sm text-muted-foreground">
                    {summary?.active ?? 0} ({activePercentage}%)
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
                    {summary?.inactive ?? 0} ({inactivePercentage}%)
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

        {/* Customer Growth */}
        <div className="rounded-xl border border-border bg-card p-6 text-card-foreground shadow-sm">
          <div className="mb-6 flex items-center gap-3">
            <TrendingUp
              className="text-blue-500 dark:text-blue-400"
              size={22}
            />

            <div>
              <h3 className="text-lg font-semibold">
                Customer Growth
              </h3>

              <p className="mt-1 text-sm text-muted-foreground">
                New customer registrations over the last six months
              </p>
            </div>
          </div>

          {isLoading ? (
            <p className="py-12 text-center text-muted-foreground">
              Loading growth data...
            </p>
          ) : monthlyGrowth.length ? (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={monthlyGrowth}
                  margin={{ top: 10, right: 15, left: 0, bottom: 5 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="var(--border)"
                  />

                  <XAxis
                    dataKey="month"
                    tickFormatter={(value: string) => value.split(" ")[0]}
                    tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                  />

                  <YAxis
                    allowDecimals={false}
                    tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                    width={35}
                  />

                  <Tooltip
                    contentStyle={tooltipStyle}
                    formatter={(value) => [
                      Number(value ?? 0),
                      "New Customers",
                    ]}
                  />

                  <Line
                    type="monotone"
                    dataKey="customers"
                    name="New Customers"
                    stroke="#3b82f6"
                    strokeWidth={3}
                    dot={{ r: 5, fill: "#3b82f6" }}
                    activeDot={{ r: 7 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="py-12 text-center text-muted-foreground">
              No customer growth data available.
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
              <h3 className="text-lg font-semibold">
                Top Companies
              </h3>

              <p className="mt-1 text-sm text-muted-foreground">
                Companies with the most customer records
              </p>
            </div>
          </div>

          {isLoading ? (
            <p className="text-muted-foreground">
              Loading companies...
            </p>
          ) : topCompanies.length ? (
            <div className="space-y-5">
              {topCompanies.map((company) => (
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
      </section>

      {/* Order Analytics */}
      <section className="space-y-4">
        <div className="flex items-center gap-3">
          <ShoppingCart
            className="text-blue-500 dark:text-blue-400"
            size={22}
          />

          <div>
            <h2 className="text-xl font-semibold">
              Order Analytics
            </h2>

            <p className="mt-1 text-sm text-muted-foreground">
              Distribution of orders across different statuses
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-6 text-card-foreground shadow-sm">
          {isLoading ? (
            <p className="py-12 text-center text-muted-foreground">
              Loading order analytics...
            </p>
          ) : orderStatus.length ? (
            <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-2">
              <div className="h-72 min-w-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={orderStatus}
                      dataKey="count"
                      nameKey="status"
                      cx="50%"
                      cy="50%"
                      innerRadius={65}
                      outerRadius={105}
                      paddingAngle={2}
                    >
                      {orderStatus.map((item) => (
                        <Cell
                          key={item.status}
                          fill={statusColors[item.status] ?? "#64748b"}
                        />
                      ))}
                    </Pie>

                    <Tooltip
                      contentStyle={tooltipStyle}
                      formatter={(value) => [
                        Number(value ?? 0),
                        "Orders",
                      ]}
                    />

                    <Legend
                      verticalAlign="bottom"
                      iconType="circle"
                      wrapperStyle={{ fontSize: "12px" }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="space-y-4">
                {orderStatus.map((item) => (
                  <div
                    key={item.status}
                    className="flex items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className="size-3 rounded-full"
                        style={{
                          backgroundColor:
                            statusColors[item.status] ?? "#64748b",
                        }}
                      />

                      <span className="text-sm font-medium">
                        {item.status}
                      </span>
                    </div>

                    <span className="text-sm font-semibold tabular-nums">
                      {item.count}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <p className="py-12 text-center text-muted-foreground">
              No order data available.
            </p>
          )}
        </div>
      </section>

      {/* Product Analytics */}
      <section className="space-y-4">
        <div className="flex items-center gap-3">
          <Package
            className="text-purple-500 dark:text-purple-400"
            size={22}
          />

          <div>
            <h2 className="text-xl font-semibold">
              Product Performance
            </h2>

            <p className="mt-1 text-sm text-muted-foreground">
              Best-selling products ranked by units sold
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-6 text-card-foreground shadow-sm">
          {isLoading ? (
            <p className="py-12 text-center text-muted-foreground">
              Loading product analytics...
            </p>
          ) : topProducts.length ? (
            <div className="space-y-6">
              <div className="h-80 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={topProducts}
                    layout="vertical"
                    margin={{ top: 5, right: 20, left: 15, bottom: 5 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      horizontal={false}
                      stroke="var(--border)"
                    />

                    <XAxis
                      type="number"
                      allowDecimals={false}
                      tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                      axisLine={false}
                      tickLine={false}
                    />

                    <YAxis
                      type="category"
                      dataKey="name"
                      width={145}
                      tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                    />

                    <Tooltip
                      contentStyle={tooltipStyle}
                      formatter={(value) => [
                        `${Number(value ?? 0)} units`,
                        "Units Sold",
                      ]}
                    />

                    <Bar
                      dataKey="units_sold"
                      name="Units Sold"
                      fill="#a855f7"
                      radius={[0, 6, 6, 0]}
                      maxBarSize={32}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="divide-y divide-border">
                {topProducts.map((product, index) => (
                  <div
                    key={product.id}
                    className="flex items-center justify-between gap-4 py-4 first:pt-0 last:pb-0"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-purple-500/10 text-sm font-semibold text-purple-600 dark:text-purple-400">
                        {index + 1}
                      </div>

                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">
                          {product.name}
                        </p>

                        <p className="mt-1 truncate text-xs text-muted-foreground">
                          {product.sku || "No SKU"}
                        </p>
                      </div>
                    </div>

                    <div className="shrink-0 text-right">
                      <p className="text-sm font-semibold">
                        {product.units_sold}{" "}
                        {product.units_sold === 1 ? "unit" : "units"}
                      </p>

                      <p className="mt-1 text-xs text-muted-foreground">
                        {formatCurrency(product.sales_value)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="py-12 text-center">
              <BarChart3
                size={32}
                className="mx-auto mb-3 text-muted-foreground"
              />

              <p className="font-medium">
                No product sales data available
              </p>

              <p className="mt-1 text-sm text-muted-foreground">
                Product performance will appear here when orders are placed.
              </p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
