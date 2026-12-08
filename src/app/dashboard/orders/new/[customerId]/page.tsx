
"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  useTable,
  tableFeatures,
} from "@tanstack/react-table";
import type { ColumnDef } from "@tanstack/react-table";
import {
  ArrowLeft,
  ShoppingCart,
  UserRound,
  Building2,
  Mail,
  Phone,
  Package,
  Plus,
  Trash2,
  X,
  Save,
  Loader2,
  ChevronRight,
} from "lucide-react";

type Customer = {
  id: number | string;
  name: string;
  email?: string;
  company?: string;
  phone?: string;
};

type Product = {
  id: number | string;
  name: string;
  sku?: string;
  price: number | string;
  stock?: number;
};

type DraftItem = {
  product_id: number | string;
  name: string;
  sku: string;
  price: number;
  quantity: number;
  stock: number;
};

const features = tableFeatures({});

function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(value);
}

export default function NewOrderDetailsPage() {
  const router = useRouter();
  const params = useParams<{ customerId: string }>();
  const customerId = params.customerId;

  const [customer, setCustomer] = useState<Customer | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [draftItems, setDraftItems] = useState<DraftItem[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Drawer state
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerVisible, setDrawerVisible] = useState(false);
  const [selectedProductId, setSelectedProductId] = useState("");
  const [quantity, setQuantity] = useState("1");

  // Load customer and products
  useEffect(() => {
    let cancelled = false;

    async function loadData() {
      try {
        setLoading(true);
        setError("");

        const [customerResponse, productResponse] = await Promise.all([
          fetch("/api/customers"),
          fetch("/api/products"),
        ]);

        const [customerData, productData] = await Promise.all([
          customerResponse.json(),
          productResponse.json(),
        ]);

        if (!customerResponse.ok) {
          throw new Error(
            customerData.error || "Failed to load customers."
          );
        }

        if (!productResponse.ok) {
          throw new Error(
            productData.error || "Failed to load products."
          );
        }

        const customerList: Customer[] = Array.isArray(customerData)
          ? customerData
          : customerData.customers || [];

        const productList: Product[] = Array.isArray(productData)
          ? productData
          : productData.products || [];

        if (!cancelled) {
          const selected = customerList.find(
            (item) => String(item.id) === String(customerId)
          );

          setCustomer(selected || null);
          setProducts(productList);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Something went wrong."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadData();

    return () => {
      cancelled = true;
    };
  }, [customerId]);

  // Drawer animations
  function openDrawer() {
    setSelectedProductId("");
    setQuantity("1");
    setError("");
    setDrawerOpen(true);

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setDrawerVisible(true);
      });
    });
  }

  function closeDrawer() {
    setDrawerVisible(false);

    window.setTimeout(() => {
      setDrawerOpen(false);
      setSelectedProductId("");
      setQuantity("1");
    }, 300);
  }

  // Calculate order totals
  const subtotal = draftItems.reduce(
    (total, item) => total + item.price * item.quantity,
    0
  );

  const totalQuantity = draftItems.reduce(
    (total, item) => total + item.quantity,
    0
  );

  const total = subtotal;

  // Remove a product from the draft
  function handleDeleteItem(productId: number | string) {
    setDraftItems((current) =>
      current.filter(
        (item) => String(item.product_id) !== String(productId)
      )
    );
  }

  // Product table columns
  const columns = useMemo<ColumnDef<typeof features, DraftItem>[]>(
    () => [
      {
        accessorKey: "name",
        header: "Product",
        cell: ({ row }) => (
          <div>
            <p className="font-medium text-foreground">
              {row.original.name}
            </p>

            {row.original.sku && (
              <p className="mt-1 text-xs text-muted-foreground">
                SKU: {row.original.sku}
              </p>
            )}
          </div>
        ),
      },
      {
        accessorKey: "price",
        header: "Unit Price",
        cell: ({ row }) => (
          <span className="whitespace-nowrap">
            {formatCurrency(row.original.price)}
          </span>
        ),
      },
      {
        accessorKey: "quantity",
        header: "Quantity",
        cell: ({ row }) => row.original.quantity,
      },
      {
        id: "lineTotal",
        header: "Total",
        cell: ({ row }) => (
          <span className="whitespace-nowrap font-medium">
            {formatCurrency(
              row.original.price * row.original.quantity
            )}
          </span>
        ),
      },
      {
        id: "actions",
        header: "Action",
        cell: ({ row }) => (
          <button
            type="button"
            onClick={() => handleDeleteItem(row.original.product_id)}
            aria-label={`Delete ${row.original.name}`}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition hover:bg-red-500/10 hover:text-red-500"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        ),
      },
    ],
    []
  );

  const table = useTable({
    features,
    columns,
    data: draftItems,
  });

  // Add product to draft
  function handleAddProduct(): boolean {
    const selectedProduct = products.find(
      (product) =>
        String(product.id) === String(selectedProductId)
    );

    const parsedQuantity = Number(quantity);

    if (!selectedProduct) {
      setError("Please select a product.");
      return false;
    }

    if (
      !Number.isInteger(parsedQuantity) ||
      parsedQuantity <= 0
    ) {
      setError("Enter a valid quantity.");
      return false;
    }

    const productPrice = Number(selectedProduct.price);

    if (!Number.isFinite(productPrice) || productPrice < 0) {
      setError("This product has an invalid price.");
      return false;
    }

    setDraftItems((current) => {
      const existingItem = current.find(
        (item) =>
          String(item.product_id) === String(selectedProduct.id)
      );

      if (existingItem) {
        return current.map((item) =>
          String(item.product_id) === String(selectedProduct.id)
            ? {
                ...item,
                quantity: item.quantity + parsedQuantity,
              }
            : item
        );
      }

      return [
        ...current,
        {
          product_id: selectedProduct.id,
          name: selectedProduct.name,
          sku: selectedProduct.sku || "",
          price: productPrice,
          quantity: parsedQuantity,
          stock: Number(selectedProduct.stock || 0),
        },
      ];
    });

    setError("");
    return true;
  }

  // Save order
  async function handleSaveOrder() {
    if (draftItems.length === 0) {
      setError("Add at least one product before saving.");
      return;
    }

    try {
      setSaving(true);
      setError("");

      const response = await fetch("/api/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          customer_id: customerId,
          items: draftItems.map((item) => ({
            product_id: item.product_id,
            quantity: item.quantity,
          })),
          discount: 0,
          tax: 0,
          notes: "",
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to create order.");
      }

      const orderId = data.id ?? data.order?.id;

      if (orderId) {
        router.push(`/dashboard/orders/${orderId}`);
      } else {
        router.push("/dashboard/orders");
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while saving the order."
      );
    } finally {
      setSaving(false);
    }
  }

  // Loading state
  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin" />
        Loading order details...
      </div>
    );
  }

  // Error or missing customer
  if (error && !customer) {
    return (
      <div className="mx-auto max-w-5xl space-y-5 p-4 sm:p-6 lg:p-8">
        <Link
          href="/dashboard/orders/new"
          className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Customer Selection
        </Link>

        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-5 text-sm text-red-500">
          {error}
        </div>
      </div>
    );
  }

  if (!customer) {
    return (
      <div className="mx-auto max-w-5xl space-y-5 p-4 sm:p-6 lg:p-8">
        <Link
          href="/dashboard/orders/new"
          className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Customer Selection
        </Link>

        <div className="rounded-xl border border-border bg-card p-8 text-center">
          <UserRound className="mx-auto mb-3 h-8 w-8 text-muted-foreground" />
          <h2 className="font-semibold">Customer not found</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            This customer could not be found.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6 lg:p-8">
      {/* Header */}
      <div>
        <Link
          href="/dashboard/orders/new"
          className="mb-4 inline-flex items-center gap-2 text-sm text-muted-foreground transition hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Customer Selection
        </Link>

        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-500/10">
            <ShoppingCart className="h-5 w-5 text-blue-500" />
          </div>

          <div>
            <h1 className="text-2xl font-semibold tracking-tight">
              Create Order
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Add products and review the order before saving.
            </p>
          </div>
        </div>
      </div>

      {/* Top Summary Cards */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Customer Details */}
        <section className="space-y-4 rounded-xl border border-border bg-card p-5 sm:p-6">
          <div className="flex items-center gap-2">
            <UserRound className="h-4 w-4 text-blue-500" />
            <h2 className="font-semibold">Customer Details</h2>
          </div>

          <div>
            <p className="text-lg font-semibold">{customer.name}</p>

            {customer.company && (
              <div className="mt-2 flex items-center gap-2 text-sm text-muted-foreground">
                <Building2 className="h-4 w-4 shrink-0" />
                {customer.company}
              </div>
            )}
          </div>

          {customer.email && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Mail className="h-4 w-4 shrink-0" />
              {customer.email}
            </div>
          )}

          {customer.phone && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Phone className="h-4 w-4 shrink-0" />
              {customer.phone}
            </div>
          )}
        </section>

        {/* Order Summary */}
        <section className="space-y-4 rounded-xl border border-border bg-card p-5 sm:p-6">
          <div className="flex items-center gap-2">
            <ShoppingCart className="h-4 w-4 text-blue-500" />
            <h2 className="font-semibold">Order Summary</h2>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-lg bg-muted/40 p-3">
              <p className="text-xs text-muted-foreground">Products</p>
              <p className="mt-1 text-xl font-semibold">
                {draftItems.length}
              </p>
            </div>

            <div className="rounded-lg bg-muted/40 p-3">
              <p className="text-xs text-muted-foreground">Total Quantity</p>
              <p className="mt-1 text-xl font-semibold">
                {totalQuantity}
              </p>
            </div>
          </div>

          <div className="space-y-2 border-t border-border pt-3">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Subtotal</span>
              <span>{formatCurrency(subtotal)}</span>
            </div>

            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Discount</span>
              <span>{formatCurrency(0)}</span>
            </div>

            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Tax</span>
              <span>{formatCurrency(0)}</span>
            </div>

            <div className="flex items-center justify-between border-t border-border pt-3">
              <span className="font-semibold">Order Total</span>
              <span className="text-xl font-bold text-blue-600">
                {formatCurrency(total)}
              </span>
            </div>
          </div>
        </section>
      </div>

      {/* Products Table */}
      <section className="space-y-5 rounded-xl border border-border bg-card p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-semibold">Order Products</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Add the products required for this order.
            </p>
          </div>

          <button
            type="button"
            onClick={openDrawer}
            disabled={products.length === 0}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            Add Product
          </button>
        </div>

        {products.length === 0 && (
          <div className="rounded-lg border border-dashed border-border p-5 text-center text-sm text-muted-foreground">
            No products are available. Add products to your warehouse first.
          </div>
        )}

        {draftItems.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border px-4 py-12 text-center">
            <Package className="mx-auto mb-3 h-9 w-9 text-muted-foreground" />
            <p className="font-medium">No products added yet</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Click Add Product to start building this order.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-border">
            <table className="w-full min-w-[650px] text-sm">
              <thead className="bg-muted/50">
                {table.getHeaderGroups().map((headerGroup) => (
                  <tr key={headerGroup.id}>
                    {headerGroup.headers.map((header) => (
                      <th
                        key={header.id}
                        className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground"
                      >
                        {header.isPlaceholder ? null : (
                          <table.FlexRender header={header} />
                        )}
                      </th>
                    ))}
                  </tr>
                ))}
              </thead>

              <tbody className="divide-y divide-border">
                {table.getRowModel().rows.map((row) => (
                  <tr
                    key={row.id}
                    className="transition hover:bg-muted/30"
                  >
                        {row.getAllCells().map((cell) => (
                      <td key={cell.id} className="px-4 py-4">
                        <table.FlexRender cell={cell} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Save Order */}
        <div className="flex flex-col-reverse justify-between gap-3 border-t border-border pt-5 sm:flex-row sm:items-center">
          <p className="text-xs text-muted-foreground">
            Your changes remain a draft until you save the order.
          </p>

          <button
            type="button"
            onClick={handleSaveOrder}
            disabled={saving || draftItems.length === 0}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Saving Order...
              </>
            ) : (
              <>
                <Save className="h-4 w-4" />
                Save Changes
              </>
            )}
          </button>
        </div>
      </section>

      {/* Error Message */}
      {error && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-500">
          {error}
        </div>
      )}

      {/* Right Side Add Product Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50">
          {/* Backdrop */}
          <button
            type="button"
            aria-label="Close drawer"
            onClick={closeDrawer}
            className={`absolute inset-0 bg-black/40 transition-opacity duration-300 ease-in-out ${
              drawerVisible ? "opacity-100" : "opacity-0"
            }`}
          />

          {/* Drawer */}
          <aside
            className={`absolute right-0 top-0 flex h-full w-full flex-col border-l border-border bg-background shadow-2xl transition-transform duration-300 ease-in-out will-change-transform sm:w-[25vw] sm:min-w-[340px] sm:max-w-[440px] ${
              drawerVisible ? "translate-x-0" : "translate-x-full"
            }`}
          >
            {/* Drawer Header */}
            <div className="flex items-center justify-between border-b border-border p-5">
              <div>
                <h2 className="font-semibold">Add Product</h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  Choose a product and quantity.
                </p>
              </div>

              <button
                type="button"
                onClick={closeDrawer}
                className="flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition hover:bg-accent hover:text-foreground"
                aria-label="Close drawer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Drawer Content */}
            <div className="flex-1 space-y-5 overflow-y-auto p-5">
              <div className="space-y-2">
                <label
                  htmlFor="drawer-product"
                  className="text-sm font-medium"
                >
                  Product <span className="text-red-500">*</span>
                </label>

                <select
                  id="drawer-product"
                  value={selectedProductId}
                  onChange={(e) => setSelectedProductId(e.target.value)}
                  className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
                >
                  <option value="">Select a product</option>

                  {products.map((product) => (
                    <option key={product.id} value={product.id}>
                      {product.name}
                      {product.sku ? ` (${product.sku})` : ""}
                    </option>
                  ))}
                </select>
              </div>

              {selectedProductId && (() => {
                const selectedProduct = products.find(
                  (product) =>
                    String(product.id) === String(selectedProductId)
                );

                if (!selectedProduct) return null;

                return (
                  <div className="space-y-2 rounded-lg border border-border bg-muted/30 p-4">
                    <p className="font-medium">{selectedProduct.name}</p>

                    {selectedProduct.sku && (
                      <p className="text-xs text-muted-foreground">
                        SKU: {selectedProduct.sku}
                      </p>
                    )}

                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">
                        Unit Price
                      </span>
                      <span className="font-medium">
                        {formatCurrency(Number(selectedProduct.price))}
                      </span>
                    </div>

                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">
                        Available Stock
                      </span>
                      <span>{selectedProduct.stock ?? 0}</span>
                    </div>
                  </div>
                );
              })()}

              <div className="space-y-2">
                <label
                  htmlFor="drawer-quantity"
                  className="text-sm font-medium"
                >
                  Quantity <span className="text-red-500">*</span>
                </label>

                <input
                  id="drawer-quantity"
                  type="number"
                  min="1"
                  step="1"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
                />
              </div>

              {selectedProductId && (
                <div className="rounded-lg border border-border p-4">
                  <p className="text-xs text-muted-foreground">
                    Estimated Line Total
                  </p>

                  <p className="mt-1 text-xl font-semibold">
                    {formatCurrency(
                      (Number(
                        products.find(
                          (product) =>
                            String(product.id) === String(selectedProductId)
                        )?.price || 0
                      ) || 0) * (Number(quantity) || 0)
                    )}
                  </p>
                </div>
              )}
            </div>

            {/* Drawer Footer */}
            <div className="border-t border-border p-5">
              <button
                type="button"
                onClick={() => {
                  if (handleAddProduct()) {
                    closeDrawer();
                  }
                }}
                disabled={!selectedProductId}
                className="flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Plus className="h-4 w-4" />
                Add to Order
                <ChevronRight className="ml-auto h-4 w-4" />
              </button>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
