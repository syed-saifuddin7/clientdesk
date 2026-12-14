
import { NextResponse } from "next/server";
import { pool } from "@/lib/database";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { logAuditEvent } from "@/lib/audit-log";

async function getAuthenticatedSession() {
  return auth.api.getSession({
    headers: await headers(),
  });
}

// GET: Fetch one order with its items and payments
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getAuthenticatedSession();

    if (!session) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const { id } = await params;
    const orderId = Number(id);

    if (!Number.isSafeInteger(orderId) || orderId <= 0) {
      return NextResponse.json(
        { error: "Invalid order ID" },
        { status: 400 }
      );
    }

    const orderResult = await pool.query(
      `SELECT
         o.id,
         o.order_number,
         o.customer_id,
         c.name AS customer_name,
         c.email AS customer_email,
         c.company AS customer_company,
         c.phone AS customer_phone,
         o.order_date,
         o.status,
         o.subtotal,
         o.discount,
         o.tax,
         o.total,
         o.notes,
         o.created_at,
         o.updated_at
       FROM public.orders o
       INNER JOIN public.customers c
         ON c.id = o.customer_id
        AND c.user_id = o.user_id
       WHERE o.id = $1
         AND o.user_id = $2`,
      [orderId, session.user.id]
    );

    if (orderResult.rowCount === 0) {
      return NextResponse.json(
        { error: "Order not found" },
        { status: 404 }
      );
    }

    const itemsResult = await pool.query(
      `SELECT
         id,
         product_id,
         product_name,
         sku,
         unit_price,
         quantity,
         line_total,
         created_at
       FROM public.order_items
       WHERE order_id = $1
         AND user_id = $2
       ORDER BY id ASC`,
      [orderId, session.user.id]
    );

    const paymentsResult = await pool.query(
      `SELECT
         id,
         amount,
         payment_method,
         payment_date,
         reference_number,
         notes,
         created_at
       FROM public.payments
       WHERE order_id = $1
         AND user_id = $2
       ORDER BY payment_date DESC, id DESC`,
      [orderId, session.user.id]
    );

    const order = orderResult.rows[0];

    const totalCents = Math.round(
      Number(order.total) * 100
    );

    const paidCents = paymentsResult.rows.reduce(
      (sum, payment) =>
        sum + Math.round(Number(payment.amount) * 100),
      0
    );

    const outstandingCents = Math.max(
      totalCents - paidCents,
      0
    );

    let paymentStatus = "Unpaid";

    if (paidCents > 0 && paidCents < totalCents) {
      paymentStatus = "Partially Paid";
    } else if (paidCents >= totalCents) {
      paymentStatus = "Paid";
    }

    return NextResponse.json({
      order: {
        ...order,
        items: itemsResult.rows,
        payments: paymentsResult.rows,
        payment_summary: {
          total_paid: (paidCents / 100).toFixed(2),
          outstanding_amount: (
            outstandingCents / 100
          ).toFixed(2),
          payment_status: paymentStatus,
        },
      },
    });
  } catch (error) {
    console.error("GET individual order error:", error);

    return NextResponse.json(
      { error: "Failed to fetch order" },
      { status: 500 }
    );
  }
}

// DELETE: Delete an order without payment records
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getAuthenticatedSession();

  if (!session) {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401 }
    );
  }

  const { id } = await params;
  const orderId = Number(id);

  if (!Number.isSafeInteger(orderId) || orderId <= 0) {
    return NextResponse.json(
      { error: "Invalid order ID" },
      { status: 400 }
    );
  }

  const client = await pool.connect();
  let transactionStarted = false;

  try {
    await client.query("BEGIN");
    transactionStarted = true;

    // Lock the order and verify ownership
    const orderResult = await client.query(
      `SELECT *
       FROM public.orders
       WHERE id = $1
         AND user_id = $2
       FOR UPDATE`,
      [orderId, session.user.id]
    );

    if (orderResult.rowCount === 0) {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return NextResponse.json(
        { error: "Order not found" },
        { status: 404 }
      );
    }

    const order = orderResult.rows[0];

    // Fetch order items before deletion
    const itemsResult = await client.query(
      `SELECT
         product_id,
         product_name,
         sku,
         unit_price,
         quantity,
         line_total
       FROM public.order_items
       WHERE order_id = $1
         AND user_id = $2
       ORDER BY id ASC`,
      [orderId, session.user.id]
    );

    // Do not delete orders with payment history
    const paymentsResult = await client.query(
      `SELECT id
       FROM public.payments
       WHERE order_id = $1
         AND user_id = $2
       LIMIT 1`,
      [orderId, session.user.id]
    );

    if (paymentsResult.rowCount && paymentsResult.rowCount > 0) {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return NextResponse.json(
        {
          error:
            "This order cannot be deleted because it has payment records. Cancel or manage the order instead.",
        },
        { status: 409 }
      );
    }

    // Record deletion before removing the order
    await logAuditEvent(
      {
        userId: session.user.id,
        action: "order.deleted",
        entityType: "order",
        entityId: Number(order.id),
        description: `Deleted order ${order.order_number}`,
        oldValues: {
          orderNumber: order.order_number,
          customerId: order.customer_id,
          orderDate: order.order_date,
          status: order.status,
          subtotal: order.subtotal,
          discount: order.discount,
          tax: order.tax,
          total: order.total,
          notes: order.notes,
          items: itemsResult.rows,
        },
      },
      client
    );

    // Delete order items first
    await client.query(
      `DELETE FROM public.order_items
       WHERE order_id = $1
         AND user_id = $2`,
      [orderId, session.user.id]
    );

    // Delete the order itself
    const deletedOrder = await client.query(
      `DELETE FROM public.orders
       WHERE id = $1
         AND user_id = $2
       RETURNING id, order_number`,
      [orderId, session.user.id]
    );

    if (deletedOrder.rowCount === 0) {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return NextResponse.json(
        { error: "Order could not be deleted" },
        { status: 404 }
      );
    }

    await client.query("COMMIT");
    transactionStarted = false;

    return NextResponse.json({
      message: "Order deleted successfully",
      order: deletedOrder.rows[0],
    });
  } catch (error) {
    if (transactionStarted) {
      await client.query("ROLLBACK");
    }

    console.error("DELETE individual order error:", error);

    return NextResponse.json(
      { error: "Failed to delete order" },
      { status: 500 }
    );
  } finally {
    client.release();
  }
}
