
"use client";

import { useEffect, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";

import {
  ArrowLeft,
  Save,
  Trash2,
  Package,
  ImagePlus,
  Loader2,
  CalendarDays,
  Tag,
  Boxes,
  X,
  ShoppingCart,
  TrendingUp,
} from "lucide-react";

type Product = {
  id: number | string;
  name: string;
  sku: string | null;
  description: string | null;
  image_url: string | null;
  image_path: string | null;
  price: number | string;
  stock: number;
  brand_id: number | string;
  category_id: number | string;
  brand: string;
  category: string;
  created_at: string;
  updated_at: string;
};

type Option = {
  id: number | string;
  name: string;
};

type ProductOrder = {
  id: number | string;
  order_number: string;
  customer_name: string;
  order_date: string;
  status: string;
  item_count: number;
  total: number | string;
};

const MAX_FILE_SIZE = 5 * 1024 * 1024;

const ALLOWED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

export default function ProductDetailsPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();

  const [product, setProduct] = useState<Product | null>(null);
  const [brands, setBrands] = useState<Option[]>([]);
  const [categories, setCategories] = useState<Option[]>([]);

  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [removeImage, setRemoveImage] = useState(false);

  const [recentOrders, setRecentOrders] = useState<ProductOrder[]>([]);
  const [totalUnitsSold, setTotalUnitsSold] = useState(0);
  const [totalRevenue, setTotalRevenue] = useState(0);
  const [salesLoading, setSalesLoading] = useState(true);

  const [name, setName] = useState("");
  const [sku, setSku] = useState("");
  const [brandId, setBrandId] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [price, setPrice] = useState("");
  const [stock, setStock] = useState("");
  const [description, setDescription] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  // Fetch product and dropdown options
  useEffect(() => {
    let cancelled = false;

    async function loadProduct() {
      try {
        const [productResponse, brandResponse, categoryResponse] =
          await Promise.all([
            fetch(`/api/products/${params.id}`),
            fetch("/api/brands"),
            fetch("/api/categories"),
          ]);

        const [productData, brandData, categoryData] =
          await Promise.all([
            productResponse.json(),
            brandResponse.json(),
            categoryResponse.json(),
          ]);

        if (!productResponse.ok) {
          throw new Error(
            productData.error || "Failed to load product"
          );
        }

        if (!brandResponse.ok || !categoryResponse.ok) {
          throw new Error("Failed to load brands or categories");
        }

        if (cancelled) return;

        setProduct(productData);
        setBrands(brandData.brands || []);
        setCategories(categoryData.categories || []);

        setName(productData.name || "");
        setSku(productData.sku || "");
        setBrandId(String(productData.brand_id));
        setCategoryId(String(productData.category_id));
        setPrice(String(productData.price));
        setStock(String(productData.stock));
        setDescription(productData.description || "");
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

    loadProduct();

    return () => {
      cancelled = true;
    };
  }, [params.id]);

  // Fetch product sales
  useEffect(() => {
    let cancelled = false;

    async function loadSales() {
      try {
        const response = await fetch(
          `/api/orders?product_id=${params.id}`
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || "Failed to load sales");
        }

        if (cancelled) return;

        setRecentOrders(data.orders || []);
        setTotalUnitsSold(data.productSummary?.totalUnitsSold || 0);
        setTotalRevenue(data.productSummary?.totalRevenue || 0);
      } catch (error) {
        console.error("Product sales error:", error);
      } finally {
        if (!cancelled) setSalesLoading(false);
      }
    }

    loadSales();

    return () => {
      cancelled = true;
    };
  }, [params.id]);

  // Clean up temporary image preview URLs
  useEffect(() => {
    return () => {
      if (imagePreview) {
        URL.revokeObjectURL(imagePreview);
      }
    };
  }, [imagePreview]);

  // Select a product image
  function handleImageSelect(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];

    if (!file) return;

    if (!ALLOWED_TYPES.includes(file.type)) {
      setError("Only JPEG, PNG and WebP images are allowed.");
      e.target.value = "";
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setError("Image must be smaller than 5 MB.");
      e.target.value = "";
      return;
    }

    setError("");
    setSuccess("");
    setSelectedImage(file);
    setRemoveImage(false);
    setImagePreview(URL.createObjectURL(file));

    // Allows selecting the same file again later
    e.target.value = "";
  }

  // Remove the selected or existing image
  function handleRemoveImage() {
    setSelectedImage(null);
    setImagePreview(null);
    setRemoveImage(true);
    setError("");
    setSuccess("");
  }

  // Save product changes
  async function handleSave(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!name.trim()) {
      setError("Product name is required");
      return;
    }

    if (
      price.trim() === "" ||
      !Number.isFinite(Number(price)) ||
      Number(price) < 0
    ) {
      setError("Enter a valid non-negative price");
      return;
    }

    if (
      stock.trim() === "" ||
      !Number.isInteger(Number(stock)) ||
      Number(stock) < 0
    ) {
      setError("Enter a valid non-negative stock quantity");
      return;
    }

    if (!brandId || !categoryId) {
      setError("Please select a brand and category");
      return;
    }

    try {
      setSaving(true);

      let imageUrl = product?.image_url ?? null;
      let imagePath = product?.image_path ?? null;

      // Upload the selected image first
      if (selectedImage) {
        const formData = new FormData();
        formData.append("image", selectedImage);

        const uploadResponse = await fetch(
          "/api/products/upload-image",
          {
            method: "POST",
            body: formData,
          }
        );

        const uploadData = await uploadResponse.json();

        if (!uploadResponse.ok) {
          throw new Error(
            uploadData.error || "Failed to upload product image"
          );
        }

        if (!uploadData.imageUrl || !uploadData.filePath) {
          throw new Error("Image upload returned incomplete information.");
        }

        imageUrl = uploadData.imageUrl;
        imagePath = uploadData.filePath;
      }

      // Remove the image if requested
      if (removeImage) {
        imageUrl = null;
        imagePath = null;
      }

      // Prepare the product update
      const updateData: Record<string, unknown> = {
        id: product?.id,
        name: name.trim(),
        sku: sku.trim(),
        description: description.trim(),
        price: Number(price),
        stock: Number(stock),
        brand_id: brandId,
        category_id: categoryId,
      };

      // Only send image fields when an image change was requested
      if (selectedImage || removeImage) {
        updateData.image_url = imageUrl;
        updateData.image_path = imagePath;
      }

      const response = await fetch("/api/products", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(updateData),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to update product");
      }

      setProduct(data);

      setName(data.name || "");
      setSku(data.sku || "");
      setBrandId(String(data.brand_id));
      setCategoryId(String(data.category_id));
      setPrice(String(data.price));
      setStock(String(data.stock));
      setDescription(data.description || "");

      // Reset image editing state
      setSelectedImage(null);
      setImagePreview(null);
      setRemoveImage(false);

      setSuccess("Product updated successfully.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to update product"
      );
    } finally {
      setSaving(false);
    }
  }

  // Delete product
  async function handleDelete() {
    try {
      setDeleting(true);
      setError("");

      const response = await fetch("/api/products", {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          id: product?.id,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to delete product");
      }

      router.push("/dashboard/products");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to delete product"
      );

      setDeleting(false);
      setShowDeleteDialog(false);
    }
  }

  function formatDate(date: string) {
    if (!date) return "—";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  }

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center gap-3 text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin" />
        Loading product...
      </div>
    );
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-5xl p-6">
        <Link
          href="/dashboard/products"
          className="mb-6 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Products
        </Link>

        <div className="rounded-xl border border-border bg-card p-8 text-center">
          <Package className="mx-auto mb-3 h-10 w-10 text-muted-foreground" />
          <h2 className="text-lg font-semibold">
            Product not found
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            {error || "This product may have been deleted or does not exist."}
          </p>
        </div>
      </div>
    );
  }

  const displayImage = removeImage
    ? null
    : imagePreview || product.image_url;

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6 lg:p-8">

      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link
            href="/dashboard/products"
            className="mb-4 inline-flex items-center gap-2 text-sm text-muted-foreground transition hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Products
          </Link>

          <h1 className="text-2xl font-semibold tracking-tight">
            Product Details
          </h1>

          <p className="mt-1 text-sm text-muted-foreground">
            View and manage your product information.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowDeleteDialog(true)}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-red-500/30 px-4 text-sm font-medium text-red-500 transition hover:bg-red-500/10"
        >
          <Trash2 className="h-4 w-4" />
          Delete Product
        </button>
      </div>

      {/* Product heading */}
      <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-5 sm:flex-row sm:items-center">
        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-blue-500/10">
          <Package className="h-7 w-7 text-blue-500" />
        </div>

        <div className="min-w-0">
          <h2 className="truncate text-xl font-semibold">
            {product.name}
          </h2>

          <p className="mt-1 text-sm text-muted-foreground">
            Product ID: #{product.id}
            {product.sku && ` • SKU: ${product.sku}`}
          </p>
        </div>

        <div className="sm:ml-auto">
          <span
            className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${
              Number(product.stock) > 0
                ? "bg-green-500/10 text-green-600 dark:text-green-400"
                : "bg-red-500/10 text-red-600 dark:text-red-400"
            }`}
          >
            {Number(product.stock) > 0 ? "In Stock" : "Out of Stock"}
          </span>
        </div>
      </div>

      {/* Product Sales Overview */}
      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold">Sales Overview</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Performance and sales information for this product.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-border bg-card p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">Current Stock</p>
              <Package className="h-5 w-5 text-blue-500" />
            </div>
            <p className="mt-3 text-2xl font-semibold">
              {product.stock}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Available units
            </p>
          </div>

          <div className="rounded-xl border border-border bg-card p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">Units Sold</p>
              <ShoppingCart className="h-5 w-5 text-green-500" />
            </div>
            <p className="mt-3 text-2xl font-semibold">
              {salesLoading ? "..." : totalUnitsSold}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Excluding cancelled orders
            </p>
          </div>

          <div className="rounded-xl border border-border bg-card p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">Total Revenue</p>
              <TrendingUp className="h-5 w-5 text-purple-500" />
            </div>
            <p className="mt-3 text-2xl font-semibold">
              {salesLoading
                ? "..."
                : `₹${totalRevenue.toLocaleString("en-IN", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}`}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Revenue excluding cancelled orders
            </p>
          </div>
        </div>
      </section>

      {/* Recent Orders */}
      <section className="space-y-4 rounded-xl border border-border bg-card p-5 sm:p-6">
        <div>
          <h2 className="font-semibold">Recent Orders</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Orders containing this product.
          </p>
        </div>

        {salesLoading ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            Loading orders...
          </p>
        ) : recentOrders.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            No orders found for this product yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-muted-foreground">
                  <th className="pb-3 font-medium">Order</th>
                  <th className="pb-3 font-medium">Customer</th>
                  <th className="pb-3 font-medium">Date</th>
                  <th className="pb-3 font-medium">Status</th>
                  <th className="pb-3 text-right font-medium">Order Total</th>
                </tr>
              </thead>

              <tbody>
                {recentOrders.slice(0, 5).map((order) => (
                  <tr key={order.id} className="border-b border-border last:border-0">
                    <td className="py-4">
                      <Link
                        href={`/dashboard/orders/${order.id}`}
                        className="font-medium text-blue-600 hover:underline dark:text-blue-400"
                      >
                        {order.order_number}
                      </Link>
                    </td>

                    <td className="py-4">{order.customer_name}</td>

                    <td className="py-4 whitespace-nowrap">
                      {formatDate(order.order_date)}
                    </td>

                    <td className="py-4">
                      <span className="rounded-full bg-muted px-2.5 py-1 text-xs">
                        {order.status}
                      </span>
                    </td>

                    <td className="py-4 text-right whitespace-nowrap">
                      ₹{Number(order.total).toLocaleString("en-IN")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <form onSubmit={handleSave} className="space-y-6">

        {/* Product Images */}
        <section className="space-y-4 rounded-xl border border-border bg-card p-5 sm:p-6">
          <div>
            <h2 className="flex items-center gap-2 font-semibold">
              <ImagePlus className="h-5 w-5 text-muted-foreground" />
              Product Images
            </h2>

            <p className="mt-1 text-sm text-muted-foreground">
              Upload, replace or remove the product cover image.
            </p>
          </div>

          <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
            {/* Image preview */}
            <div className="relative flex h-64 w-full shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border bg-muted/20 sm:w-64">
              {displayImage ? (
                <Image
                  src={displayImage}
                  alt={product.name}
                  fill
                  unoptimized
                  sizes="(max-width: 640px) 100vw, 256px"
                  className="object-contain p-2"
                />
              ) : (
                <div className="flex flex-col items-center text-center">
                  <ImagePlus className="mb-3 h-10 w-10 text-muted-foreground" />
                  <p className="text-sm font-medium">
                    No product image
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Upload an image to get started.
                  </p>
                </div>
              )}
            </div>

            {/* Image actions */}
            <div className="flex flex-col items-start gap-3">
              <div>
                <p className="font-medium">
                  {imagePreview
                    ? "New image selected"
                    : product.image_url && !removeImage
                      ? "Current product image"
                      : "No image uploaded"}
                </p>

                <p className="mt-1 text-sm text-muted-foreground">
                  {imagePreview
                    ? "Your new image will be uploaded when you save."
                    : product.image_url && !removeImage
                      ? "You can replace or remove this image."
                      : "Add a cover image to this product."}
                </p>
              </div>

              <input
                id="product-image-upload"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleImageSelect}
                className="hidden"
              />

              <label
                htmlFor="product-image-upload"
                className="inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-lg border border-border px-4 text-sm font-medium transition hover:bg-accent"
              >
                <ImagePlus className="h-4 w-4" />
                {displayImage ? "Replace Image" : "Upload Image"}
              </label>

              {displayImage && (
                <button
                  type="button"
                  onClick={handleRemoveImage}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-red-500/30 px-4 text-sm font-medium text-red-500 transition hover:bg-red-500/10"
                >
                  <Trash2 className="h-4 w-4" />
                  Remove Image
                </button>
              )}

              <p className="text-xs text-muted-foreground">
                JPEG, PNG or WebP. Maximum file size: 5 MB.
              </p>

              {(selectedImage || removeImage) && (
                <p className="text-xs text-blue-600 dark:text-blue-400">
                  Remember to click Save Changes to apply your image changes.
                </p>
              )}
            </div>
          </div>
        </section>

        {/* Basic information */}
        <section className="space-y-5 rounded-xl border border-border bg-card p-5 sm:p-6">
          <div>
            <h2 className="font-semibold">Basic Information</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Edit the product&apos;s name and identification details.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div className="space-y-2 sm:col-span-2">
              <label htmlFor="product-name" className="text-sm font-medium">
                Product Name
              </label>

              <input
                id="product-name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
              />
            </div>

            <div className="space-y-2">
              <label htmlFor="product-sku" className="text-sm font-medium">
                SKU
              </label>

              <input
                id="product-sku"
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                placeholder="Product SKU"
                className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
          </div>
        </section>

        {/* Classification */}
        <section className="space-y-5 rounded-xl border border-border bg-card p-5 sm:p-6">
          <div>
            <h2 className="font-semibold">Classification</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Change the brand or category assigned to this product.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <label htmlFor="product-brand" className="flex items-center gap-2 text-sm font-medium">
                <Tag className="h-4 w-4 text-muted-foreground" />
                Brand
              </label>

              <select
                id="product-brand"
                required
                value={brandId}
                onChange={(e) => setBrandId(e.target.value)}
                className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
              >
                <option value="">Select a brand</option>

                {brands.map((brand) => (
                  <option key={brand.id} value={brand.id}>
                    {brand.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <label htmlFor="product-category" className="flex items-center gap-2 text-sm font-medium">
                <Boxes className="h-4 w-4 text-muted-foreground" />
                Category
              </label>

              <select
                id="product-category"
                required
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
              >
                <option value="">Select a category</option>

                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </section>

        {/* Pricing and stock */}
        <section className="space-y-5 rounded-xl border border-border bg-card p-5 sm:p-6">
          <div>
            <h2 className="font-semibold">Pricing & Inventory</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Manage pricing and available stock.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <label htmlFor="product-price" className="text-sm font-medium">
                Price (₹)
              </label>

              <input
                id="product-price"
                type="number"
                min="0"
                step="0.01"
                required
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
              />
            </div>

            <div className="space-y-2">
              <label htmlFor="product-stock" className="text-sm font-medium">
                Stock Quantity
              </label>

              <input
                id="product-stock"
                type="number"
                min="0"
                step="1"
                required
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
          </div>
        </section>

        {/* Description */}
        <section className="space-y-4 rounded-xl border border-border bg-card p-5 sm:p-6">
          <div>
            <h2 className="font-semibold">Product Description</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Add or edit the product description and specifications.
            </p>
          </div>

          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={6}
            placeholder="Describe your product, its features and specifications..."
            className="w-full resize-y rounded-lg border border-input bg-background p-3 text-sm outline-none focus:ring-2 focus:ring-ring"
          />
        </section>

        {/* Product metadata */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="flex items-center gap-3 rounded-xl border border-border bg-card p-4">
            <CalendarDays className="h-5 w-5 text-muted-foreground" />

            <div>
              <p className="text-xs text-muted-foreground">
                Created On
              </p>
              <p className="mt-1 text-sm font-medium">
                {formatDate(product.created_at)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-xl border border-border bg-card p-4">
            <CalendarDays className="h-5 w-5 text-muted-foreground" />

            <div>
              <p className="text-xs text-muted-foreground">
                Last Updated
              </p>
              <p className="mt-1 text-sm font-medium">
                {formatDate(product.updated_at)}
              </p>
            </div>
          </div>
        </section>

        {/* Feedback */}
        {error && (
          <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-500">
            {error}
          </div>
        )}

        {success && (
          <div className="rounded-lg border border-green-500/30 bg-green-500/10 px-4 py-3 text-sm text-green-600 dark:text-green-400">
            {success}
          </div>
        )}

        {/* Save actions */}
        <div className="flex flex-col-reverse justify-end gap-3 border-t border-border pt-5 sm:flex-row">
          <Link
            href="/dashboard/products"
            className="flex h-10 items-center justify-center rounded-lg border border-border px-5 text-sm font-medium transition hover:bg-accent hover:text-red-500"
          >
            Cancel
          </Link>

          <button
            type="submit"
            disabled={saving}
            className="flex h-10 items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Saving Changes...
              </>
            ) : (
              <>
                <Save className="h-4 w-4" />
                Save Changes
              </>
            )}
          </button>
        </div>
      </form>

      {/* Delete confirmation */}
      {showDeleteDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-dialog-title"
            className="w-full max-w-md rounded-xl border border-border bg-card p-6 shadow-xl"
          >
            <div className="flex items-start justify-between">
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-red-500/10">
                <Trash2 className="h-5 w-5 text-red-500" />
              </div>

              <button
                type="button"
                onClick={() => setShowDeleteDialog(false)}
                disabled={deleting}
                className="rounded-lg p-2 text-muted-foreground transition hover:bg-accent"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <h2
              id="delete-dialog-title"
              className="mt-4 text-lg font-semibold"
            >
              Delete Product?
            </h2>

            <p className="mt-2 text-sm text-muted-foreground">
              Are you sure you want to delete{" "}
              <span className="font-medium text-foreground">
                {product.name}
              </span>
              ? This action cannot be undone.
            </p>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setShowDeleteDialog(false)}
                className="h-10 rounded-lg border border-border px-4 text-sm font-medium transition hover:bg-accent disabled:opacity-50 hover:text-red-500"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleDelete}
                disabled={deleting}
                className="flex h-10 items-center gap-2 rounded-lg bg-red-600 px-4 text-sm font-medium text-white transition hover:bg-red-700 disabled:opacity-50"
              >
                {deleting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Deleting...
                  </>
                ) : (
                  <>
                    <Trash2 className="h-4 w-4" />
                    Delete Product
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
