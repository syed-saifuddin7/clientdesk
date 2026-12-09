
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

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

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
  Pencil,
  Trash2,
  Filter,
  RotateCcw,
} from "lucide-react";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import CustomerDialog from "./customer-dialog";
import type { CustomerFormData } from "./customer-dialog";

type Customer = {
  id: number | string;
  name: string;
  email: string;
  company: string;
  phone: string;
  status: "Active" | "Inactive";
  created_at?: string;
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

export default function CustomersPage() {
  const [customerList, setCustomerList] = useState<Customer[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState("");

  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedCustomer, setSelectedCustomer] =
    useState<Customer | null>(null);

  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [customerToDelete, setCustomerToDelete] =
    useState<Customer | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  // Filter states
  const [statusFilter, setStatusFilter] = useState("All");
  const [companyFilter, setCompanyFilter] = useState("All");
  const [dateSort, setDateSort] = useState("newest");

  // Pagination states
  const [pageIndex, setPageIndex] = useState(0);
  const pageSize = 5;

  // Fetch customers
  useEffect(() => {
    let ignore = false;

    async function fetchCustomers() {
      try {
        const response = await fetch("/api/customers");

        if (!response.ok) {
          const data = await response.json();
          throw new Error(data.error || "Failed to fetch customers");
        }

        const data: Customer[] = await response.json();

        if (!ignore) {
          setCustomerList(data);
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

    fetchCustomers();

    return () => {
      ignore = true;
    };
  }, []);

  // Get unique companies
  const companies = Array.from(
    new Set(
      customerList
        .map((customer) => customer.company.trim())
        .filter(Boolean)
    )
  ).sort((a, b) => a.localeCompare(b));

  // Apply filters and date sorting
  const filteredCustomers = customerList
    .filter((customer) => {
      const matchesStatus =
        statusFilter === "All" ||
        customer.status === statusFilter;

      const matchesCompany =
        companyFilter === "All" ||
        customer.company === companyFilter;

      return matchesStatus && matchesCompany;
    })
    .sort((a, b) => {
      const dateA = a.created_at
        ? new Date(a.created_at).getTime()
        : Number(a.id);

      const dateB = b.created_at
        ? new Date(b.created_at).getTime()
        : Number(b.id);

      return dateSort === "newest"
        ? dateB - dateA
        : dateA - dateB;
    });

  // Save customer
  const handleSaveCustomer = async (
    customerData: CustomerFormData
  ) => {
    const isEditing = !!selectedCustomer;

    const response = await fetch("/api/customers", {
      method: isEditing ? "PUT" : "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(
        isEditing
          ? { ...customerData, id: selectedCustomer.id }
          : customerData
      ),
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error || "Failed to save customer");
    }

    const savedCustomer: Customer = result;

    if (isEditing) {
      setCustomerList((previous) =>
        previous.map((customer) =>
          customer.id === savedCustomer.id
            ? { ...customer, ...savedCustomer }
            : customer
        )
      );
    } else {
      setCustomerList((previous) => [
        savedCustomer,
        ...previous,
      ]);
      setPageIndex(0);
    }

    setSelectedCustomer(null);
  };

  // Open edit dialog
  const handleEdit = (customer: Customer) => {
    setSelectedCustomer(customer);
    setDialogOpen(true);
  };

  // Delete customer
  const handleDeleteCustomer = async () => {
    if (!customerToDelete) return;

    setIsDeleting(true);
    setDeleteError("");

    try {
      const response = await fetch("/api/customers", {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          id: customerToDelete.id,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Failed to delete customer");
      }

      setCustomerList((previous) =>
        previous.filter(
          (customer) => customer.id !== customerToDelete.id
        )
      );

      setDeleteDialogOpen(false);
      setCustomerToDelete(null);
    } catch (error) {
      setDeleteError(
        error instanceof Error
          ? error.message
          : "Something went wrong"
      );
    } finally {
      setIsDeleting(false);
    }
  };

  // Table columns
  const columns: ColumnDef<typeof features, Customer>[] = [
    {
      accessorKey: "name",
      header: "Customer",
      sortFn: "alphanumeric",
      cell: (info) => {
        const customer = info.row.original;

        return (
          <div>
            <Link
              href={`/dashboard/customers/${customer.id}`}
              className="font-medium text-foreground transition-colors hover:text-blue-500 hover:underline"
            >
              {customer.name}
            </Link>

            <p className="mt-1 text-xs text-muted-foreground">
              {customer.email}
            </p>
          </div>
        );
      },
    },
    {
      accessorKey: "company",
      header: "Company",
      sortFn: "alphanumeric",
    },
    {
      accessorKey: "phone",
      header: "Phone",
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: (info) => {
        const status = info.row.original.status;

        return (
          <span
            className={`rounded-full px-3 py-1 text-xs font-medium ${
              status === "Active"
                ? "bg-green-500/10 text-green-700 dark:text-green-400"
                : "bg-red-500/10 text-red-700 dark:text-red-400"
            }`}
          >
            {status}
          </span>
        );
      },
    },
    {
      id: "actions",
      header: "Actions",
      enableSorting: false,
      cell: (info) => (
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleEdit(info.row.original)}
            className="border-blue-500/30 bg-blue-500/10 text-blue-600 hover:bg-blue-500/20 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
          >
            <Pencil size={14} />
            Edit
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setCustomerToDelete(info.row.original);
              setDeleteError("");
              setDeleteDialogOpen(true);
            }}
            className="border-red-500/30 bg-red-500/10 text-red-600 hover:bg-red-500/20 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300"
          >
            <Trash2 size={14} />
            Delete
          </Button>
        </div>
      ),
    },
  ];

  // TanStack table: filtering and sorting only
  const table = useTable(
    {
      features,
      columns,
      data: filteredCustomers,

      globalFilterFn: (row, _columnId, filterValue) => {
        const customer = row.original;

        const searchableText = [
          customer.name,
          customer.email,
          customer.company,
          customer.phone,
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

  // Get all filtered and sorted rows
  const allRows = table.getRowModel().rows;

  // Calculate pagination
  const pageCount = Math.max(
    Math.ceil(allRows.length / pageSize),
    1
  );

  // Get rows for current page
  const paginatedRows = allRows.slice(
    pageIndex * pageSize,
    (pageIndex + 1) * pageSize
  );

  // Keep page index valid when filters or data change


  // Reset all filters and search
  const resetFilters = () => {
    setStatusFilter("All");
    setCompanyFilter("All");
    setDateSort("newest");

    table.setGlobalFilter("");
    setPageIndex(0);
  };

  return (
    <div className="space-y-8">

      {/* Page Heading */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">
          Customers
        </h1>

        <p className="mt-2 text-muted-foreground">
          Manage and track all your customers in one place.
        </p>
      </div>

      {/* Customer Table */}
      <div className="overflow-hidden rounded-xl border border-border bg-card text-card-foreground shadow-sm">

        {/* Table Header */}
        <div className="flex flex-col gap-4 p-5 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-xl font-semibold">
              All Customers
            </h2>

            <p className="mt-1 text-sm text-muted-foreground">
              {table.getFilteredRowModel().rows.length} customers found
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
                placeholder="Search customers..."
                value={table.state.globalFilter ?? ""}
                onChange={(event) => {
                  table.setGlobalFilter(event.target.value);
                  setPageIndex(0);
                }}
                className="w-full rounded-lg border border-input bg-background py-2.5 pl-10 pr-4 text-sm text-foreground outline-none placeholder:text-muted-foreground focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
              />
            </div>

            <Button
              onClick={() => {
                setSelectedCustomer(null);
                setDialogOpen(true);
              }}
              className="bg-blue-500 text-white transition hover:bg-blue-600"
            >
              <Plus size={18} />
              Add Customer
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
              className="flex h-10 items-center justify-center gap-2 rounded-lg border border-border px-4 text-sm font-medium transition hover:bg-accent text-blue-500"
            >
              <RotateCcw size={13} />
              Reset Filters
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">

            {/* Status Filter */}
            <div className="space-y-2">
              <label className="text-xs font-medium text-muted-foreground">
                Customer Status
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
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>

            {/* Company Filter */}
            <div className="space-y-2">
              <label className="text-xs font-medium text-muted-foreground">
                Company
              </label>

              <select
                value={companyFilter}
                onChange={(event) => {
                  setCompanyFilter(event.target.value);
                  setPageIndex(0);
                }}
                className="w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm text-foreground outline-none focus:ring-2 focus:ring-blue-500/20"
              >
                <option value="All">All Companies</option>

                {companies.map((company) => (
                  <option key={company} value={company}>
                    {company}
                  </option>
                ))}
              </select>
            </div>

            {/* Date Sorting */}
            <div className="space-y-2">
              <label className="text-xs font-medium text-muted-foreground">
                Date Added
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
                    Loading customers...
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
                    No customers found. Try changing your filters.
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

      {/* Add / Edit Customer Dialog */}
      <CustomerDialog
        key={selectedCustomer?.id ?? "new-customer"}
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        initialData={selectedCustomer}
        onSave={handleSaveCustomer}
      />

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={deleteDialogOpen}
        onOpenChange={(open) => {
          if (!isDeleting) {
            setDeleteDialogOpen(open);

            if (!open) {
              setCustomerToDelete(null);
              setDeleteError("");
            }
          }
        }}
      >
        <DialogContent className="border-border bg-card text-card-foreground sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Delete Customer?</DialogTitle>

            <DialogDescription className="text-muted-foreground">
              Are you sure you want to delete{" "}
              <span className="font-semibold text-foreground">
                {customerToDelete?.name}
              </span>
              ? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>

          {deleteError && (
            <p className="text-sm text-red-600 dark:text-red-400">
              {deleteError}
            </p>
          )}

          <div className="flex justify-end gap-3 pt-4">
            <Button
              variant="outline"
              className="border-gray-500 bg-white text-black hover:bg-red-500 hover:text-white dark:border-white dark:bg-background dark:text-white dark:hover:bg-red-500 dark:hover:text-white"
              disabled={isDeleting}
              onClick={() => {
                setDeleteDialogOpen(false);
                setCustomerToDelete(null);
                setDeleteError("");
              }}
            >
              Cancel
            </Button>

            <Button
              variant="destructive"
              disabled={isDeleting}
              onClick={handleDeleteCustomer}
            >
              <Trash2 size={16} />
              {isDeleting ? "Deleting..." : "Delete Customer"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

    </div>
  );
}
