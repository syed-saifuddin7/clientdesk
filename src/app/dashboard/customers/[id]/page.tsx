
"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";

import CustomerDialog, {
  CustomerFormData,
} from "../customer-dialog";

import {
  ArrowLeft,
  Building2,
  Mail,
  Phone,
  CalendarDays,
  Clock,
  UserRound,
  Pencil,
  MessageSquare,
  Plus,
  Trash2,
  X,
  Save,
  ShoppingCart,
  IndianRupee,
  Wallet,
  Package,
} from "lucide-react";

import { Button } from "@/components/ui/button";

type Customer = {
  id: number;
  name: string;
  email: string;
  company: string;
  phone: string;
  status: "Active" | "Inactive";
  created_at: string;
  updated_at: string;
};

type CustomerNote = {
  id: number;
  customer_id: number;
  content: string;
  created_at: string;
  updated_at: string;
};

type Order = {
  id: number;
  order_number: string;
  customer_id: number;
  order_date: string;
  status: string;
  total: string | number;
  paid_amount: string | number;
  outstanding_amount: string | number;
  payment_status: string;
  item_count: number;
};

function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(value);
}

export default function CustomerProfilePage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();

  const [customer, setCustomer] = useState<Customer | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editOpen, setEditOpen] = useState(false);

  const [notes, setNotes] = useState<CustomerNote[]>([]);
  const [noteContent, setNoteContent] = useState("");
  const [notesLoading, setNotesLoading] = useState(true);
  const [savingNote, setSavingNote] = useState(false);
  const [editingNoteId, setEditingNoteId] = useState<number | null>(null);
  const [notesError, setNotesError] = useState("");

  const [orders, setOrders] = useState<Order[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [ordersError, setOrdersError] = useState("");

  // Fetch customer
  useEffect(() => {
    async function fetchCustomer() {
      try {
        const response = await fetch(`/api/customers/${params.id}`);
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || "Failed to fetch customer");
        }

        setCustomer(data);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Something went wrong"
        );
      } finally {
        setLoading(false);
      }
    }

    fetchCustomer();
  }, [params.id]);

  // Fetch customer notes
  useEffect(() => {
    async function fetchNotes() {
      try {
        const response = await fetch(`/api/customers/${params.id}/notes`);
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || "Failed to fetch notes");
        }

        setNotes(data);
      } catch (err) {
        setNotesError(
          err instanceof Error ? err.message : "Failed to load notes"
        );
      } finally {
        setNotesLoading(false);
      }
    }

    fetchNotes();
  }, [params.id]);

  // Fetch customer orders
  useEffect(() => {
    async function fetchOrders() {
      try {
        const response = await fetch(
          `/api/orders?customer_id=${params.id}`
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || "Failed to fetch orders");
        }

        setOrders(data.orders || []);
      } catch (err) {
        setOrdersError(
          err instanceof Error ? err.message : "Failed to load orders"
        );
      } finally {
        setOrdersLoading(false);
      }
    }

    fetchOrders();
  }, [params.id]);

  // Customer statistics (cancelled orders excluded)
  const activeOrders = orders.filter(
    (order) => order.status !== "Cancelled"
  );

  const totalOrders = activeOrders.length;

  const totalSpent = activeOrders.reduce(
    (total, order) => total + Number(order.total || 0),
    0
  );

  const outstandingBalance = activeOrders.reduce(
    (total, order) =>
      total + Number(order.outstanding_amount || 0),
    0
  );

  // Edit customer
  async function handleSaveCustomer(data: CustomerFormData) {
    if (!customer) return;

    const response = await fetch("/api/customers", {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        id: customer.id,
        ...data,
      }),
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error || "Failed to update customer");
    }

    setCustomer((previous) =>
      previous ? { ...previous, ...result } : previous
    );
  }

  // Add or update a note
  async function handleSaveNote() {
    const content = noteContent.trim();

    if (!content || savingNote) return;

    setSavingNote(true);
    setNotesError("");

    try {
      const response = await fetch(
        `/api/customers/${params.id}/notes`,
        {
          method: editingNoteId ? "PUT" : "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(
            editingNoteId
              ? { noteId: editingNoteId, content }
              : { content }
          ),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to save note");
      }

      if (editingNoteId) {
        setNotes((previous) =>
          previous.map((note) =>
            note.id === editingNoteId ? data : note
          )
        );
      } else {
        setNotes((previous) => [data, ...previous]);
      }

      setNoteContent("");
      setEditingNoteId(null);
    } catch (err) {
      setNotesError(
        err instanceof Error ? err.message : "Failed to save note"
      );
    } finally {
      setSavingNote(false);
    }
  }

  // Edit note
  function handleEditNote(note: CustomerNote) {
    setEditingNoteId(note.id);
    setNoteContent(note.content);
    setNotesError("");
  }

  // Delete note
  async function handleDeleteNote(noteId: number) {
    if (!window.confirm("Are you sure you want to delete this note?")) {
      return;
    }

    setNotesError("");

    try {
      const response = await fetch(
        `/api/customers/${params.id}/notes`,
        {
          method: "DELETE",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ noteId }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to delete note");
      }

      setNotes((previous) =>
        previous.filter((note) => note.id !== noteId)
      );

      if (editingNoteId === noteId) {
        setEditingNoteId(null);
        setNoteContent("");
      }
    } catch (err) {
      setNotesError(
        err instanceof Error ? err.message : "Failed to delete note"
      );
    }
  }

  if (loading) {
    return (
      <div className="p-8 text-muted-foreground">
        Loading customer profile...
      </div>
    );
  }

  if (error || !customer) {
    return (
      <div className="p-8">
        <p className="text-red-500">
          {error || "Customer not found"}
        </p>

        <Button
          variant="outline"
          className="mt-4"
          onClick={() => router.push("/dashboard/customers")}
        >
          Back to Customers
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6 md:p-8">

      {/* Back Button */}
      <Link
        href="/dashboard/customers"
        className="inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft size={16} />
        Back to Customers
      </Link>

      {/* Profile Header */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-border bg-card p-6 sm:flex-row sm:items-center">
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-blue-500/10 text-blue-500">
            <UserRound size={30} />
          </div>

          <div>
            <h1 className="text-2xl font-semibold text-foreground">
              {customer.name}
            </h1>

            <p className="mt-1 text-sm text-muted-foreground">
              Customer #{customer.id}
            </p>

            <span
              className={`mt-2 inline-flex rounded-full px-3 py-1 text-xs font-medium ${
                customer.status === "Active"
                  ? "bg-green-500/10 text-green-600 dark:text-green-400"
                  : "bg-red-500/10 text-red-600 dark:text-red-400"
              }`}
            >
              {customer.status}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            className="gap-2 bg-blue-600 text-white hover:bg-blue-700"
            onClick={() =>
              router.push(`/dashboard/orders/new/${customer.id}`)
            }
          >
            <Plus size={16} />
            Create Order
          </Button>

          <Button
            variant="outline"
            className="gap-2"
            onClick={() => setEditOpen(true)}
          >
            <Pencil size={16} />
            Edit Customer
          </Button>
        </div>
      </div>

      {/* Customer Statistics */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <div className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">Total Orders</p>
            <ShoppingCart className="h-5 w-5 text-blue-500" />
          </div>

          <p className="mt-3 text-2xl font-semibold">
            {ordersLoading ? "—" : totalOrders}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Excluding cancelled orders
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">Total Spent</p>
            <IndianRupee className="h-5 w-5 text-green-500" />
          </div>

          <p className="mt-3 text-2xl font-semibold">
            {ordersLoading ? "—" : formatCurrency(totalSpent)}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Order value excluding cancelled orders
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              Outstanding Balance
            </p>
            <Wallet className="h-5 w-5 text-orange-500" />
          </div>

          <p className="mt-3 text-2xl font-semibold">
            {ordersLoading ? "—" : formatCurrency(outstandingBalance)}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Remaining amount to be paid
          </p>
        </div>
      </div>

      {/* Customer Information */}
      <div className="rounded-xl border border-border bg-card p-6">
        <h2 className="text-lg font-semibold text-foreground">
          Customer Information
        </h2>

        <p className="mt-1 text-sm text-muted-foreground">
          Personal and business contact details
        </p>

        <div className="mt-6 grid gap-6 sm:grid-cols-2">
          <div className="flex items-start gap-3">
            <Mail className="mt-1 text-muted-foreground" size={20} />
            <div>
              <p className="text-sm text-muted-foreground">Email Address</p>
              <p className="mt-1 break-all font-medium text-foreground">
                {customer.email}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Phone className="mt-1 text-muted-foreground" size={20} />
            <div>
              <p className="text-sm text-muted-foreground">Phone Number</p>
              <p className="mt-1 font-medium text-foreground">
                {customer.phone}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Building2 className="mt-1 text-muted-foreground" size={20} />
            <div>
              <p className="text-sm text-muted-foreground">Company</p>
              <p className="mt-1 font-medium text-foreground">
                {customer.company}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <CalendarDays className="mt-1 text-muted-foreground" size={20} />
            <div>
              <p className="text-sm text-muted-foreground">Date Added</p>
              <p className="mt-1 font-medium text-foreground">
                {new Date(customer.created_at).toLocaleDateString()}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Clock className="mt-1 text-muted-foreground" size={20} />
            <div>
              <p className="text-sm text-muted-foreground">Last Updated</p>
              <p className="mt-1 font-medium text-foreground">
                {new Date(customer.updated_at).toLocaleDateString()}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Orders */}
      <div className="rounded-xl border border-border bg-card p-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-semibold text-foreground">
              Recent Orders
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Orders placed by this customer
            </p>
          </div>

          <Link
            href="/dashboard/orders"
            className="text-sm font-medium text-blue-600 hover:underline"
          >
            View All Orders
          </Link>
        </div>

        {ordersError ? (
          <p className="mt-5 text-sm text-red-500">{ordersError}</p>
        ) : ordersLoading ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            Loading orders...
          </p>
        ) : orders.length === 0 ? (
          <div className="mt-5 rounded-lg border border-dashed border-border py-10 text-center">
            <Package className="mx-auto h-8 w-8 text-muted-foreground" />
            <p className="mt-3 font-medium">No orders yet</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Orders created for this customer will appear here.
            </p>
          </div>
        ) : (
          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[650px] text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="px-3 py-3 font-medium">Order</th>
                  <th className="px-3 py-3 font-medium">Date</th>
                  <th className="px-3 py-3 font-medium">Items</th>
                  <th className="px-3 py-3 font-medium">Total</th>
                  <th className="px-3 py-3 font-medium">Payment</th>
                  <th className="px-3 py-3 font-medium">Status</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-border">
                {orders.slice(0, 5).map((order) => (
                  <tr
                    key={order.id}
                    className="transition hover:bg-muted/30"
                  >
                    <td className="px-3 py-4">
                      <Link
                        href={`/dashboard/orders/${order.id}`}
                        className="font-medium text-blue-600 hover:underline"
                      >
                        {order.order_number}
                      </Link>
                    </td>

                    <td className="whitespace-nowrap px-3 py-4 text-muted-foreground">
                      {new Date(order.order_date).toLocaleDateString()}
                    </td>

                    <td className="px-3 py-4">
                      {order.item_count}
                    </td>

                    <td className="whitespace-nowrap px-3 py-4 font-medium">
                      {formatCurrency(Number(order.total))}
                    </td>

                    <td className="px-3 py-4">
                      <span className="text-muted-foreground">
                        {order.payment_status}
                      </span>
                    </td>

                    <td className="px-3 py-4">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
                          order.status === "Cancelled"
                            ? "bg-red-500/10 text-red-600"
                            : order.status === "Delivered"
                              ? "bg-green-500/10 text-green-600"
                              : "bg-blue-500/10 text-blue-600"
                        }`}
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

      {/* Customer Notes */}
      <div className="rounded-xl border border-border bg-card p-6">
        <div className="flex items-center gap-3">
          <div className="rounded-lg bg-blue-500/10 p-2 text-blue-500">
            <MessageSquare size={20} />
          </div>

          <div>
            <h2 className="text-lg font-semibold text-foreground">
              Customer Notes
            </h2>
            <p className="text-sm text-muted-foreground">
              Keep track of important customer information
            </p>
          </div>
        </div>

        <div className="mt-6 space-y-3">
          <textarea
            value={noteContent}
            onChange={(e) => setNoteContent(e.target.value)}
            placeholder="Write something about this customer..."
            maxLength={5000}
            rows={4}
            className="w-full resize-y rounded-lg border border-input bg-background p-3 text-sm text-foreground outline-none placeholder:text-muted-foreground focus:ring-2 focus:ring-ring"
          />

          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <p className="text-xs text-muted-foreground">
              {noteContent.length}/5000 characters
            </p>

            <div className="flex gap-2">
              {editingNoteId && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setEditingNoteId(null);
                    setNoteContent("");
                    setNotesError("");
                  }}
                >
                  <X size={16} />
                  Cancel
                </Button>
              )}

              <Button
                type="button"
                disabled={!noteContent.trim() || savingNote}
                onClick={handleSaveNote}
                className="gap-2 bg-blue-600 text-white hover:bg-blue-700"
              >
                {editingNoteId ? (
                  <Save size={16} />
                ) : (
                  <Plus size={16} />
                )}

                {savingNote
                  ? "Saving..."
                  : editingNoteId
                    ? "Save Changes"
                    : "Add Note"}
              </Button>
            </div>
          </div>
        </div>

        {notesError && (
          <p className="mt-3 text-sm text-red-500">{notesError}</p>
        )}

        <div className="mt-8 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-medium text-foreground">All Notes</h3>

            <span className="rounded-full bg-muted px-3 py-1 text-xs text-muted-foreground">
              {notes.length} {notes.length === 1 ? "Note" : "Notes"}
            </span>
          </div>

          {notesLoading ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              Loading notes...
            </p>
          ) : notes.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border py-10 text-center">
              <MessageSquare
                size={28}
                className="mx-auto text-muted-foreground"
              />
              <p className="mt-3 font-medium text-foreground">
                No notes yet
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                Add your first note about this customer.
              </p>
            </div>
          ) : (
            notes.map((note) => (
              <div
                key={note.id}
                className="rounded-lg border border-border bg-background p-4"
              >
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                  <div className="min-w-0 flex-1">
                    <p className="whitespace-pre-wrap break-words text-sm leading-6 text-foreground">
                      {note.content}
                    </p>

                    <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                      <span>
                        {new Date(note.created_at).toLocaleString()}
                      </span>

                      {note.updated_at !== note.created_at && (
                        <span>
                          Edited {new Date(note.updated_at).toLocaleString()}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex shrink-0 gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => handleEditNote(note)}
                      className="gap-1"
                    >
                      <Pencil size={14} />
                      Edit
                    </Button>

                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => handleDeleteNote(note.id)}
                      className="gap-1 border-red-500/30 text-red-500 hover:bg-red-500 hover:text-white"
                    >
                      <Trash2 size={14} />
                      Delete
                    </Button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Edit Customer Dialog */}
      <CustomerDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        initialData={{
          name: customer.name,
          email: customer.email,
          company: customer.company,
          phone: customer.phone,
          status: customer.status,
        }}
        onSave={handleSaveCustomer}
      />

    </div>
  );
}
