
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

// POST: Record a manual payment against an order
export async function POST(request: Request) {
  const client = await pool.connect();

  try {
    const session = await getAuthenticatedSession();

    if (!session) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const body = await request.json();

    const orderId = Number(body.order_id);
    const amount = Number(body.amount);

    const allowedMethods = [
      "Cash",
      "UPI",
      "Card",
      "Bank Transfer",
      "Other",
    ];

    if (
      !Number.isSafeInteger(orderId) ||
      orderId <= 0
    ) {
      return NextResponse.json(
        { error: "Invalid order ID" },
        { status: 400 }
      );
    }

    if (
      !Number.isFinite(amount) ||
      amount <= 0 ||
      !Number.isSafeInteger(Math.round(amount * 100)) ||
      Math.abs(amount * 100 - Math.round(amount * 100)) > 0.000001
    ) {
      return NextResponse.json(
        { error: "Enter a valid payment amount with up to 2 decimal places" },
        { status: 400 }
      );
    }

    if (!allowedMethods.includes(body.payment_method)) {
      return NextResponse.json(
        { error: "Invalid payment method" },
        { status: 400 }
      );
    }

    const referenceNumber =
      body.reference_number === undefined ||
      body.reference_number === null
        ? null
        : body.reference_number;

    const notes =
      body.notes === undefined || body.notes === null
        ? null
        : body.notes;

    if (
      (referenceNumber !== null &&
        (typeof referenceNumber !== "string" ||
          referenceNumber.length > 255)) ||
      (notes !== null && typeof notes !== "string")
    ) {
      return NextResponse.json(
        { error: "Invalid payment reference or notes" },
        { status: 400 }
      );
    }

    const paymentDate = body.payment_date ?? null;

    if (
      paymentDate !== null &&
      (
        typeof paymentDate !== "string" ||
        Number.isNaN(Date.parse(paymentDate))
      )
    ) {
      return NextResponse.json(
        { error: "Invalid payment date" },
        { status: 400 }
      );
    }

    const amountCents = Math.round(amount * 100);

    await client.query("BEGIN");

    // Lock the order to prevent simultaneous payment updates.
    const orderResult = await client.query(
      `SELECT id, order_number, total, status
       FROM public.orders
       WHERE id = $1
         AND user_id = $2
       FOR UPDATE`,
      [orderId, session.user.id]
    );

    if (orderResult.rowCount === 0) {
      await client.query("ROLLBACK");

      return NextResponse.json(
        { error: "Order not found" },
        { status: 404 }
      );
    }

    const order = orderResult.rows[0];

    if (order.status === "Cancelled") {
      await client.query("ROLLBACK");

      return NextResponse.json(
        { error: "Payments cannot be recorded against cancelled orders" },
        { status: 409 }
      );
    }

    // Calculate the current outstanding balance.
    const paymentSummary = await client.query(
      `SELECT COALESCE(SUM(amount), 0) AS paid_amount
       FROM public.payments
       WHERE order_id = $1
         AND user_id = $2`,
      [orderId, session.user.id]
    );

    const totalCents = Math.round(
      Number(order.total) * 100
    );

    const paidCents = Math.round(
      Number(paymentSummary.rows[0].paid_amount) * 100
    );

    const outstandingCents = Math.max(
      totalCents - paidCents,
      0
    );

    if (amountCents > outstandingCents) {
      await client.query("ROLLBACK");

      return NextResponse.json(
        {
          error: "Payment exceeds the outstanding balance",
          outstanding_amount: (
            outstandingCents / 100
          ).toFixed(2),
        },
        { status: 409 }
      );
    }

    // Insert payment record.
    const paymentResult = await client.query(
      `INSERT INTO public.payments (
         order_id,
         user_id,
         amount,
         payment_method,
         payment_date,
         reference_number,
         notes
       )
       VALUES (
         $1, $2, $3, $4,
         COALESCE($5::timestamptz, NOW()),
         $6, $7
       )
       RETURNING *`,
      [
        orderId,
        session.user.id,
        (amountCents / 100).toFixed(2),
        body.payment_method,
        paymentDate,
        referenceNumber,
        notes,
      ]
    );

    const payment = paymentResult.rows[0];

    const newPaidCents = paidCents + amountCents;
    const newOutstandingCents =
      totalCents - newPaidCents;

    const paymentStatus =
      newOutstandingCents === 0
        ? "Paid"
        : "Partially Paid";

    // Record payment activity in the same transaction.
    await logAuditEvent(
      {
        userId: session.user.id,
        action: "payment.recorded",
        entityType: "payment",
        entityId: Number(payment.id),
        description: `Recorded a ${body.payment_method} payment of ${(amountCents / 100).toFixed(2)} for order ${order.order_number}.`,
        newValues: {
          paymentId: Number(payment.id),
          orderId: Number(order.id),
          orderNumber: order.order_number,
          amount: (amountCents / 100).toFixed(2),
          paymentMethod: body.payment_method,
          paymentDate: payment.payment_date,
          previousPaidAmount: (paidCents / 100).toFixed(2),
          newPaidAmount: (newPaidCents / 100).toFixed(2),
          outstandingAmount: (
            newOutstandingCents / 100
          ).toFixed(2),
          paymentStatus,
        },
      },
      client
    );

    await client.query("COMMIT");

    return NextResponse.json(
      {
        message: "Payment recorded successfully",
        payment,
        payment_summary: {
          order_number: order.order_number,
          order_total: (totalCents / 100).toFixed(2),
          total_paid: (newPaidCents / 100).toFixed(2),
          outstanding_amount: (
            newOutstandingCents / 100
          ).toFixed(2),
          payment_status: paymentStatus,
        },
      },
      { status: 201 }
    );

  } catch (error) {
    await client.query("ROLLBACK");

    console.error("POST payments error:", error);

    return NextResponse.json(
      { error: "Failed to record payment" },
      { status: 500 }
    );
  } finally {
    client.release();
  }
}

export async function GET() {
  try {
    const session = await getAuthenticatedSession();

    if (!session) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const result = await pool.query(
      `SELECT
         p.id,
         p.order_id,
         o.order_number,
         o.customer_id,
         c.name AS customer_name,
         p.amount,
         p.payment_method,
         p.payment_date,
         p.reference_number,
         p.notes,
         p.created_at
       FROM public.payments p
       INNER JOIN public.orders o
         ON o.id = p.order_id
         AND o.user_id = p.user_id
       INNER JOIN public.customers c
         ON c.id = o.customer_id
         AND c.user_id = o.user_id
       WHERE p.user_id = $1
       ORDER BY p.payment_date DESC, p.id DESC`,
      [session.user.id]
    );

    const totalResult = await pool.query(
      `SELECT COALESCE(SUM(amount), 0) AS total_received
       FROM public.payments
       WHERE user_id = $1`,
      [session.user.id]
    );

    return NextResponse.json({
      payments: result.rows,
      total: result.rowCount,
      total_received: totalResult.rows[0].total_received,
    });

  } catch (error) {
    console.error("GET payments error:", error);

    return NextResponse.json(
      { error: "Failed to fetch payments" },
      { status: 500 }
    );
  }
}
