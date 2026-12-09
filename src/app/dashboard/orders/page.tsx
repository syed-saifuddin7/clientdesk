
"use client";

import { useEffect, useState } from "react";

import {
  useTable,
  tableFeatures,
  columnFilteringFeature,
  globalFilteringFeature,
  rowSortingFeature,
  createFilteredRowModel,
  createSortedRowModel,
  sortFn_alphanumeric,
} from "@tanstack/react-table";

import type { ColumnDef } from "@tanstack/react-table";

import { useRouter } from "next/navigation";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import {
  ArrowUpDown,
  Search,
  Plus,
  Filter,
  RotateCcw,
  ShoppingCart,
  PackageCheck,
  Clock,
  IndianRupee,
} from "lucide-react";

import Link from "next/link";
import { Button } from "@/components/ui/button";

type Order = {
  id: number | string;
  order_number: string;
  customer_id: number | string;
  customer_name: string;
  customer_email: string;
  customer_company: string;
  order_date: string;
  status:
    | "Draft"
    | "Pending"
    | "Confirmed"
    | "Processing"
    | "Shipped"
    | "Delivered"
    | "Cancelled";
  subtotal: string | number;
  discount: string | number;
  tax: string | number;
  total: string | number;
  notes: string | null;
  item_count: number;
  paid_amount: string | number;
  outstanding_amount: string | number;
  payment_status: "Unpaid" | "Partially Paid" | "Paid";
  created_at: string;
  updated_at: string;
};

const features = tableFeatures({
  columnFilteringFeature,
  globalFilteringFeature,
  rowSortingFeature,

  filteredRowModel: createFilteredRowModel(),
  sortedRowModel: createSortedRowModel(),

  sortFns: {
    alphanumeric: sortFn_alphanumeric,
  },
});

const currencyFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2,
});

function formatCurrency(value: string | number) {
  return currencyFormatter.format(Number(value) || 0);
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function getStatusStyle(status: Order["status"]) {
  switch (status) {
    case "Draft":
      return "bg-gray-500/10 text-gray-700 dark:text-gray-400";
    case "Pending":
      return "bg-yellow-500/10 text-yellow-700 dark:text-yellow-400";
    case "Confirmed":
      return "bg-blue-500/10 text-blue-700 dark:text-blue-400";
    case "Processing":
      return "bg-purple-500/10 text-purple-700 dark:text-purple-400";
    case "Shipped":
      return "bg-indigo-500/10 text-indigo-700 dark:text-indigo-400";
    case "Delivered":
      return "bg-green-500/10 text-green-700 dark:text-green-400";
    case "Cancelled":
      return "bg-red-500/10 text-red-700 dark:text-red-400";
    default:
      return "bg-gray-500/10 text-gray-700 dark:text-gray-400";
  }
}

function getPaymentStatusStyle(status: Order["payment_status"]) {
  switch (status) {
    case "Paid":
      return "bg-green-500/10 text-green-700 dark:text-green-400";
    case "Partially Paid":
      return "bg-yellow-500/10 text-yellow-700 dark:text-yellow-400";
    case "Unpaid":
      return "bg-red-500/10 text-red-700 dark:text-red-400";
    default:
      return "bg-gray-500/10 text-gray-700 dark:text-gray-400";
  }
}

export default function OrdersPage() {
  const router = useRouter();

  const [orderList, setOrderList] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState("");

  // Filter states
  const [statusFilter, setStatusFilter] = useState("All");
  const [paymentFilter, setPaymentFilter] = useState("All");
  const [dateSort, setDateSort] = useState("newest");

  // Pagination states
  const [pageIndex, setPageIndex] = useState(0);
  const pageSize = 5;

  // Fetch orders
  useEffect(() => {
    let ignore = false;

    async function fetchOrders() {
      try {
        const response = await fetch("/api/orders");

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || "Failed to fetch orders");
        }

        if (!ignore) {
          setOrderList(data.orders || []);
          setFetchError("");
        }
      } catch (error) {
        if (!ignore) {
          setFetchError(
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

    fetchOrders();

    return () => {
      ignore = true;
    };
  }, []);

  // Apply filters and date sorting
  const filteredOrders = orderList
    .filter((order) => {
      const matchesStatus =
        statusFilter === "All" ||
        order.status === statusFilter;

      const matchesPayment =
        paymentFilter === "All" ||
        order.payment_status === paymentFilter;

      return matchesStatus && matchesPayment;
    })
    .sort((a, b) => {
      const dateA = new Date(a.order_date).getTime();
      const dateB = new Date(b.order_date).getTime();

      return dateSort === "newest"
        ? dateB - dateA
        : dateA - dateB;
    });

  // Summary calculations
  const totalOrders = orderList.length;

  const activeOrders = orderList.filter(
    (order) =>
      !["Delivered", "Cancelled"].includes(order.status)
  ).length;

  const deliveredOrders = orderList.filter(
    (order) => order.status === "Delivered"
  ).length;

  const totalOutstanding = orderList.reduce(
    (total, order) =>
      total + (Number(order.outstanding_amount) || 0),
    0
  );

  // Table columns
  const columns: ColumnDef<typeof features, Order>[] = [
    {
      accessorKey: "order_number",
      header: "Order",
      sortFn: "alphanumeric",
      cell: (info) => {
        const order = info.row.original;

        return (
          <div>
            <Link
              href={`/dashboard/orders/${order.id}`}
              className="font-medium text-foreground transition-colors hover:text-blue-500 hover:underline"
            >
              {order.order_number}
            </Link>

            <p className="mt-1 text-xs text-muted-foreground">
              {order.item_count}{" "}
              {order.item_count === 1 ? "item" : "items"}
            </p>
          </div>
        );
      },
    },
    {
      accessorKey: "customer_name",
      header: "Customer",
      sortFn: "alphanumeric",
      cell: (info) => {
        const order = info.row.original;

        return (
          <div>
            <Link
              href={`/dashboard/customers/${order.customer_id}`}
              className="font-medium text-foreground transition-colors hover:text-blue-500 hover:underline"
            >
              {order.customer_name}
            </Link>

            <p className="mt-1 text-xs text-muted-foreground">
              {order.customer_company || order.customer_email}
            </p>
          </div>
        );
      },
    },
    {
      accessorKey: "order_date",
      header: "Order Date",
      cell: (info) => (
        <span className="text-sm">
          {formatDate(info.getValue() as string)}
        </span>
      ),
    },
    {
      accessorKey: "status",
      header: "Order Status",
      cell: (info) => {
        const status = info.getValue() as Order["status"];

        return (
          <span
            className={`rounded-full px-3 py-1 text-xs font-medium ${getStatusStyle(status)}`}
          >
            {status}
          </span>
        );
      },
    },
    {
      accessorKey: "total",
      header: "Total Amount",
      cell: (info) => (
        <span className="font-medium">
          {formatCurrency(info.getValue() as string | number)}
        </span>
      ),
    },
    {
      accessorKey: "payment_status",
      header: "Payment",
      cell: (info) => {
        const status = info.getValue() as Order["payment_status"];

        return (
          <span
            className={`rounded-full px-3 py-1 text-xs font-medium ${getPaymentStatusStyle(status)}`}
          >
            {status}
          </span>
        );
      },
    },
  ];

  // TanStack table: filtering and sorting only
  const table = useTable(
    {
      features,
      columns,
      data: filteredOrders,

      globalFilterFn: (row, _columnId, filterValue) => {
        const order = row.original;

        const searchableText = [
          order.order_number,
          order.customer_name,
          order.customer_email,
          order.customer_company,
          order.status,
          order.payment_status,
        ]
          .join(" ")
          .toLowerCase();

        return searchableText.includes(
          String(filterValue ?? "").toLowerCase()
        );
      },
    },
    (state) => state
  );

  // Get filtered and sorted rows
  const allRows = table.getRowModel().rows;

  // Calculate pagination
  const pageCount = Math.max(
    Math.ceil(allRows.length / pageSize),
    1
  );

  // Get current page rows
  const paginatedRows = allRows.slice(
    pageIndex * pageSize,
    (pageIndex + 1) * pageSize
  );

  // Reset filters and search
  const resetFilters = () => {
    setStatusFilter("All");
    setPaymentFilter("All");
    setDateSort("newest");

    table.setGlobalFilter("");
    setPageIndex(0);
  };

  return (
    <div className="space-y-8">

      {/* Page Heading */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">
          Orders
        </h1>

        <p className="mt-2 text-muted-foreground">
          Manage and track all your customer orders in one place.
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

        <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-muted-foreground">
              Total Orders
            </p>
            <ShoppingCart size={19} className="text-blue-500" />
          </div>

          <p className="mt-3 text-2xl font-bold">
            {totalOrders}
          </p>

          <p className="mt-1 text-xs text-muted-foreground">
            All orders created
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-muted-foreground">
              In Progress
            </p>
            <Clock size={19} className="text-yellow-500" />
          </div>

          <p className="mt-3 text-2xl font-bold">
            {activeOrders}
          </p>

          <p className="mt-1 text-xs text-muted-foreground">
            Orders not yet completed
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-muted-foreground">
              Delivered
            </p>
            <PackageCheck size={19} className="text-green-500" />
          </div>

          <p className="mt-3 text-2xl font-bold">
            {deliveredOrders}
          </p>

          <p className="mt-1 text-xs text-muted-foreground">
            Successfully delivered orders
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-muted-foreground">
              Outstanding
            </p>
            <IndianRupee size={19} className="text-red-500" />
          </div>

          <p className="mt-3 text-2xl font-bold">
            {formatCurrency(totalOutstanding)}
          </p>

          <p className="mt-1 text-xs text-muted-foreground">
            Remaining amount to collect
          </p>
        </div>

      </div>

      {/* Orders Table */}
      <div className="overflow-hidden rounded-xl border border-border bg-card text-card-foreground shadow-sm">

        {/* Table Header */}
        <div className="flex flex-col gap-4 p-5 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-xl font-semibold">
              All Orders
            </h2>

            <p className="mt-1 text-sm text-muted-foreground">
              {table.getFilteredRowModel().rows.length} orders found
            </p>
          </div>

          <div className="flex w-full flex-col gap-3 sm:flex-row md:w-auto">
            <div className="relative w-full md:w-80">
              <Search
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
              />

              <input
                type="text"
                placeholder="Search orders..."
                value={table.state.globalFilter ?? ""}
                onChange={(event) => {
                  table.setGlobalFilter(event.target.value);
                  setPageIndex(0);
                }}
                className="w-full rounded-lg border border-input bg-background py-2.5 pl-10 pr-4 text-sm text-foreground outline-none placeholder:text-muted-foreground focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
              />
            </div>

            <Button
              onClick={() => router.push("/dashboard/orders/new")}
              className="inline-flex shrink-0 flex-row items-center justify-center gap-2 whitespace-nowrap bg-blue-500 text-white transition hover:bg-blue-600 focus:ring-2 focus:ring-blue-500/50"
            >
              <Plus size={18} className="shrink-0" />
              <span>Create Order</span>
            </Button>
          </div>
        </div>

        {/* Advanced Filters */}
        <div className="border-y border-border bg-muted/30 p-5">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Filter size={17} className="text-muted-foreground" />
              <h3 className="text-sm font-semibold">
                Advanced Filters
              </h3>
            </div>

            <button
              type="button"
              onClick={resetFilters}
              className="flex h-10 items-center justify-center gap-2 rounded-lg border border-border px-4 py-2 text-sm font-medium text-blue-500 transition hover:bg-accent"
            >
              <RotateCcw size={13} />
              Reset Filters
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">

            {/* Order Status */}
            <div className="space-y-2">
              <label className="text-xs font-medium text-muted-foreground">
                Order Status
              </label>

              <select
                value={statusFilter}
                onChange={(event) => {
                  setStatusFilter(event.target.value);
                  setPageIndex(0);
                }}
                className="w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm text-foreground outline-none focus:ring-2 focus:ring-blue-500/20"
              >
                <option value="All">All Statuses</option>
                <option value="Draft">Draft</option>
                <option value="Pending">Pending</option>
                <option value="Confirmed">Confirmed</option>
                <option value="Processing">Processing</option>
                <option value="Shipped">Shipped</option>
                <option value="Delivered">Delivered</option>
                <option value="Cancelled">Cancelled</option>
              </select>
            </div>

            {/* Payment Status */}
            <div className="space-y-2">
              <label className="text-xs font-medium text-muted-foreground">
                Payment Status
              </label>

              <select
                value={paymentFilter}
                onChange={(event) => {
                  setPaymentFilter(event.target.value);
                  setPageIndex(0);
                }}
                className="w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm text-foreground outline-none focus:ring-2 focus:ring-blue-500/20"
              >
                <option value="All">All Payment Statuses</option>
                <option value="Unpaid">Unpaid</option>
                <option value="Partially Paid">Partially Paid</option>
                <option value="Paid">Paid</option>
              </select>
            </div>

            {/* Date Sorting */}
            <div className="space-y-2">
              <label className="text-xs font-medium text-muted-foreground">
                Order Date
              </label>

              <select
                value={dateSort}
                onChange={(event) => {
                  setDateSort(event.target.value);
                  setPageIndex(0);
                }}
                className="w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm text-foreground outline-none focus:ring-2 focus:ring-blue-500/20"
              >
                <option value="newest">Newest First</option>
                <option value="oldest">Oldest First</option>
              </select>
            </div>

          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="bg-muted/70">
              {table.getHeaderGroups().map((headerGroup) => (
                <TableRow key={headerGroup.id}>
                  {headerGroup.headers.map((header) => (
                    <TableHead
                      key={header.id}
                      className="text-muted-foreground"
                    >
                      {header.isPlaceholder ? null : (
                        <div
                          className={`flex items-center gap-2 ${
                            header.column.getCanSort()
                              ? "cursor-pointer select-none"
                              : ""
                          }`}
                          onClick={header.column.getToggleSortingHandler()}
                        >
                          <table.FlexRender header={header} />

                          {header.column.getCanSort() && (
                            <ArrowUpDown size={14} />
                          )}
                        </div>
                      )}
                    </TableHead>
                  ))}
                </TableRow>
              ))}
            </TableHeader>

            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell
                    colSpan={columns.length}
                    className="h-24 text-center text-muted-foreground"
                  >
                    Loading orders...
                  </TableCell>
                </TableRow>
              ) : fetchError ? (
                <TableRow>
                  <TableCell
                    colSpan={columns.length}
                    className="h-24 text-center text-red-600 dark:text-red-400"
                  >
                    {fetchError}
                  </TableCell>
                </TableRow>
              ) : paginatedRows.length > 0 ? (
                paginatedRows.map((row) => (
                  <TableRow
                    key={row.id}
                    className="transition-colors hover:bg-muted/60"
                  >
                    {row.getAllCells().map((cell) => (
                      <TableCell key={cell.id}>
                        <table.FlexRender cell={cell} />
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell
                    colSpan={columns.length}
                    className="h-24 text-center text-muted-foreground"
                  >
                    No orders found. Try changing your filters.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between border-t border-border p-4">
          <p className="text-sm text-muted-foreground">
            Page {pageIndex + 1} of {pageCount}
          </p>

          <div className="flex gap-2">
            <button
              onClick={() =>
                setPageIndex((previous) =>
                  Math.max(previous - 1, 0)
                )
              }
              disabled={pageIndex === 0}
              className="rounded-lg border border-border bg-background px-4 py-2 text-sm transition hover:bg-accent disabled:cursor-not-allowed disabled:opacity-40"
            >
              Previous
            </button>

            <button
              onClick={() =>
                setPageIndex((previous) =>
                  Math.min(previous + 1, pageCount - 1)
                )
              }
              disabled={pageIndex >= pageCount - 1}
              className="rounded-lg border border-border bg-background px-4 py-2 text-sm transition hover:bg-accent disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
