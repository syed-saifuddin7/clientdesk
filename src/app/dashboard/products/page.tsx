
"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  Package,
  Boxes,
  IndianRupee,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  Filter,
  Plus,
} from "lucide-react";

type Product = {
  id: number | string;
  name: string;
  sku: string | null;
  description: string | null;
  price: number | string;
  stock: number;
  brand_id: number;
  category_id: number;
  brand: string;
  category: string;
  image_url: string | null;
  created_at: string;
  updated_at: string;
};

type Summary = {
  totalProducts: number;
  totalStock: number;
  inventoryValue: number;
};

const emptySummary: Summary = {
  totalProducts: 0,
  totalStock: 0,
  inventoryValue: 0,
};

const formatCurrency = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(value);

export default function ProductsPage() {
  const router = useRouter();

  const [products, setProducts] = useState<Product[]>([]);
  const [summary, setSummary] = useState<Summary>(emptySummary);

  const [search, setSearch] = useState("");
  const [brandFilter, setBrandFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [dateSort, setDateSort] = useState("newest");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const [page, setPage] = useState(1);
  const pageSize = 10;

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetch products and summary
  useEffect(() => {
    let cancelled = false;

    async function loadProducts() {
      try {
        setLoading(true);
        setError("");

        const response = await fetch("/api/products");
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || "Failed to fetch products");
        }

        if (!cancelled) {
          setProducts(data.products || []);
          setSummary(data.summary || emptySummary);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Something went wrong"
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadProducts();

    return () => {
      cancelled = true;
    };
  }, []);

  // Get unique brands and categories
  const brands = useMemo(
    () => [...new Set(products.map((product) => product.brand))].sort(),
    [products]
  );

  const categories = useMemo(
    () => [...new Set(products.map((product) => product.category))].sort(),
    [products]
  );

  // Search, filter and sort products
  const filteredProducts = useMemo(() => {
    let result = [...products];

    if (search.trim()) {
      const query = search.toLowerCase();

      result = result.filter((product) =>
        [
          product.name,
          product.sku || "",
          product.brand,
          product.category,
        ].some((value) => value.toLowerCase().includes(query))
      );
    }

    if (brandFilter !== "all") {
      result = result.filter(
        (product) => product.brand === brandFilter
      );
    }

    if (categoryFilter !== "all") {
      result = result.filter(
        (product) => product.category === categoryFilter
      );
    }

    if (dateFrom) {
      result = result.filter(
        (product) =>
          new Date(product.created_at) >= new Date(`${dateFrom}T00:00:00`)
      );
    }

    if (dateTo) {
      result = result.filter(
        (product) =>
          new Date(product.created_at) <= new Date(`${dateTo}T23:59:59.999`)
      );
    }

    result.sort((a, b) => {
      const dateA = new Date(a.created_at).getTime();
      const dateB = new Date(b.created_at).getTime();

      return dateSort === "oldest"
        ? dateA - dateB
        : dateB - dateA;
    });

    return result;
  }, [
    products,
    search,
    brandFilter,
    categoryFilter,
    dateSort,
    dateFrom,
    dateTo,
  ]);

  // Pagination
  const totalPages = Math.ceil(filteredProducts.length / pageSize);

  const paginatedProducts = filteredProducts.slice(
    (page - 1) * pageSize,
    page * pageSize
  );

  function resetFilters() {
    setSearch("");
    setBrandFilter("all");
    setCategoryFilter("all");
    setDateSort("newest");
    setDateFrom("");
    setDateTo("");
    setPage(1);
  }

  function openProduct(id: number | string) {
    router.push(`/dashboard/products/${id}`);
  }

  return (
    <div className="space-y-6 p-4 sm:p-6 lg:p-8">

      {/* Page Heading */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Products
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage your inventory and keep track of your products.
          </p>
        </div>

        <Link
          href="/dashboard/products/new"
          className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 text-sm font-medium text-white transition hover:bg-blue-700"
        >
          <Plus className="h-4 w-4" />
          Add Product
        </Link>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <div className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-muted-foreground">
              Total Products
            </p>
            <Package className="h-5 w-5 text-blue-500" />
          </div>
          <p className="mt-3 text-2xl font-semibold">
            {summary.totalProducts.toLocaleString("en-IN")}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Products in your inventory
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-muted-foreground">
              Total Stock
            </p>
            <Boxes className="h-5 w-5 text-green-500" />
          </div>
          <p className="mt-3 text-2xl font-semibold">
            {summary.totalStock.toLocaleString("en-IN")}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Total available units
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-muted-foreground">
              Inventory Value
            </p>
            <IndianRupee className="h-5 w-5 text-purple-500" />
          </div>
          <p className="mt-3 text-2xl font-semibold">
            {formatCurrency(summary.inventoryValue)}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Total value of available stock
          </p>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="space-y-4 rounded-xl border border-border bg-card p-4">
        <div className="flex flex-col gap-3 lg:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search products, SKU, brand or category..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="h-10 w-full rounded-lg border border-input bg-background pl-9 pr-3 text-sm outline-none transition focus:ring-2 focus:ring-ring"
            />
          </div>

          <button
            type="button"
            onClick={resetFilters}
            className="flex h-10 items-center justify-center gap-2 rounded-lg border border-border px-4 text-sm font-medium transition hover:bg-accent text-blue-500"
          >
            <RotateCcw className="h-4 w-4" />
            Reset Filters
          </button>
        </div>

        <div className="flex items-center gap-2 text-sm font-medium">
          <Filter className="h-4 w-4 text-muted-foreground" />
          Filters
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
          <select
            value={brandFilter}
            onChange={(e) => {
              setBrandFilter(e.target.value);
              setPage(1);
            }}
            className="h-10 rounded-lg border border-input bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
          >
            <option value="all">All Brands</option>
            {brands.map((brand) => (
              <option key={brand} value={brand}>
                {brand}
              </option>
            ))}
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setPage(1);
            }}
            className="h-10 rounded-lg border border-input bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
          >
            <option value="all">All Categories</option>
            {categories.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>

          <select
            value={dateSort}
            onChange={(e) => {
              setDateSort(e.target.value);
              setPage(1);
            }}
            className="h-10 rounded-lg border border-input bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
          </select>

          <input
            type="date"
            aria-label="Created from"
            value={dateFrom}
            max={dateTo || undefined}
            onChange={(e) => {
              setDateFrom(e.target.value);
              setPage(1);
            }}
            className="h-10 rounded-lg border border-input bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
          />

          <input
            type="date"
            aria-label="Created until"
            value={dateTo}
            min={dateFrom || undefined}
            onChange={(e) => {
              setDateTo(e.target.value);
              setPage(1);
            }}
            className="h-10 rounded-lg border border-input bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
          />
        </div>

        <p className="text-xs text-muted-foreground">
          Date filters apply to product creation dates.
        </p>
      </div>

      {/* Products Table */}
      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="flex flex-col gap-1 border-b border-border px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="font-semibold">All Products</h2>
          <p className="text-xs text-muted-foreground">
            {filteredProducts.length} product
            {filteredProducts.length !== 1 ? "s" : ""} found
          </p>
        </div>

        {loading ? (
          <div className="flex min-h-56 items-center justify-center text-sm text-muted-foreground">
            Loading products...
          </div>
        ) : error ? (
          <div className="flex min-h-56 flex-col items-center justify-center gap-3 px-4 text-center">
            <p className="text-sm text-red-500">{error}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="text-sm font-medium text-blue-500 hover:underline"
            >
              Try again
            </button>
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="flex min-h-64 flex-col items-center justify-center px-4 text-center">
            <Package className="mb-3 h-10 w-10 text-muted-foreground/50" />
            <p className="font-medium">
              {products.length === 0
                ? "No products yet"
                : "No matching products"}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              {products.length === 0
                ? "Your products will appear here once you add them."
                : "Try adjusting your search or filters."}
            </p>
            {products.length > 0 && (
              <button
                type="button"
                onClick={resetFilters}
                className="mt-3 text-sm font-medium text-blue-500 hover:underline"
              >
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[800px] text-left text-sm">
                <thead className="border-b border-border bg-muted/40 text-xs text-muted-foreground">
                  <tr>
                    <th className="px-5 py-3 font-medium">
                      Product Name
                    </th>
                    <th className="px-5 py-3 font-medium">Brand</th>
                    <th className="px-5 py-3 font-medium">Category</th>
                    <th className="px-5 py-3 font-medium">Price</th>
                    <th className="px-5 py-3 font-medium">Stock</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-border">
                  {paginatedProducts.map((product) => (
                    <tr
                      key={product.id}
                      tabIndex={0}
                      role="link"
                      aria-label={`View ${product.name}`}
                      onClick={() => openProduct(product.id)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          openProduct(product.id);
                        }
                      }}
                      className="cursor-pointer transition-colors hover:bg-accent/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                    >
                      {/* Product Image and Name */}
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <div className="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-muted/40">
                            {product.image_url ? (
                              <Image
                                src={product.image_url}
                                alt={product.name}
                                fill
                                unoptimized
                                sizes="48px"
                                className="object-contain p-1"
                              />
                            ) : (
                              <Package className="h-5 w-5 text-muted-foreground/50" />
                            )}
                          </div>

                          <div className="min-w-0">
                            <div className="font-medium">
                              {product.name}
                            </div>
                            <div className="mt-1 text-xs text-muted-foreground">
                              SKU: {product.sku || "—"}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-4">
                        {product.brand}
                      </td>

                      <td className="px-5 py-4">
                        <span className="rounded-md bg-muted px-2.5 py-1 text-xs">
                          {product.category}
                        </span>
                      </td>

                      <td className="px-5 py-4 font-medium">
                        {formatCurrency(Number(product.price))}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={
                            product.stock === 0
                              ? "font-medium text-red-500"
                              : product.stock <= 5
                                ? "font-medium text-amber-500"
                                : "font-medium text-foreground"
                          }
                        >
                          {product.stock.toLocaleString("en-IN")}
                        </span>
                        <span className="ml-1 text-xs text-muted-foreground">
                          units
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="flex flex-col gap-3 border-t border-border px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-muted-foreground">
                Showing {(page - 1) * pageSize + 1}–
                {Math.min(page * pageSize, filteredProducts.length)} of{" "}
                {filteredProducts.length} products
              </p>

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((current) => current - 1)}
                  className="flex h-8 items-center gap-1 rounded-md border border-border px-3 text-xs transition hover:bg-accent disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </button>

                <span className="text-xs text-muted-foreground">
                  Page {page} of {totalPages}
                </span>

                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((current) => current + 1)}
                  className="flex h-8 items-center gap-1 rounded-md border border-border px-3 text-xs transition hover:bg-accent disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
