
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Package,
  Save,
  Loader2,
  ImagePlus,
  X,
} from "lucide-react";

type Option = {
  id: number | string;
  name: string;
};

export default function NewProductPage() {
  const router = useRouter();

  const [brands, setBrands] = useState<Option[]>([]);
  const [categories, setCategories] = useState<Option[]>([]);

  const [name, setName] = useState("");
  const [sku, setSku] = useState("");
  const [brandId, setBrandId] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [price, setPrice] = useState("");
  const [stock, setStock] = useState("");
  const [description, setDescription] = useState("");

  const [image, setImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState("");

  const [loadingOptions, setLoadingOptions] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Fetch available brands and categories
  useEffect(() => {
    let cancelled = false;

    async function loadOptions() {
      try {
        setLoadingOptions(true);

        const [brandResponse, categoryResponse] = await Promise.all([
          fetch("/api/brands"),
          fetch("/api/categories"),
        ]);

        const [brandData, categoryData] = await Promise.all([
          brandResponse.json(),
          categoryResponse.json(),
        ]);

        if (!brandResponse.ok || !categoryResponse.ok) {
          throw new Error("Failed to load brands and categories");
        }

        if (!cancelled) {
          setBrands(brandData.brands || []);
          setCategories(categoryData.categories || []);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Failed to load form options"
          );
        }
      } finally {
        if (!cancelled) {
          setLoadingOptions(false);
        }
      }
    }

    loadOptions();

    return () => {
      cancelled = true;
    };
  }, []);

  // Clean up image preview URL
  useEffect(() => {
    return () => {
      if (imagePreview) {
        URL.revokeObjectURL(imagePreview);
      }
    };
  }, [imagePreview]);

  // Handle image selection
  function handleImageChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];

    if (!file) return;

    setError("");

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

    if (!allowedTypes.includes(file.type)) {
      setError("Only JPEG, PNG and WebP images are allowed");
      e.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Image must be smaller than 5 MB");
      e.target.value = "";
      return;
    }

    setImage(file);
    setImagePreview(URL.createObjectURL(file));
  }

  // Create product
  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    if (!name.trim()) {
      setError("Product name is required");
      return;
    }

    if (!brandId || !categoryId) {
      setError("Please select a brand and category");
      return;
    }

    if (
      price.trim() === "" ||
      Number(price) < 0 ||
      !Number.isFinite(Number(price))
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

    try {
      setSaving(true);

      let imageUrl: string | null = null;
      let imagePath: string | null = null;
      // Upload image if one was selected
      if (image) {
        const formData = new FormData();
        formData.append("image", image);

        const uploadResponse = await fetch("/api/products/upload-image", {
          method: "POST",
          body: formData,
        });

        const uploadData = await uploadResponse.json();

        if (!uploadResponse.ok) {
          throw new Error(uploadData.error || "Failed to upload image");
        }

        imageUrl = uploadData.imageUrl;
        imagePath = uploadData.filePath;
      }

      // Create product
      const response = await fetch("/api/products", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: name.trim(),
          sku: sku.trim(),
          brand_id: brandId,
          category_id: categoryId,
          price: Number(price),
          stock: Number(stock),
          description: description.trim(),
          image_url: imageUrl,
          image_path: imagePath,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to create product");
      }

      router.push(`/dashboard/products/${data.id}`);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong"
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-4 sm:p-6 lg:p-8">
      {/* Header */}
      <div>
        <Link
          href="/dashboard/products"
          className="mb-4 inline-flex items-center gap-2 text-sm text-muted-foreground transition hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Products
        </Link>

        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-500/10">
            <Package className="h-5 w-5 text-blue-500" />
          </div>

          <div>
            <h1 className="text-2xl font-semibold tracking-tight">
              Create Product
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Add a new product to your inventory.
            </p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Basic Information */}
        <section className="space-y-5 rounded-xl border border-border bg-card p-5 sm:p-6">
          <div>
            <h2 className="font-semibold">Basic Information</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Enter the product&apos;s name and identification details.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div className="space-y-2 sm:col-span-2">
              <label htmlFor="product-name" className="text-sm font-medium">
                Product Name <span className="text-red-500">*</span>
              </label>
              <input
                id="product-name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. iPhone 17 Pro"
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
                placeholder="e.g. IP17P-256"
                className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
              />
              <p className="text-xs text-muted-foreground">
                Optional unique product identifier.
              </p>
            </div>
          </div>
        </section>

        {/* Product Image */}
        <section className="space-y-5 rounded-xl border border-border bg-card p-5 sm:p-6">
          <div>
            <h2 className="font-semibold">Product Image</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Upload an image of your product (optional).
            </p>
          </div>

          {imagePreview ? (
            <div className="relative w-fit">
              <img
                src={imagePreview}
                alt="Product preview"
                className="h-48 w-48 rounded-xl border border-border object-cover"
              />

              <button
                type="button"
                onClick={() => {
                  setImage(null);
                  setImagePreview("");
                }}
                className="absolute -right-2 -top-2 flex h-8 w-8 items-center justify-center rounded-full border border-border bg-background text-foreground shadow-sm transition hover:bg-accent"
                aria-label="Remove selected image"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <label
              htmlFor="product-image"
              className="flex min-h-44 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-border bg-muted/20 px-4 py-8 text-center transition hover:border-blue-500/50 hover:bg-muted/40"
            >
              <ImagePlus className="mb-3 h-9 w-9 text-muted-foreground" />
              <span className="text-sm font-medium">
                Click to upload an image
              </span>
              <span className="mt-1 text-xs text-muted-foreground">
                JPEG, PNG or WebP · Maximum 5 MB
              </span>
            </label>
          )}

          <input
            id="product-image"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleImageChange}
            className="hidden"
          />

          {imagePreview && (
            <label
              htmlFor="product-image"
              className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm font-medium transition hover:bg-accent"
            >
              <ImagePlus className="h-4 w-4" />
              Change Image
            </label>
          )}
        </section>

        {/* Classification */}
        <section className="space-y-5 rounded-xl border border-border bg-card p-5 sm:p-6">
          <div>
            <h2 className="font-semibold">Classification</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Assign this product to a brand and category.
            </p>
          </div>

          {loadingOptions ? (
            <div className="flex items-center gap-2 py-3 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              Loading brands and categories...
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div className="space-y-2">
                <label htmlFor="product-brand" className="text-sm font-medium">
                  Brand <span className="text-red-500">*</span>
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
                {brands.length === 0 && (
                  <p className="text-xs text-amber-600">
                    No brands found. Create a brand first.
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <label htmlFor="product-category" className="text-sm font-medium">
                  Category <span className="text-red-500">*</span>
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
                {categories.length === 0 && (
                  <p className="text-xs text-amber-600">
                    No categories found. Create a category first.
                  </p>
                )}
              </div>
            </div>
          )}
        </section>

        {/* Pricing and Inventory */}
        <section className="space-y-5 rounded-xl border border-border bg-card p-5 sm:p-6">
          <div>
            <h2 className="font-semibold">Pricing & Inventory</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Set the selling price and available stock quantity.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <label htmlFor="product-price" className="text-sm font-medium">
                Price (₹) <span className="text-red-500">*</span>
              </label>
              <input
                id="product-price"
                type="number"
                required
                min="0"
                step="0.01"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="0.00"
                className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
              />
            </div>

            <div className="space-y-2">
              <label htmlFor="product-stock" className="text-sm font-medium">
                Stock Quantity <span className="text-red-500">*</span>
              </label>
              <input
                id="product-stock"
                type="number"
                required
                min="0"
                step="1"
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                placeholder="0"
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
              Provide additional information about this product.
            </p>
          </div>

          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={5}
            placeholder="Describe your product, its features and specifications..."
            className="w-full resize-y rounded-lg border border-input bg-background p-3 text-sm outline-none focus:ring-2 focus:ring-ring"
          />
        </section>

        {/* Error */}
        {error && (
          <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-500">
            {error}
          </div>
        )}

        {/* Actions */}
        <div className="flex flex-col-reverse justify-end gap-3 sm:flex-row">
          <Link
            href="/dashboard/products"
            className="flex h-10 items-center justify-center rounded-lg border border-border px-5 text-sm font-medium transition hover:bg-accent hover:bg-red-500"
          >
            Cancel
          </Link>

          <button
            type="submit"
            disabled={
              saving ||
              loadingOptions ||
              brands.length === 0 ||
              categories.length === 0
            }
            className="flex h-10 items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Creating Product...
              </>
            ) : (
              <>
                <Save className="h-4 w-4" />
                Create Product
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
