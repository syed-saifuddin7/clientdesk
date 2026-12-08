
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Save,
  Loader2,
  ShoppingCart,
  UserRound,
  Package,
  Trash2,
  FileText,
  Receipt,
} from "lucide-react";

type Customer = {
  id: number;
  name: string;
  email?: string | null;
  company?: string | null;
};

type Product = {
  id: number;
  name: string;
  sku?: string | null;
  price: string | number;
  stock?: number;
};

type OrderItem = {
  id: number;
  product_id: number;
  product_name: string;
  sku: string | null;
  unit_price: string | number;
  quantity: number;
  line_total: string | number;
};

type Order = {
  id: number;
  order_number: string;
  customer_id: number;
  status: string;
  subtotal: string | number;
  discount: string | number;
  tax: string | number;
  total: string | number;
  notes: string | null;
  items: OrderItem[];
  payments?: { id: number; amount: string | number }[];
  payment_summary?: {
    total_paid: string | number;
    outstanding_amount: string | number;
    payment_status: string;
  };
};

type EditableItem = {
  product_id: number;
  product_name: string;
  sku: string | null;
  unit_price: number;
  quantity: number;
};

const statuses = [
  "Draft",
  "Pending",
  "Confirmed",
  "Processing",
  "Shipped",
  "Delivered",
];

function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(value || 0);
}

export default function EditOrderPage() {
  const params = useParams<{ orderId: string }>();
  const router = useRouter();
  const orderId = params.orderId;

  const [order, setOrder] = useState<Order | null>(null);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [products, setProducts] = useState<Product[]>([]);

  const [customerId, setCustomerId] = useState("");
  const [status, setStatus] = useState("Pending");
  const [items, setItems] = useState<EditableItem[]>([]);
  const [discount, setDiscount] = useState("0");
  const [tax, setTax] = useState("0");
  const [notes, setNotes] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [showCancelDialog, setShowCancelDialog] = useState(false);
  const [cancelError, setCancelError] = useState("");

  const fetchData = useCallback(async (signal?: AbortSignal) => {
    await Promise.resolve();

    try {
      const [orderResponse, customerResponse, productResponse] =
        await Promise.all([
          fetch(`/api/orders/${orderId}`, { signal }),
          fetch("/api/customers", { signal }),
          fetch("/api/products", { signal }),
        ]);

      const [orderData, customerData, productData] = await Promise.all([
        orderResponse.json(),
        customerResponse.json(),
        productResponse.json(),
      ]);

      if (!orderResponse.ok) {
        throw new Error(orderData.error || "Failed to load order.");
      }

      if (!customerResponse.ok) {
        throw new Error(customerData.error || "Failed to load customers.");
      }

      if (!productResponse.ok) {
        throw new Error(productData.error || "Failed to load products.");
      }

      const currentOrder: Order = orderData.order;

      if (!currentOrder) {
        throw new Error("Order information was not returned.");
      }

      const customerList: Customer[] = Array.isArray(customerData)
        ? customerData
        : customerData.customers || [];

      const productList: Product[] = Array.isArray(productData.products)
        ? productData.products
        : [];

      setOrder(currentOrder);
      setCustomers(customerList);
      setProducts(productList);

      setCustomerId(String(currentOrder.customer_id));
      setStatus(currentOrder.status);
      setDiscount(String(currentOrder.discount));
      setTax(String(currentOrder.tax));
      setNotes(currentOrder.notes || "");

      const productMap = new Map(
        productList.map((product) => [Number(product.id), product])
      );

      setItems(
        (currentOrder.items || []).map((item) => {
          const product = productMap.get(Number(item.product_id));

          return {
            product_id: Number(item.product_id),
            product_name: item.product_name,
            sku: item.sku,
            unit_price: product
              ? Number(product.price)
              : Number(item.unit_price),
            quantity: Number(item.quantity),
          };
        })
      );
    } catch (err) {
      if (signal?.aborted) return;

      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  }, [orderId]);

  useEffect(() => {
    const controller = new AbortController();

    void Promise.resolve().then(() => {
      if (!controller.signal.aborted) {
        return fetchData(controller.signal);
      }
    });

    return () => {
      controller.abort();
    };
  }, [fetchData]);

  const paidAmount = Number(
    order?.payment_summary?.total_paid ??
      (order?.payments || []).reduce(
        (sum, payment) => sum + Number(payment.amount),
        0
      )
  );

  const hasPayments =
    paidAmount > 0 || (order?.payments || []).length > 0;

  const isCancelled = order?.status === "Cancelled";

  const cannotCancel =
    hasPayments ||
    order?.status === "Shipped" ||
    order?.status === "Delivered" ||
    isCancelled;

  const subtotal = useMemo(
    () =>
      items.reduce(
        (sum, item) => sum + item.unit_price * item.quantity,
        0
      ),
    [items]
  );

  const discountValue = Number(discount);
  const taxValue = Number(tax);

  const total =
    subtotal -
    (Number.isFinite(discountValue) ? discountValue : 0) +
    (Number.isFinite(taxValue) ? taxValue : 0);

  const addProduct = (productId: string) => {
    const id = Number(productId);

    if (!id || items.some((item) => item.product_id === id)) return;

    const product = products.find((item) => Number(item.id) === id);

    if (!product) return;

    setItems((current) => [
      ...current,
      {
        product_id: Number(product.id),
        product_name: product.name,
        sku: product.sku || null,
        unit_price: Number(product.price),
        quantity: 1,
      },
    ]);
  };

  const updateQuantity = (productId: number, quantity: number) => {
    setItems((current) =>
      current.map((item) =>
        item.product_id === productId
          ? { ...item, quantity }
          : item
      )
    );
  };

  const removeProduct = (productId: number) => {
    setItems((current) =>
      current.filter((item) => item.product_id !== productId)
    );
  };

  const handleCancelOrder = async () => {
    if (!order || cannotCancel) return;

    setCancelError("");
    setSaving(true);

    try {
      const response = await fetch("/api/orders", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          id: order.id,
          status: "Cancelled",
          notes,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to cancel order.");
      }

      router.push(`/dashboard/orders/${orderId}`);
      router.refresh();
    } catch (err) {
      setCancelError(
        err instanceof Error
          ? err.message
          : "Something went wrong while cancelling the order."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSave = async () => {
    if (!order) return;

    setError("");
    setSuccess("");

    if (!customerId) {
      setError("Please select a customer.");
      return;
    }

    if (items.length === 0) {
      setError("An order must contain at least one product.");
      return;
    }

    if (
      !Number.isFinite(discountValue) ||
      !Number.isFinite(taxValue) ||
      discountValue < 0 ||
      taxValue < 0
    ) {
      setError("Enter valid discount and tax amounts.");
      return;
    }

    if (discountValue > subtotal) {
      setError("Discount cannot exceed the subtotal.");
      return;
    }

    if (
      items.some(
        (item) =>
          !Number.isSafeInteger(item.quantity) || item.quantity <= 0
      )
    ) {
      setError("Product quantities must be positive whole numbers.");
      return;
    }

    setSaving(true);

    try {
      const response = await fetch("/api/orders", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          id: order.id,
          customer_id: Number(customerId),
          status,
          items: items.map((item) => ({
            product_id: item.product_id,
            quantity: item.quantity,
          })),
          discount: discountValue,
          tax: taxValue,
          notes,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to update order.");
      }

      setSuccess("Order updated successfully.");

      router.push(`/dashboard/orders/${orderId}`);
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 text-center">
        <p className="text-sm text-red-500">
          {error || "Order not found."}
        </p>

        <Link
          href="/dashboard/orders"
          className="rounded-lg border border-border px-4 py-2 text-sm hover:bg-accent"
        >
          Back to Orders
        </Link>
      </div>
    );
  }

  const financialEditingDisabled = hasPayments || isCancelled;

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6 lg:p-8">
      {/* Header */}
      <div>
        <Link
          href={`/dashboard/orders/${orderId}`}
          className="mb-4 inline-flex items-center gap-2 text-sm text-muted-foreground transition hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Order
        </Link>

        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-500/10">
            <ShoppingCart className="h-5 w-5 text-blue-500" />
          </div>

          <div>
            <h1 className="text-2xl font-semibold tracking-tight">
              Edit {order.order_number}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Update order information and products
            </p>
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-500">
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-lg border border-green-500/20 bg-green-500/10 px-4 py-3 text-sm text-green-600">
          {success}
        </div>
      )}

      {hasPayments && (
        <div className="rounded-lg border border-yellow-500/20 bg-yellow-500/10 px-4 py-3 text-sm text-yellow-700 dark:text-yellow-400">
          This order has recorded payments. Customer, products, discount and tax cannot be changed.
          You can still update its status and notes.
        </div>
      )}

      {isCancelled && (
        <div className="rounded-lg border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-500">
          This order is cancelled. It cannot be reopened or financially edited.
        </div>
      )}

      {/* Order Status */}
      <section className="space-y-4 rounded-xl border border-border bg-card p-5 sm:p-6">
        <div className="flex items-center gap-2">
          <FileText className="h-4 w-4 text-blue-500" />
          <h2 className="font-semibold">Order Status</h2>
        </div>

        <div className="max-w-md">
          <label className="mb-2 block text-sm font-medium">
            Current Status
          </label>

          <select
            value={status}
            onChange={(event) => {
              if (event.target.value === "Cancelled") {
                setCancelError("");
                setShowCancelDialog(true);
                return;
              }

              setStatus(event.target.value);
            }}
            disabled={isCancelled}
            className="h-11 w-full rounded-lg border border-border bg-background px-3 text-sm outline-none transition focus:border-blue-500 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {statuses.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}

            <option value="Cancelled" disabled={cannotCancel}>
              Cancelled
            </option>
          </select>

          {cannotCancel && !isCancelled && (
            <p className="mt-2 text-xs text-muted-foreground">
              This order cannot be cancelled because it has payments or has already been shipped or delivered.
            </p>
          )}
        </div>
      </section>

      {/* Customer */}
      <section className="space-y-4 rounded-xl border border-border bg-card p-5 sm:p-6">
        <div className="flex items-center gap-2">
          <UserRound className="h-4 w-4 text-blue-500" />
          <h2 className="font-semibold">Customer</h2>
        </div>

        <div className="max-w-xl">
          <label className="mb-2 block text-sm font-medium">
            Select Customer
          </label>

          <select
            value={customerId}
            onChange={(event) => setCustomerId(event.target.value)}
            disabled={financialEditingDisabled}
            className="h-11 w-full rounded-lg border border-border bg-background px-3 text-sm outline-none transition focus:border-blue-500 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <option value="">Choose a customer</option>

            {customers.map((customer) => (
              <option key={customer.id} value={customer.id}>
                {customer.name}
                {customer.company ? ` — ${customer.company}` : ""}
              </option>
            ))}
          </select>
        </div>
      </section>

      {/* Products */}
      <section className="space-y-5 rounded-xl border border-border bg-card p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Package className="h-4 w-4 text-blue-500" />
            <h2 className="font-semibold">Order Products</h2>
          </div>

          <span className="text-xs text-muted-foreground">
            {items.length} products
          </span>
        </div>

        {!financialEditingDisabled && (
          <div className="flex flex-col gap-2 sm:flex-row">
            <select
              defaultValue=""
              onChange={(event) => {
                addProduct(event.target.value);
                event.target.value = "";
              }}
              className="h-11 min-w-0 flex-1 rounded-lg border border-border bg-background px-3 text-sm outline-none focus:border-blue-500"
            >
              <option value="">Choose a product to add</option>

              {products
                .filter(
                  (product) =>
                    !items.some(
                      (item) => item.product_id === Number(product.id)
                    )
                )
                .map((product) => (
                  <option key={product.id} value={product.id}>
                    {product.name} — {formatCurrency(Number(product.price))}
                  </option>
                ))}
            </select>
          </div>
        )}

        {items.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
            No products added to this order.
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
                    Total
                  </th>
                  {!financialEditingDisabled && (
                    <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Action
                    </th>
                  )}
                </tr>
              </thead>

              <tbody className="divide-y divide-border">
                {items.map((item) => (
                  <tr key={item.product_id}>
                    <td className="px-4 py-4">
                      <p className="font-medium">{item.product_name}</p>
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
                      <input
                        type="number"
                        min="1"
                        step="1"
                        value={item.quantity}
                        disabled={financialEditingDisabled}
                        onChange={(event) =>
                          updateQuantity(
                            item.product_id,
                            Number(event.target.value)
                          )
                        }
                        className="h-9 w-20 rounded-lg border border-border bg-background px-2 text-sm outline-none focus:border-blue-500 disabled:opacity-60"
                      />
                    </td>

                    <td className="px-4 py-4 text-right font-medium whitespace-nowrap">
                      {formatCurrency(item.unit_price * item.quantity)}
                    </td>

                    {!financialEditingDisabled && (
                      <td className="px-4 py-4 text-right">
                        <button
                          type="button"
                          onClick={() => removeProduct(item.product_id)}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-red-500 transition hover:bg-red-500/10"
                          aria-label={`Remove ${item.product_name}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Pricing and Notes */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className="space-y-4 rounded-xl border border-border bg-card p-5 sm:p-6">
          <div className="flex items-center gap-2">
            <Receipt className="h-4 w-4 text-blue-500" />
            <h2 className="font-semibold">Order Pricing</h2>
          </div>

          <div className="space-y-4">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Subtotal</span>
              <span className="font-medium">{formatCurrency(subtotal)}</span>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium">
                Discount
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={discount}
                disabled={financialEditingDisabled}
                onChange={(event) => setDiscount(event.target.value)}
                className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm outline-none focus:border-blue-500 disabled:opacity-60"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium">
                Tax
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={tax}
                disabled={financialEditingDisabled}
                onChange={(event) => setTax(event.target.value)}
                className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm outline-none focus:border-blue-500 disabled:opacity-60"
              />
            </div>

            <div className="flex items-center justify-between border-t border-border pt-4">
              <span className="font-semibold">Order Total</span>
              <span className="text-xl font-bold text-blue-600">
                {formatCurrency(total)}
              </span>
            </div>
          </div>
        </section>

        <section className="space-y-4 rounded-xl border border-border bg-card p-5 sm:p-6">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-blue-500" />
            <h2 className="font-semibold">Order Notes</h2>
          </div>

          <textarea
            rows={8}
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            placeholder="Add any notes about this order..."
            className="w-full resize-y rounded-lg border border-border bg-background px-3 py-3 text-sm outline-none transition focus:border-blue-500"
          />
        </section>
      </div>

      {/* Actions */}
      <div className="flex flex-col-reverse justify-end gap-3 border-t border-border pt-4 sm:flex-row">
        <Link
          href={`/dashboard/orders/${orderId}`}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-border px-4 text-sm font-medium transition hover:bg-accent"
        >
          <ArrowLeft className="h-4 w-4" />
          Discard Changes
        </Link>

        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          {saving ? "Saving..." : "Save Changes"}
        </button>
      </div>

      {/* Cancel Order Confirmation */}
      {showCancelDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="cancel-order-title"
            className="w-full max-w-md rounded-xl border border-border bg-card p-6 shadow-xl"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-500/10">
              <ShoppingCart className="h-6 w-6 text-red-500" />
            </div>

            <h2
              id="cancel-order-title"
              className="mt-4 text-lg font-semibold"
            >
              Cancel Order?
            </h2>

            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              Are you sure you want to cancel order{" "}
              <span className="font-semibold text-foreground">
                {order.order_number}
              </span>
              ? This action cannot be undone, and the order cannot be reopened.
            </p>

            {cancelError && (
              <div className="mt-4 rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-500">
                {cancelError}
              </div>
            )}

            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                disabled={saving}
                onClick={() => {
                  setShowCancelDialog(false);
                  setCancelError("");
                }}
                className="h-10 rounded-lg border border-border px-4 text-sm font-medium transition hover:bg-accent disabled:opacity-50"
              >
                Keep Order
              </button>

              <button
                type="button"
                disabled={saving}
                onClick={handleCancelOrder}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-red-600 px-4 text-sm font-medium text-white transition hover:bg-red-700 disabled:opacity-50"
              >
                {saving ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Cancelling...
                  </>
                ) : (
                  "Confirm Cancellation"
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
