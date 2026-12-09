"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Users,
  Package,
  ShoppingCart,
  IndianRupee,
  UserPlus,
  ArrowRight,
  Building2,
  Clock,
  Cog,
  CheckCircle2,
  XCircle,
  TrendingUp,
  Trophy,
} from "lucide-react";

type DashboardData = {
  summary: {
    totalCustomers: number;
    totalProducts: number;
    totalOrders: number;
    totalRevenue: number;
  };

  orderStatus: {
    pending: number;
    processing: number;
    delivered: number;
    cancelled: number;
  };

  recentOrders: {
    id: number | string;
    order_number: string;
    order_date: string;
    status: string;
    total: string | number;
    customer_name: string;
  }[];

  topCustomers: {
    id: number | string;
    name: string;
    company: string;
    total_orders: number;
    total_spent: string | number;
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

const formatDate = (date: string) => {
  return new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const getStatusStyle = (status: string) => {
  switch (status) {
    case "Pending":
      return "bg-yellow-500/10 text-yellow-700 dark:text-yellow-400";

    case "Processing":
      return "bg-blue-500/10 text-blue-700 dark:text-blue-400";

    case "Confirmed":
      return "bg-indigo-500/10 text-indigo-700 dark:text-indigo-400";

    case "Shipped":
      return "bg-purple-500/10 text-purple-700 dark:text-purple-400";

    case "Delivered":
      return "bg-green-500/10 text-green-700 dark:text-green-400";

    case "Cancelled":
      return "bg-red-500/10 text-red-700 dark:text-red-400";

    default:
      return "bg-muted text-muted-foreground";
  }
};

export default function Dashboard() {
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const router = useRouter();
  useEffect(() => {
    let ignore = false;

    async function fetchDashboard() {
      try {
        const response = await fetch("/api/dashboard");

        if (!response.ok) {
          const data = await response.json();
          throw new Error(data.error || "Failed to load dashboard data");
        }

        const data: DashboardData = await response.json();

        if (!ignore) {
          setDashboard(data);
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

    fetchDashboard();

    return () => {
      ignore = true;
    };
  }, []);

  const summaryCards = [
    {
      title: "Total Customers",
      value: dashboard?.summary.totalCustomers ?? 0,
      icon: Users,
      color: "text-blue-500 dark:text-blue-400",
      iconBackground: "bg-blue-500/10",
    },
    {
      title: "Total Products",
      value: dashboard?.summary.totalProducts ?? 0,
      icon: Package,
      color: "text-purple-500 dark:text-purple-400",
      iconBackground: "bg-purple-500/10",
    },
    {
      title: "Total Orders",
      value: dashboard?.summary.totalOrders ?? 0,
      icon: ShoppingCart,
      color: "text-green-600 dark:text-green-400",
      iconBackground: "bg-green-500/10",
    },
    {
      title: "Total Order Revenue",
      value: dashboard
        ? formatCurrency(dashboard.summary.totalRevenue)
        : "₹0",
      icon: IndianRupee,
      color: "text-orange-500 dark:text-orange-400",
      iconBackground: "bg-orange-500/10",
    },
  ];

  const orderStatusCards = [
    {
      title: "Pending",
      value: dashboard?.orderStatus.pending ?? 0,
      icon: Clock,
      color: "text-yellow-600 dark:text-yellow-400",
      background: "bg-yellow-500/10",
    },
    {
      title: "Processing",
      value: dashboard?.orderStatus.processing ?? 0,
      icon: Cog,
      color: "text-blue-600 dark:text-blue-400",
      background: "bg-blue-500/10",
    },
    {
      title: "Delivered",
      value: dashboard?.orderStatus.delivered ?? 0,
      icon: CheckCircle2,
      color: "text-green-600 dark:text-green-400",
      background: "bg-green-500/10",
    },
    {
      title: "Cancelled",
      value: dashboard?.orderStatus.cancelled ?? 0,
      icon: XCircle,
      color: "text-red-600 dark:text-red-400",
      background: "bg-red-500/10",
    },
  ];

  return (
    <div className="space-y-8">
      {/* Welcome Heading */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">
          Dashboard Overview
        </h1>

        <p className="mt-2 text-muted-foreground">
          Here`&apos`s what`&apos`s happening with your business today.
        </p>
      </div>

      {/* Error Message */}
      {error && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-600 dark:text-red-400">
          {error}
        </div>
      )}

      {/* Main Summary Cards */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {summaryCards.map((card) => {
          const Icon = card.icon;

          return (
            <div
              key={card.title}
              className="rounded-xl border border-border bg-card p-5 text-card-foreground shadow-sm transition-colors"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-muted-foreground">
                  {card.title}
                </p>

                <div className={`rounded-lg p-2.5 ${card.iconBackground}`}>
                  <Icon className={card.color} size={21} />
                </div>
              </div>

              <h2 className="mt-4 text-2xl font-bold">
                {isLoading ? "..." : card.value}
              </h2>
            </div>
          );
        })}
      </div>

      {/* Order Status Overview */}
      <div>
        <h2 className="mb-4 text-xl font-semibold">
          Order Overview
        </h2>

        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {orderStatusCards.map((card) => {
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

                  <div className={`rounded-lg p-2 ${card.background}`}>
                    <Icon className={card.color} size={19} />
                  </div>
                </div>

                <h3 className="mt-3 text-2xl font-bold">
                  {isLoading ? "..." : card.value}
                </h3>
              </div>
            );
          })}
        </div>
      </div>

      {/* Quick Actions */}
      <div>
        <h2 className="mb-4 text-xl font-semibold">
          Quick Actions
        </h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Link
            href="/dashboard/customers"
            className="flex items-center justify-between gap-4 rounded-xl border border-border bg-card p-5 text-card-foreground shadow-sm transition hover:border-blue-500/50 hover:bg-accent"
          >
            <div className="flex items-center gap-4">
              <div className="rounded-lg bg-blue-500/10 p-3">
                <UserPlus
                  className="text-blue-500 dark:text-blue-400"
                  size={22}
                />
              </div>

              <div>
                <p className="font-semibold">Manage Customers</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Add, edit and manage your customers
                </p>
              </div>
            </div>

            <ArrowRight size={18} className="shrink-0 text-muted-foreground" />
          </Link>

          <Link
            href="/dashboard/analytics"
            className="flex items-center justify-between gap-4 rounded-xl border border-border bg-card p-5 text-card-foreground shadow-sm transition hover:border-blue-500/50 hover:bg-accent"
          >
            <div className="flex items-center gap-4">
              <div className="rounded-lg bg-purple-500/10 p-3">
                <Building2
                  className="text-purple-500 dark:text-purple-400"
                  size={22}
                />
              </div>

              <div>
                <p className="font-semibold">View Analytics</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Explore your business insights
                </p>
              </div>
            </div>

            <ArrowRight size={18} className="shrink-0 text-muted-foreground" />
          </Link>
        </div>
      </div>

      {/* Recent Orders */}
      <div className="overflow-hidden rounded-xl border border-border bg-card text-card-foreground shadow-sm">
        <div className="flex items-center justify-between gap-3 border-b border-border p-5">
          <div>
            <h2 className="text-xl font-semibold">
              Recent Orders
            </h2>

            <p className="mt-1 text-sm text-muted-foreground">
              Your latest order activity
            </p>
          </div>

          <Link
            href="/dashboard/orders"
            className="flex items-center gap-2 text-sm font-medium text-blue-500 hover:text-blue-600 dark:text-blue-400 dark:hover:text-blue-300"
          >
            View All
            <ArrowRight size={16} />
          </Link>
        </div>

        {isLoading ? (
          <p className="p-6 text-center text-muted-foreground">
            Loading orders...
          </p>
        ) : error ? (
          <p className="p-6 text-center text-muted-foreground">
            Unable to load recent orders.
          </p>
        ) : !dashboard?.recentOrders.length ? (
          <div className="p-10 text-center">
            <ShoppingCart
              size={32}
              className="mx-auto mb-3 text-muted-foreground"
            />

            <p className="font-medium">No orders yet</p>

            <p className="mt-1 text-sm text-muted-foreground">
              Your recent orders will appear here.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-muted-foreground">
                  <th className="px-5 py-3 font-medium">Order</th>
                  <th className="px-5 py-3 font-medium">Customer</th>
                  <th className="px-5 py-3 font-medium">Date</th>
                  <th className="px-5 py-3 font-medium">Amount</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-border">
                {dashboard.recentOrders.map((order) => (
                  <tr
                    key={order.id}
                    onClick={() => router.push(`/dashboard/orders/${order.id}`)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        router.push(`/dashboard/orders/${order.id}`);
                      }
                    }}
                    tabIndex={0}
                    role="link"
                    className="cursor-pointer transition hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                  >
                    <td className="whitespace-nowrap px-5 py-4 font-medium">
                      {order.order_number}
                    </td>

                    <td className="whitespace-nowrap px-5 py-4">
                      {order.customer_name}
                    </td>

                    <td className="whitespace-nowrap px-5 py-4 text-muted-foreground">
                      {formatDate(order.order_date)}
                    </td>

                    <td className="whitespace-nowrap px-5 py-4 font-medium">
                      {formatCurrency(order.total)}
                    </td>

                    <td className="whitespace-nowrap px-5 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-medium ${getStatusStyle(order.status)}`}
                      >
                        {order.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Top Customers and Top Products */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">

        {/* Top Customers */}
        <div className="overflow-hidden rounded-xl border border-border bg-card text-card-foreground shadow-sm">
          <div className="flex items-center justify-between border-b border-border p-5">
            <div>
              <h2 className="text-xl font-semibold">
                Top Customers
              </h2>

              <p className="mt-1 text-sm text-muted-foreground">
                Customers ranked by total order value
              </p>
            </div>

            <div className="rounded-lg bg-yellow-500/10 p-2.5">
              <Trophy
                size={20}
                className="text-yellow-600 dark:text-yellow-400"
              />
            </div>
          </div>

          {isLoading ? (
            <p className="p-6 text-center text-muted-foreground">
              Loading customers...
            </p>
          ) : error ? (
            <p className="p-6 text-center text-muted-foreground">
              Unable to load top customers.
            </p>
          ) : !dashboard?.topCustomers.length ? (
            <p className="p-8 text-center text-sm text-muted-foreground">
              No customer sales data available yet.
            </p>
          ) : (
            <div className="divide-y divide-border">
              {dashboard.topCustomers.map((customer, index) => (
                <Link
                  href={`/dashboard/customers/${customer.id}`}
                  key={customer.id}
                  className="flex items-center justify-between gap-4 p-5 transition hover:bg-accent"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-blue-500/10 text-sm font-semibold text-blue-600 dark:text-blue-400">
                      {index + 1}
                    </div>

                    <div className="min-w-0">
                      <p className="truncate font-medium">
                        {customer.name}
                      </p>

                      <p className="mt-1 truncate text-xs text-muted-foreground">
                        {customer.company}
                      </p>
                    </div>
                  </div>

                  <div className="shrink-0 text-right">
                    <p className="font-semibold">
                      {formatCurrency(customer.total_spent)}
                    </p>

                    <p className="mt-1 text-xs text-muted-foreground">
                      {customer.total_orders}{" "}
                      {customer.total_orders === 1 ? "order" : "orders"}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Top-Selling Products */}
        <div className="overflow-hidden rounded-xl border border-border bg-card text-card-foreground shadow-sm">
          <div className="flex items-center justify-between border-b border-border p-5">
            <div>
              <h2 className="text-xl font-semibold">
                Top-Selling Products
              </h2>

              <p className="mt-1 text-sm text-muted-foreground">
                Products ranked by units sold
              </p>
            </div>

            <div className="rounded-lg bg-green-500/10 p-2.5">
              <TrendingUp
                size={20}
                className="text-green-600 dark:text-green-400"
              />
            </div>
          </div>

          {isLoading ? (
            <p className="p-6 text-center text-muted-foreground">
              Loading products...
            </p>
          ) : error ? (
            <p className="p-6 text-center text-muted-foreground">
              Unable to load top products.
            </p>
          ) : !dashboard?.topProducts.length ? (
            <p className="p-8 text-center text-sm text-muted-foreground">
              No product sales data available yet.
            </p>
          ) : (
            <div className="divide-y divide-border">
              {dashboard.topProducts.map((product, index) => (
                <Link
                  href={`/dashboard/products/${product.id}`}
                  key={product.id}
                  className="flex items-center justify-between gap-4 p-5 transition hover:bg-accent"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-purple-500/10 text-sm font-semibold text-purple-600 dark:text-purple-400">
                      {index + 1}
                    </div>

                    <div className="min-w-0">
                      <p className="truncate font-medium">
                        {product.name}
                      </p>

                      <p className="mt-1 truncate text-xs text-muted-foreground">
                        {product.sku || "No SKU"}
                      </p>
                    </div>
                  </div>

                  <div className="shrink-0 text-right">
                    <p className="font-semibold">
                      {product.units_sold}{" "}
                      {product.units_sold === 1 ? "unit" : "units"}
                    </p>

                    <p className="mt-1 text-xs text-muted-foreground">
                      {formatCurrency(product.sales_value)}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
