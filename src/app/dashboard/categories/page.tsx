
"use client";

import { useEffect, useState } from "react";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Tags,
  X,
  Loader2,
  CalendarDays,
  Package,
  AlertTriangle,
} from "lucide-react";

type Category = {
  id: number | string;
  name: string;
  created_at: string;
  updated_at: string;
  product_count: number;
};

export default function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [totalProducts, setTotalProducts] = useState(0);
  const [search, setSearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<number | string | null>(null);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [deletingCategory, setDeletingCategory] = useState<Category | null>(null);

  const [categoryName, setCategoryName] = useState("");

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Fetch categories and product count
  useEffect(() => {
    let cancelled = false;

    const loadCategories = async () => {
      try {
        const response = await fetch("/api/categories");
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || "Failed to fetch categories");
        }

        if (cancelled) return;

        setCategories(data.categories ?? []);
        setTotalProducts(Number(data.totalProducts ?? 0));
        setError("");
      } catch (err) {
        if (cancelled) return;

        setError(
          err instanceof Error ? err.message : "Something went wrong"
        );
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadCategories();

    return () => {
      cancelled = true;
    };
  }, []);

  // Refresh categories after changes
  const refreshCategories = async () => {
    try {
      const response = await fetch("/api/categories");
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to fetch categories");
      }

      setCategories(data.categories ?? []);
      setTotalProducts(Number(data.totalProducts ?? 0));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to refresh categories"
      );
    }
  };

  // Open add dialog
  const handleAdd = () => {
    setEditingCategory(null);
    setCategoryName("");
    setError("");
    setSuccess("");
    setDialogOpen(true);
  };

  // Open edit dialog
  const handleEdit = (category: Category) => {
    setEditingCategory(category);
    setCategoryName(category.name);
    setError("");
    setSuccess("");
    setDialogOpen(true);
  };

  // Save category
  const handleSave = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const trimmedName = categoryName.trim();

    if (!trimmedName) {
      setError("Please enter a category name.");
      return;
    }

    try {
      setSaving(true);
      setError("");

      const response = await fetch("/api/categories", {
        method: editingCategory ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(
          editingCategory
            ? { id: editingCategory.id, name: trimmedName }
            : { name: trimmedName }
        ),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to save category");
      }

      setDialogOpen(false);
      setCategoryName("");
      setEditingCategory(null);

      setSuccess(
        editingCategory
          ? "Category updated successfully."
          : "Category added successfully."
      );

      await refreshCategories();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong"
      );
    } finally {
      setSaving(false);
    }
  };

  // Open delete confirmation dialog
  const handleDelete = (category: Category) => {
    setDeletingCategory(category);
    setError("");
    setSuccess("");
    setDeleteDialogOpen(true);
  };

  // Confirm category deletion
  const confirmDelete = async () => {
    if (!deletingCategory) return;

    try {
      setDeletingId(deletingCategory.id);
      setError("");

      const response = await fetch("/api/categories", {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ id: deletingCategory.id }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to delete category");
      }

      setDeleteDialogOpen(false);
      setDeletingCategory(null);

      await refreshCategories();

      setSuccess("Category deleted successfully.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong"
      );
    } finally {
      setDeletingId(null);
    }
  };

  // Search
  const filteredCategories = categories.filter((category) =>
    category.name.toLowerCase().includes(search.toLowerCase())
  );

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  return (
    <div className="mx-auto max-w-7xl space-y-7">

      {/* Page heading */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Tags size={15} />
            <span>Warehouse</span>
            <span>/</span>
            <span className="text-foreground">Categories</span>
          </div>

          <h2 className="mt-2 text-2xl font-bold tracking-tight">
            Categories
          </h2>

          <p className="mt-1 text-sm text-muted-foreground">
            Manage and organize your product categories.
          </p>
        </div>

        <button
          onClick={handleAdd}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700"
        >
          <Plus size={17} />
          Add Category
        </button>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

        {/* Total Categories */}
        <div className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">
                Total Categories
              </p>

              <p className="mt-2 text-3xl font-bold tabular-nums">
                {categories.length}
              </p>
            </div>

            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-500/10 text-blue-500">
              <Tags size={21} />
            </div>
          </div>
        </div>

        {/* Total Products Under Categories */}
        <div className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">
                Total Products Under Categories
              </p>

              <p className="mt-2 text-3xl font-bold tabular-nums">
                {totalProducts}
              </p>
            </div>

            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-purple-500/10 text-purple-500">
              <Package size={21} />
            </div>
          </div>
        </div>

      </div>

      {/* Notifications */}
      {success && (
        <div className="flex items-center justify-between rounded-lg border border-green-500/20 bg-green-500/10 px-4 py-3 text-sm text-green-600 dark:text-green-400">
          {success}

          <button onClick={() => setSuccess("")}>
            <X size={16} />
          </button>
        </div>
      )}

      {error && !dialogOpen && !deleteDialogOpen && (
        <div className="flex items-center justify-between rounded-lg border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-600 dark:text-red-400">
          {error}

          <button onClick={() => setError("")}>
            <X size={16} />
          </button>
        </div>
      )}

      {/* Categories table */}
      <div className="overflow-hidden rounded-xl border border-border bg-card">

        {/* Table toolbar */}
        <div className="flex flex-col gap-3 border-b border-border p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="font-semibold">All Categories</h3>

            <p className="mt-1 text-xs text-muted-foreground">
              View and manage your registered categories.
            </p>
          </div>

          <div className="relative w-full sm:max-w-xs">
            <Search
              size={17}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
            />

            <input
              type="text"
              placeholder="Search categories..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-10 w-full rounded-lg border border-input bg-background pl-9 pr-3 text-sm outline-none transition placeholder:text-muted-foreground focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
            />
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-muted/50">
              <tr>
                <th className="px-5 py-3.5 font-medium text-muted-foreground">
                  Category
                </th>

                <th className="px-5 py-3.5 font-medium text-muted-foreground">
                  Products
                </th>

                <th className="hidden px-5 py-3.5 font-medium text-muted-foreground sm:table-cell">
                  Created On
                </th>

                <th className="px-5 py-3.5 text-right font-medium text-muted-foreground">
                  Actions
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-border">

              {loading ? (
                <tr>
                  <td colSpan={4} className="py-16 text-center">
                    <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
                      <Loader2 size={17} className="animate-spin" />
                      Loading categories...
                    </div>
                  </td>
                </tr>
              ) : filteredCategories.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-5 py-16 text-center">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
                      <Tags size={22} />
                    </div>

                    <p className="mt-3 font-medium">
                      {search ? "No categories found" : "No categories yet"}
                    </p>

                    <p className="mt-1 text-sm text-muted-foreground">
                      {search
                        ? "Try searching with a different name."
                        : "Add your first category to get started."}
                    </p>

                    {!search && (
                      <button
                        onClick={handleAdd}
                        className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
                      >
                        <Plus size={16} />
                        Add your first category
                      </button>
                    )}
                  </td>
                </tr>
              ) : (
                filteredCategories.map((category) => (
                  <tr
                    key={category.id}
                    className="transition-colors hover:bg-muted/40"
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-500/10 text-blue-500">
                          <Tags size={17} />
                        </div>

                        <div className="min-w-0">
                          <p className="truncate font-medium">
                            {category.name}
                          </p>

                          <p className="mt-0.5 text-xs text-muted-foreground">
                            ID: {category.id}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <Package size={15} />

                        <span className="font-medium text-foreground tabular-nums">
                          {category.product_count ?? 0}
                        </span>
                      </div>
                    </td>

                    <td className="hidden px-5 py-4 text-muted-foreground sm:table-cell">
                      <div className="flex items-center gap-2">
                        <CalendarDays size={15} />
                        {formatDate(category.created_at)}
                      </div>
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleEdit(category)}
                          title="Edit category"
                          className="rounded-lg p-2 text-muted-foreground transition hover:bg-blue-500/10 hover:text-blue-500"
                        >
                          <Pencil size={16} />
                        </button>

                        <button
                          onClick={() => handleDelete(category)}
                          disabled={deletingId === category.id}
                          title="Delete category"
                          className="rounded-lg p-2 text-muted-foreground transition hover:bg-red-500/10 hover:text-red-500 disabled:opacity-50"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}

            </tbody>
          </table>
        </div>

        {/* Table footer */}
        {!loading && categories.length > 0 && (
          <div className="border-t border-border px-5 py-3">
            <p className="text-xs text-muted-foreground">
              Showing {filteredCategories.length} of {categories.length} categories
            </p>
          </div>
        )}
      </div>

      {/* Add / Edit dialog */}
      {dialogOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-xl border border-border bg-card p-6 shadow-2xl">

            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-lg font-semibold">
                  {editingCategory ? "Edit Category" : "Add Category"}
                </h3>

                <p className="mt-1 text-sm text-muted-foreground">
                  {editingCategory
                    ? "Update the category information."
                    : "Enter a name for your new category."}
                </p>
              </div>

              <button
                onClick={() => setDialogOpen(false)}
                disabled={saving}
                className="rounded-lg p-1.5 text-muted-foreground transition hover:bg-muted hover:text-foreground"
              >
                <X size={19} />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-6 space-y-5">

              <div className="space-y-2">
                <label
                  htmlFor="categoryName"
                  className="text-sm font-medium"
                >
                  Category Name
                </label>

                <input
                  id="categoryName"
                  type="text"
                  autoFocus
                  placeholder="e.g. Electronics"
                  value={categoryName}
                  onChange={(e) => setCategoryName(e.target.value)}
                  maxLength={100}
                  className="h-11 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none transition placeholder:text-muted-foreground focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                />
              </div>

              {error && (
                <div className="rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2.5 text-sm text-red-600 dark:text-red-400">
                  {error}
                </div>
              )}

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setDialogOpen(false)}
                  className="rounded-lg border border-border px-4 py-2.5 text-sm font-medium transition hover:bg-muted disabled:opacity-50 hover:bg-red-500"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving || !categoryName.trim()}
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving && (
                    <Loader2 size={16} className="animate-spin" />
                  )}

                  {editingCategory ? "Save Changes" : "Add Category"}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* Delete confirmation dialog */}
      {deleteDialogOpen && deletingCategory && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-xl border border-border bg-card p-6 shadow-2xl">

            <div className="flex items-start gap-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-red-500/10 text-red-500">
                <AlertTriangle size={22} />
              </div>

              <div>
                <h3 className="text-lg font-semibold">
                  Delete Category
                </h3>

                <p className="mt-1 text-sm text-muted-foreground">
                  Are you sure you want to delete{" "}
                  <span className="font-semibold text-foreground">
                    {deletingCategory.name}
                  </span>
                  ? This action cannot be undone.
                </p>
              </div>
            </div>

            {error && (
              <div className="mt-5 rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2.5 text-sm text-red-600 dark:text-red-400">
                {error}
              </div>
            )}

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                disabled={deletingId !== null}
                onClick={() => {
                  setDeleteDialogOpen(false);
                  setDeletingCategory(null);
                  setError("");
                }}
                className="rounded-lg border border-border px-4 py-2.5 text-sm font-medium transition hover:bg-muted disabled:opacity-50 hover:text-red-500"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={confirmDelete}
                disabled={deletingId !== null}
                className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {deletingId !== null && (
                  <Loader2 size={16} className="animate-spin" />
                )}

                Delete Category
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
