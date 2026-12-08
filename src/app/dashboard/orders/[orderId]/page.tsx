
"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  ShoppingCart,
  UserRound,
  Building2,
  Mail,
  Phone,
  Package,
  CalendarDays,
  CreditCard,
  FileText,
  Loader2,
  Receipt,
  Hash,
  RefreshCw,
  Pencil,
  Trash2,
  ExternalLink,
} from "lucide-react";

type OrderItem = {
  id: number;
  product_id: number;
  product_name: string;
  sku: string | null;
  unit_price: string | number;
  quantity: number;
  line_total: string | number;
  created_at: string;
};

type Payment = {
  id: number;
  amount: string | number;
  payment_method: string;
  payment_date: string;
  reference_number: string | null;
  notes: string | null;
};

type Order = {
  id: number;
  order_number: string;
  customer_id: number;
  customer_name: string;
  customer_email: string | null;
  customer_company: string | null;
  customer_phone: string | null;
  order_date: string;
  status: string;
  subtotal: string | number;
  discount: string | number;
  tax: string | number;
  total: string | number;
  notes: string | null;
  created_at: string;
  updated_at: string;
  items: OrderItem[];
  payments: Payment[];
  payment_summary: {
    total_paid: string | number;
    outstanding_amount: string | number;
    payment_status: string;
  };
};

function formatCurrency(value: number | string) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);
}

function formatDate(value: string) {
  if (!value) return "—";

  return new Date(value).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function getStatusStyles(status: string) {
  const normalized = status.toLowerCase();

  if (normalized === "completed" || normalized === "delivered") {
    return "bg-green-500/10 text-green-600 border-green-500/20";
  }

  if (normalized === "cancelled" || normalized === "canceled") {
    return "bg-red-500/10 text-red-500 border-red-500/20";
  }

  if (normalized === "pending") {
    return "bg-yellow-500/10 text-yellow-600 border-yellow-500/20";
  }

  if (normalized === "processing" || normalized === "confirmed") {
    return "bg-blue-500/10 text-blue-600 border-blue-500/20";
  }

  return "bg-muted text-muted-foreground border-border";
}

function getPaymentStyles(status: string) {
  if (status === "Paid") {
    return "bg-green-500/10 text-green-600 border-green-500/20";
  }

  if (status === "Partially Paid") {
    return "bg-yellow-500/10 text-yellow-600 border-yellow-500/20";
  }

  return "bg-red-500/10 text-red-500 border-red-500/20";
}

export default function OrderDetailsPage() {
  const params = useParams<{ orderId: string }>();
  const router = useRouter();
  const orderId = params.orderId;

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

const fetchOrder = useCallback(async () => {
  try {
    setLoading(true);
    setError("");

    const response = await fetch(`/api/orders/${orderId}`);
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Failed to load order.");
    }

    if (!data.order) {
      throw new Error("Order information was not returned.");
    }

    setOrder(data.order);
  } catch (err) {
    setError(
      err instanceof Error
        ? err.message
        : "Something went wrong."
    );
  } finally {
    setLoading(false);
  }
}, [orderId]);

const handleDeleteOrder = async () => {
  try {
    setDeleting(true);
    setDeleteError("");

    const response = await fetch(`/api/orders/${orderId}`, {
      method: "DELETE",
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Failed to delete order.");
    }

    router.replace("/dashboard/orders");
    router.refresh();
  } catch (err) {
    setDeleteError(
      err instanceof Error
        ? err.message
        : "Something went wrong while deleting the order."
    );

    setDeleting(false);
  }
};

useEffect(() => {
  if (!orderId) return;

  const controller = new AbortController();

  async function loadOrder() {
    try {
      setError("");

      const response = await fetch(`/api/orders/${orderId}`, {
        signal: controller.signal,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to load order.");
      }

      if (!data.order) {
        throw new Error("Order information was not returned.");
      }

      setOrder(data.order);
    } catch (err) {
      if (controller.signal.aborted) return;

      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong."
      );
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
      }
    }
  }

  loadOrder();

  return () => controller.abort();
}, [orderId]);
  if (loading) {
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
    </div>
  );
}

if (error || !order) {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 text-center">
      <p className="text-sm text-red-500">
        {error || "Order not found."}
      </p>

      <button
        type="button"
        onClick={fetchOrder}
        className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
      >
        <RefreshCw className="h-4 w-4" />
        Try Again
      </button>
    </div>
  );
}
  
  const paymentSummary = order.payment_summary;
  const items = order.items || [];
  const payments = order.payments || [];

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6 lg:p-8">
      {/* Header */}
      <div>
        <Link
          href="/dashboard/orders"
          className="mb-4 inline-flex items-center gap-2 text-sm text-muted-foreground transition hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Orders
        </Link>

        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-500/10">
              <ShoppingCart className="h-5 w-5 text-blue-500" />
            </div>

            <div>
              <h1 className="text-2xl font-semibold tracking-tight">
                {order.order_number}
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                Order details and payment information
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
            href={`/dashboard/orders/${order.id}/edit`}
            className="inline-flex h-9 items-center gap-2 rounded-lg bg-blue-600 px-3 text-sm font-medium text-white transition hover:bg-blue-700"
            >
            <Pencil className="h-4 w-4" />
            Edit Order
            </Link>
            <span
              className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-medium ${getStatusStyles(order.status)}`}
            >
              {order.status}
            </span>

            <span
              className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-medium ${getPaymentStyles(paymentSummary.payment_status)}`}
            >
              {paymentSummary.payment_status}
            </span>
          </div>
        </div>
      </div>

      {/* Order Information */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className="space-y-4 rounded-xl border border-border bg-card p-5 sm:p-6">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-blue-500" />
            <h2 className="font-semibold">Order Information</h2>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-xs text-muted-foreground">Order Number</p>
              <p className="mt-1 font-medium">{order.order_number}</p>
            </div>

            <div>
              <p className="text-xs text-muted-foreground">Order Date</p>
              <p className="mt-1 font-medium">
                {formatDate(order.order_date)}
              </p>
            </div>

            <div>
              <p className="text-xs text-muted-foreground">Products</p>
              <p className="mt-1 font-medium">{items.length}</p>
            </div>

            <div>
              <p className="text-xs text-muted-foreground">Total Quantity</p>
              <p className="mt-1 font-medium">
                {items.reduce(
                  (sum, item) => sum + Number(item.quantity),
                  0
                )}
              </p>
            </div>
          </div>

          <div className="border-t border-border pt-4">
            <p className="text-xs text-muted-foreground">Last Updated</p>
            <p className="mt-1 text-sm font-medium">
              {formatDate(order.updated_at)}
            </p>
          </div>
        </section>

        {/* Customer Details */}
        <section className="space-y-4 rounded-xl border border-border bg-card p-5 sm:p-6">
          <div className="flex items-center gap-2">
            <UserRound className="h-4 w-4 text-blue-500" />
            <h2 className="font-semibold">Customer Details</h2>
          </div>

          <div>
              <Link
                  href={`/dashboard/customers/${order.customer_id}`}
                  className="inline-flex items-center gap-1 text-lg font-semibold text-foreground transition hover:text-blue-600"
              >
                  {order.customer_name}
                  <ExternalLink className="h-4 w-4" />
              </Link>                

            {order.customer_company && (
              <div className="mt-2 flex items-center gap-2 text-sm text-muted-foreground">
                <Building2 className="h-4 w-4 shrink-0" />
                {order.customer_company}
              </div>
            )}
          </div>

          {order.customer_email && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Mail className="h-4 w-4 shrink-0" />
              {order.customer_email}
            </div>
          )}

          {order.customer_phone && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Phone className="h-4 w-4 shrink-0" />
              {order.customer_phone}
            </div>
          )}

          <div className="border-t border-border pt-4">
            <p className="text-xs text-muted-foreground">Customer ID</p>
            <p className="mt-1 text-sm font-medium">
              #{order.customer_id}
            </p>
          </div>
        </section>
      </div>

      {/* Products */}
      <section className="space-y-5 rounded-xl border border-border bg-card p-5 sm:p-6">
        <div className="flex items-center gap-2">
          <Package className="h-4 w-4 text-blue-500" />
          <h2 className="font-semibold">Ordered Products</h2>
        </div>

        {items.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
            No products found for this order.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-border">
            <table className="w-full min-w-[650px] text-sm">
              <thead className="bg-muted/50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Product
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Unit Price
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Quantity
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Line Total
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-border">
                {items.map((item) => (
                  <tr
                    key={item.id}
                    className="transition hover:bg-muted/30"
                  >
                    <td className="px-4 py-4">
                      <Link
                      href={`/dashboard/products/${item.product_id}`}
                      className="inline-flex items-center gap-1 font-medium text-foreground transition hover:text-blue-600"
                      >
                      {item.product_name}
                      <ExternalLink className="h-3.5 w-3.5" />
                      </Link>
                      {item.sku && (
                        <p className="mt-1 text-xs text-muted-foreground">
                          SKU: {item.sku}
                        </p>
                      )}
                    </td>

                    <td className="px-4 py-4 whitespace-nowrap">
                      {formatCurrency(item.unit_price)}
                    </td>

                    <td className="px-4 py-4">
                      {item.quantity}
                    </td>

                    <td className="px-4 py-4 text-right font-medium whitespace-nowrap">
                      {formatCurrency(item.line_total)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Payment and Order Summary */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Order Summary */}
        <section className="space-y-4 rounded-xl border border-border bg-card p-5 sm:p-6">
          <div className="flex items-center gap-2">
            <Receipt className="h-4 w-4 text-blue-500" />
            <h2 className="font-semibold">Order Summary</h2>
          </div>

          <div className="space-y-3">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Subtotal</span>
              <span>{formatCurrency(order.subtotal)}</span>
            </div>

            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Discount</span>
              <span>{formatCurrency(order.discount)}</span>
            </div>

            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Tax</span>
              <span>{formatCurrency(order.tax)}</span>
            </div>

            <div className="flex items-center justify-between border-t border-border pt-4">
              <span className="font-semibold">Order Total</span>
              <span className="text-xl font-bold text-blue-600">
                {formatCurrency(order.total)}
              </span>
            </div>
          </div>

          {order.notes && (
            <div className="border-t border-border pt-4">
              <p className="text-xs font-medium text-muted-foreground">
                Order Notes
              </p>
              <p className="mt-2 whitespace-pre-wrap text-sm">
                {order.notes}
              </p>
            </div>
          )}
        </section>

        {/* Payment Summary */}
        <section className="space-y-4 rounded-xl border border-border bg-card p-5 sm:p-6">
          <div className="flex items-center gap-2">
            <CreditCard className="h-4 w-4 text-blue-500" />
            <h2 className="font-semibold">Payment Summary</h2>
          </div>

          <div className="space-y-4">
            <div className="rounded-lg bg-muted/40 p-4">
              <p className="text-xs text-muted-foreground">Total Paid</p>
              <p className="mt-1 text-xl font-semibold text-green-600">
                {formatCurrency(paymentSummary.total_paid)}
              </p>
            </div>

            <div className="rounded-lg bg-muted/40 p-4">
              <p className="text-xs text-muted-foreground">
                Outstanding Balance
              </p>
              <p className="mt-1 text-xl font-semibold">
                {formatCurrency(paymentSummary.outstanding_amount)}
              </p>
            </div>

            <div className="flex items-center justify-between border-t border-border pt-3">
              <span className="text-sm text-muted-foreground">
                Payment Status
              </span>

              <span
                className={`rounded-full border px-3 py-1 text-xs font-medium ${getPaymentStyles(paymentSummary.payment_status)}`}
              >
                {paymentSummary.payment_status}
              </span>
            </div>
          </div>
        </section>
      </div>

      {/* Payment History */}
      <section className="space-y-5 rounded-xl border border-border bg-card p-5 sm:p-6">
        <div className="flex items-center gap-2">
          <CreditCard className="h-4 w-4 text-blue-500" />
          <h2 className="font-semibold">Payment History</h2>
        </div>

        {payments.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border px-4 py-10 text-center">
            <CreditCard className="mx-auto mb-3 h-8 w-8 text-muted-foreground" />
            <p className="font-medium">No payments recorded</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Payments made against this order will appear here.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {payments.map((payment) => (
              <div
                key={payment.id}
                className="flex flex-col justify-between gap-3 rounded-lg border border-border p-4 sm:flex-row sm:items-center"
              >
                <div className="space-y-1">
                  <p className="font-medium">
                    {payment.payment_method}
                  </p>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <CalendarDays className="h-3.5 w-3.5" />
                      {formatDate(payment.payment_date)}
                    </span>

                    {payment.reference_number && (
                      <span className="inline-flex items-center gap-1">
                        <Hash className="h-3.5 w-3.5" />
                        {payment.reference_number}
                      </span>
                    )}
                  </div>

                  {payment.notes && (
                    <p className="pt-1 text-xs text-muted-foreground">
                      {payment.notes}
                    </p>
                  )}
                </div>

                <p className="text-lg font-semibold text-green-600">
                  {formatCurrency(payment.amount)}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Footer */}
      <div className="flex justify-end border-t border-border pt-4">
        <button
          type="button"
          onClick={() => router.push("/dashboard/orders")}
          className="inline-flex h-10 items-center gap-2 rounded-lg border border-border px-4 text-sm font-medium transition hover:bg-accent"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Orders
        </button>
      </div>
{/* Danger Zone */}
<section className="rounded-xl border border-red-500/20 bg-card p-5 sm:p-6">
  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
    <div>
      <h2 className="font-semibold text-red-500">
        Danger Zone
      </h2>

      <p className="mt-1 text-sm text-muted-foreground">
        Permanently delete this order and its associated product records.
        This action cannot be undone.
      </p>

      {payments.length > 0 && (
        <p className="mt-2 text-xs text-yellow-600">
          This order has payment records and cannot be deleted.
        </p>
      )}
    </div>

    <button
      type="button"
      disabled={payments.length > 0}
      onClick={() => {
        setDeleteError("");
        setShowDeleteDialog(true);
      }}
      className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-lg bg-red-600 px-4 text-sm font-medium text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-40"
    >
      <Trash2 className="h-4 w-4" />
      Delete Order
    </button>
  </div>
</section>

{/* Delete Confirmation Dialog */}
{showDeleteDialog && (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-order-title"
      className="w-full max-w-md rounded-xl border border-border bg-card p-6 shadow-xl"
    >
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-500/10">
        <Trash2 className="h-6 w-6 text-red-500" />
      </div>

      <h2
        id="delete-order-title"
        className="text-lg font-semibold"
      >
        Delete Order?
      </h2>

      <p className="mt-2 text-sm leading-6 text-muted-foreground">
        Are you sure you want to permanently delete order{" "}
        <span className="font-semibold text-foreground">
          {order.order_number}
        </span>
        ? This action cannot be undone.
      </p>

      {deleteError && (
        <div className="mt-4 rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-500">
          {deleteError}
        </div>
      )}

      <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <button
          type="button"
          disabled={deleting}
          onClick={() => setShowDeleteDialog(false)}
          className="h-10 rounded-lg border border-border px-4 text-sm font-medium transition hover:bg-accent disabled:opacity-50"
        >
          Keep Order
        </button>

        <button
          type="button"
          disabled={deleting}
          onClick={handleDeleteOrder}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-red-600 px-4 text-sm font-medium text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {deleting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Deleting...
            </>
          ) : (
            <>
              <Trash2 className="h-4 w-4" />
              Confirm Delete
            </>
          )}
        </button>
      </div>
    </div>
  </div>
)}

    </div>
  );
}
