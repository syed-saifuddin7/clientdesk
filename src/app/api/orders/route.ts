
import { NextResponse } from "next/server";
import { pool } from "@/lib/database";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { randomUUID } from "crypto";
import { logAuditEvent } from "@/lib/audit-log";

async function getAuthenticatedSession() {
  return auth.api.getSession({
    headers: await headers(),
  });
}

// GET: Fetch all orders belonging to the authenticated user
export async function GET(request: Request) {
  try {
    const session = await getAuthenticatedSession();

    if (!session) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const customerId = searchParams.get("customer_id");
    const productId = searchParams.get("product_id");

    for (const [label, value] of [
      ["Customer", customerId],
      ["Product", productId],
    ] as const) {
      if (
        value !== null &&
        (!/^\d+$/.test(value) ||
          !Number.isSafeInteger(Number(value)) ||
          Number(value) <= 0)
      ) {
        return NextResponse.json(
          { error: `Invalid ${label.toLowerCase()} ID` },
          { status: 400 }
        );
      }
    }

    const result = await pool.query(
      `SELECT
         o.id,
         o.order_number,
         o.customer_id,
         c.name AS customer_name,
         c.email AS customer_email,
         c.company AS customer_company,
         o.order_date,
         o.status,
         o.subtotal,
         o.discount,
         o.tax,
         o.total,
         o.notes,
         COALESCE(items.item_count, 0)::int AS item_count,
         COALESCE(payments.paid_amount, 0) AS paid_amount,
         GREATEST(
           o.total - COALESCE(payments.paid_amount, 0),
           0
         ) AS outstanding_amount,
         CASE
           WHEN COALESCE(payments.paid_amount, 0) = 0 THEN 'Unpaid'
           WHEN COALESCE(payments.paid_amount, 0) < o.total THEN 'Partially Paid'
           ELSE 'Paid'
         END AS payment_status,
         o.created_at,
         o.updated_at

       FROM public.orders o

       INNER JOIN public.customers c
         ON c.id = o.customer_id
        AND c.user_id = o.user_id

       LEFT JOIN (
         SELECT order_id, user_id, COUNT(*) AS item_count
         FROM public.order_items
         GROUP BY order_id, user_id
       ) items
         ON items.order_id = o.id
        AND items.user_id = o.user_id

       LEFT JOIN (
         SELECT order_id, user_id, SUM(amount) AS paid_amount
         FROM public.payments
         GROUP BY order_id, user_id
       ) payments
         ON payments.order_id = o.id
        AND payments.user_id = o.user_id

       WHERE o.user_id = $1
         AND ($2::bigint IS NULL OR o.customer_id = $2)
         AND (
           $3::bigint IS NULL
           OR EXISTS (
             SELECT 1
             FROM public.order_items oi
             WHERE oi.order_id = o.id
               AND oi.user_id = o.user_id
               AND oi.product_id = $3
           )
         )

       ORDER BY o.created_at DESC`,
      [session.user.id, customerId, productId]
    );

    let productSummary = null;

    if (productId !== null) {
      const salesResult = await pool.query(
        `SELECT
           COALESCE(SUM(oi.quantity), 0)::int AS total_units_sold,
           COALESCE(SUM(oi.line_total), 0) AS total_revenue
         FROM public.order_items oi
         INNER JOIN public.orders o
           ON o.id = oi.order_id
          AND o.user_id = oi.user_id
         WHERE oi.product_id = $1
           AND oi.user_id = $2
           AND o.status <> 'Cancelled'`,
        [productId, session.user.id]
      );

      productSummary = {
        totalUnitsSold: Number(salesResult.rows[0].total_units_sold),
        totalRevenue: Number(salesResult.rows[0].total_revenue),
      };
    }

    return NextResponse.json({
      orders: result.rows,
      totalOrders: result.rows.length,
      productSummary,
    });

  } catch (error) {
    console.error("GET orders error:", error);

    return NextResponse.json(
      { error: "Failed to fetch orders" },
      { status: 500 }
    );
  }
}

// POST: Create a new order with multiple products
export async function POST(request: Request) {
  let client;

  try {
    const session = await getAuthenticatedSession();

    if (!session) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const body = await request.json();
    const customerId = body.customer_id;

    // Validate customer ID
    if (
      (typeof customerId !== "string" &&
        typeof customerId !== "number") ||
      !/^\d+$/.test(String(customerId)) ||
      !Number.isSafeInteger(Number(customerId)) ||
      Number(customerId) <= 0
    ) {
      return NextResponse.json(
        { error: "A valid customer is required" },
        { status: 400 }
      );
    }

    // Validate order items
    if (!Array.isArray(body.items) || body.items.length === 0) {
      return NextResponse.json(
        { error: "An order must contain at least one product" },
        { status: 400 }
      );
    }

    const items: { productId: string; quantity: number }[] = [];
    const productIds = new Set<string>();

    for (const item of body.items) {
      const productId = item?.product_id;
      const quantity = Number(item?.quantity);

      if (
        (typeof productId !== "string" &&
          typeof productId !== "number") ||
        !/^\d+$/.test(String(productId)) ||
        !Number.isSafeInteger(Number(productId)) ||
        Number(productId) <= 0
      ) {
        return NextResponse.json(
          { error: "An order contains an invalid product ID" },
          { status: 400 }
        );
      }

      if (!Number.isSafeInteger(quantity) || quantity <= 0) {
        return NextResponse.json(
          { error: "Product quantities must be positive whole numbers" },
          { status: 400 }
        );
      }

      const normalizedId = String(productId);

      if (productIds.has(normalizedId)) {
        return NextResponse.json(
          { error: "The same product cannot appear more than once in an order" },
          { status: 400 }
        );
      }

      productIds.add(normalizedId);

      items.push({
        productId: normalizedId,
        quantity,
      });
    }

    // Validate discount and tax
    const discount = Number(body.discount ?? 0);
    const tax = Number(body.tax ?? 0);

    if (
      body.discount === null ||
      body.discount === "" ||
      !Number.isFinite(discount) ||
      discount < 0
    ) {
      return NextResponse.json(
        { error: "Enter a valid non-negative discount" },
        { status: 400 }
      );
    }

    if (
      body.tax === null ||
      body.tax === "" ||
      !Number.isFinite(tax) ||
      tax < 0
    ) {
      return NextResponse.json(
        { error: "Enter a valid non-negative tax amount" },
        { status: 400 }
      );
    }

    if (
      body.notes !== undefined &&
      body.notes !== null &&
      typeof body.notes !== "string"
    ) {
      return NextResponse.json(
        { error: "Order notes must be valid text" },
        { status: 400 }
      );
    }

    const notes =
      typeof body.notes === "string"
        ? body.notes.trim() || null
        : null;

    // Start database transaction
    client = await pool.connect();

    await client.query("BEGIN");

    // Verify customer belongs to authenticated user
    const customerResult = await client.query(
      `SELECT id
       FROM public.customers
       WHERE id = $1
         AND user_id = $2`,
      [customerId, session.user.id]
    );

    if (customerResult.rowCount === 0) {
      await client.query("ROLLBACK");

      return NextResponse.json(
        { error: "Customer not found" },
        { status: 404 }
      );
    }

    // Fetch actual product information from database
    const productsResult = await client.query(
      `SELECT
         id,
         name,
         sku,
         price
       FROM public.products
       WHERE id = ANY($1::bigint[])
         AND user_id = $2`,
      [[...productIds], session.user.id]
    );

    if (productsResult.rows.length !== productIds.size) {
      await client.query("ROLLBACK");

      return NextResponse.json(
        { error: "One or more products were not found" },
        { status: 400 }
      );
    }

    const productMap = new Map(
      productsResult.rows.map((product) => [
        String(product.id),
        product,
      ])
    );

    // Calculate subtotal using integer cents
    let subtotalCents = 0;

    const orderItems = items.map((item) => {
      const product = productMap.get(item.productId)!;

      const unitPriceCents = Math.round(
        Number(product.price) * 100
      );

      const lineTotalCents =
        unitPriceCents * item.quantity;

      if (!Number.isSafeInteger(lineTotalCents)) {
        throw new Error("Order amount exceeds supported limits");
      }

      subtotalCents += lineTotalCents;

      return {
        productId: item.productId,
        productName: product.name,
        sku: product.sku,
        unitPrice: (unitPriceCents / 100).toFixed(2),
        quantity: item.quantity,
        lineTotal: (lineTotalCents / 100).toFixed(2),
      };
    });

    if (!Number.isSafeInteger(subtotalCents)) {
      throw new Error("Order subtotal exceeds supported limits");
    }

    const discountCents = Math.round(discount * 100);
    const taxCents = Math.round(tax * 100);

    if (
      !Number.isSafeInteger(discountCents) ||
      !Number.isSafeInteger(taxCents) ||
      discountCents > subtotalCents
    ) {
      await client.query("ROLLBACK");

      return NextResponse.json(
        { error: "Invalid discount or tax amount" },
        { status: 400 }
      );
    }

    const totalCents =
      subtotalCents - discountCents + taxCents;

    if (!Number.isSafeInteger(totalCents)) {
      throw new Error("Order total exceeds supported limits");
    }

    // Create order with a temporary unique order number
    const orderResult = await client.query(
      `INSERT INTO public.orders (
         order_number,
         customer_id,
         user_id,
         subtotal,
         discount,
         tax,
         total,
         notes
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING id`,
      [
        `TEMP-${randomUUID()}`,
        customerId,
        session.user.id,
        (subtotalCents / 100).toFixed(2),
        (discountCents / 100).toFixed(2),
        (taxCents / 100).toFixed(2),
        (totalCents / 100).toFixed(2),
        notes,
      ]
    );

    const orderId = orderResult.rows[0].id;

    // Generate permanent human-readable order number
    const orderNumber =
      `CD-${String(orderId).padStart(6, "0")}`;

    await client.query(
      `UPDATE public.orders
       SET order_number = $1,
           updated_at = NOW()
       WHERE id = $2
         AND user_id = $3`,
      [orderNumber, orderId, session.user.id]
    );

    // Insert all order items
    for (const item of orderItems) {
      await client.query(
        `INSERT INTO public.order_items (
           order_id,
           product_id,
           user_id,
           product_name,
           sku,
           unit_price,
           quantity,
           line_total
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [
          orderId,
          item.productId,
          session.user.id,
          item.productName,
          item.sku,
          item.unitPrice,
          item.quantity,
          item.lineTotal,
        ]
      );
    }

    // Fetch created order
    const createdOrder = await client.query(
      `SELECT
         o.*,
         c.name AS customer_name,
         c.email AS customer_email,
         c.company AS customer_company
       FROM public.orders o
       INNER JOIN public.customers c
         ON c.id = o.customer_id
        AND c.user_id = o.user_id
       WHERE o.id = $1
         AND o.user_id = $2`,
      [orderId, session.user.id]
    );

    // Fetch its items
    const createdItems = await client.query(
      `SELECT
         id,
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

    // Record order creation in audit log
    await logAuditEvent(
      {
        userId: session.user.id,
        action: "order.created",
        entityType: "order",
        entityId: Number(orderId),
        description: `Created order ${orderNumber}`,
        newValues: {
          orderNumber,
          customerId: Number(customerId),
          items: orderItems,
          subtotal: (subtotalCents / 100).toFixed(2),
          discount: (discountCents / 100).toFixed(2),
          tax: (taxCents / 100).toFixed(2),
          total: (totalCents / 100).toFixed(2),
          status: createdOrder.rows[0].status,
          notes,
        },
      },
      client
    );

    // Commit transaction
    await client.query("COMMIT");

    return NextResponse.json(
      {
        message: "Order created successfully",
        order: {
          ...createdOrder.rows[0],
          items: createdItems.rows,
          payment_status: "Unpaid",
          paid_amount: 0,
          outstanding_amount: createdOrder.rows[0].total,
        },
      },
      { status: 201 }
    );

  } catch (error) {
    if (client) {
      await client.query("ROLLBACK").catch(() => {});
    }

    console.error("POST orders error:", error);

    return NextResponse.json(
      { error: "Failed to create order" },
      { status: 500 }
    );

  } finally {
    client?.release();
  }
}

// PUT: Update an existing order
export async function PUT(request: Request) {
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

    const orderId = Number(body.id);

    if (
      !Number.isSafeInteger(orderId) ||
      orderId <= 0
    ) {
      return NextResponse.json(
        { error: "Invalid order ID" },
        { status: 400 }
      );
    }

    const allowedStatuses = [
      "Draft",
      "Pending",
      "Confirmed",
      "Processing",
      "Shipped",
      "Delivered",
      "Cancelled",
    ];

    if (
      body.status !== undefined &&
      !allowedStatuses.includes(body.status)
    ) {
      return NextResponse.json(
        { error: "Invalid order status" },
        { status: 400 }
      );
    }

    await client.query("BEGIN");

    // Lock the order while updating it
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

      return NextResponse.json(
        { error: "Order not found" },
        { status: 404 }
      );
    }

    const order = orderResult.rows[0];

    // Capture existing order items before any changes
    const oldItemsResult = await client.query(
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

    const oldItems = oldItemsResult.rows;

    // Check whether this order already has payments
    const paymentResult = await client.query(
      `SELECT COALESCE(SUM(amount), 0) AS paid_amount
       FROM public.payments
       WHERE order_id = $1
         AND user_id = $2`,
      [orderId, session.user.id]
    );

    const hasPayments =
      Number(paymentResult.rows[0].paid_amount) > 0;

    // Cancellation safety checks
    if (body.status === "Cancelled") {
      if (order.status === "Cancelled") {
        await client.query("ROLLBACK");

        return NextResponse.json(
          { error: "This order is already cancelled" },
          { status: 409 }
        );
      }

      if (
        order.status === "Shipped" ||
        order.status === "Delivered"
      ) {
        await client.query("ROLLBACK");

        return NextResponse.json(
          {
            error:
              "Shipped or delivered orders cannot be cancelled",
          },
          { status: 409 }
        );
      }

      if (hasPayments) {
        await client.query("ROLLBACK");

        return NextResponse.json(
          {
            error:
              "Orders with recorded payments cannot be cancelled until refund management is available",
          },
          { status: 409 }
        );
      }
    }

    // Prevent reopening a cancelled order
    if (
      order.status === "Cancelled" &&
      body.status !== undefined &&
      body.status !== "Cancelled"
    ) {
      await client.query("ROLLBACK");

      return NextResponse.json(
        { error: "Cancelled orders cannot be reopened" },
        { status: 409 }
      );
    }

    // Protect financial records once payments exist
    const financialFieldsProvided =
      Object.prototype.hasOwnProperty.call(body, "customer_id") ||
      Object.prototype.hasOwnProperty.call(body, "items") ||
      Object.prototype.hasOwnProperty.call(body, "discount") ||
      Object.prototype.hasOwnProperty.call(body, "tax");

    if (hasPayments && financialFieldsProvided) {
      await client.query("ROLLBACK");

      return NextResponse.json(
        {
          error:
            "This order has recorded payments. Customer and financial details cannot be changed.",
        },
        { status: 409 }
      );
    }

    // Validate customer if supplied
    let customerId = order.customer_id;

    if (body.customer_id !== undefined) {
      customerId = Number(body.customer_id);

      if (
        !Number.isSafeInteger(customerId) ||
        customerId <= 0
      ) {
        await client.query("ROLLBACK");

        return NextResponse.json(
          { error: "Invalid customer ID" },
          { status: 400 }
        );
      }

      const customerResult = await client.query(
        `SELECT id
         FROM public.customers
         WHERE id = $1
           AND user_id = $2`,
        [customerId, session.user.id]
      );

      if (customerResult.rowCount === 0) {
        await client.query("ROLLBACK");

        return NextResponse.json(
          { error: "Customer not found" },
          { status: 404 }
        );
      }
    }

    // Determine the order items and subtotal
    let subtotalCents = Math.round(
      Number(order.subtotal) * 100
    );

    if (body.items !== undefined) {
      if (
        !Array.isArray(body.items) ||
        body.items.length === 0
      ) {
        await client.query("ROLLBACK");

        return NextResponse.json(
          { error: "At least one order item is required" },
          { status: 400 }
        );
      }

      const productIds = body.items.map(
        (item: { product_id: number }) =>
          Number(item.product_id)
      );

      const quantities = body.items.map(
        (item: { quantity: number }) =>
          Number(item.quantity)
      );

      if (
        productIds.some(
          (id: number) =>
            !Number.isSafeInteger(id) || id <= 0
        ) ||
        quantities.some(
          (quantity: number) =>
            !Number.isSafeInteger(quantity) || quantity <= 0
        )
      ) {
        await client.query("ROLLBACK");

        return NextResponse.json(
          { error: "Invalid product or quantity" },
          { status: 400 }
        );
      }

      if (new Set(productIds).size !== productIds.length) {
        await client.query("ROLLBACK");

        return NextResponse.json(
          { error: "Duplicate products are not allowed" },
          { status: 400 }
        );
      }

      // Fetch actual product information and prices
      const productsResult = await client.query(
        `SELECT id, name, sku, price
         FROM public.products
         WHERE id = ANY($1::bigint[])
           AND user_id = $2`,
        [productIds, session.user.id]
      );

      if (productsResult.rowCount !== productIds.length) {
        await client.query("ROLLBACK");

        return NextResponse.json(
          { error: "One or more products were not found" },
          { status: 404 }
        );
      }

      const productMap = new Map(
        productsResult.rows.map((product) => [
          String(product.id),
          product,
        ])
      );

      subtotalCents = 0;

      const newItems = body.items.map(
        (item: { product_id: number; quantity: number }) => {
          const product = productMap.get(
            String(item.product_id)
          );

          if (!product) {
            throw new Error("Product not found");
          }

          const unitPriceCents = Math.round(
            Number(product.price) * 100
          );

          const lineTotalCents =
            unitPriceCents * Number(item.quantity);

          subtotalCents += lineTotalCents;

          return {
            product_id: product.id,
            product_name: product.name,
            sku: product.sku,
            unit_price: (unitPriceCents / 100).toFixed(2),
            quantity: Number(item.quantity),
            line_total: (lineTotalCents / 100).toFixed(2),
          };
        }
      );

      // Replace existing items with updated snapshots
      await client.query(
        `DELETE FROM public.order_items
         WHERE order_id = $1
           AND user_id = $2`,
        [orderId, session.user.id]
      );

      for (const item of newItems) {
        await client.query(
          `INSERT INTO public.order_items (
             order_id,
             product_id,
             user_id,
             product_name,
             sku,
             unit_price,
             quantity,
             line_total
           )
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
          [
            orderId,
            item.product_id,
            session.user.id,
            item.product_name,
            item.sku,
            item.unit_price,
            item.quantity,
            item.line_total,
          ]
        );
      }
    }

    // Calculate updated totals using integer cents
    const discount = body.discount !== undefined
      ? Number(body.discount)
      : Number(order.discount);

    const tax = body.tax !== undefined
      ? Number(body.tax)
      : Number(order.tax);

    if (
      !Number.isFinite(discount) ||
      !Number.isFinite(tax) ||
      discount < 0 ||
      tax < 0
    ) {
      await client.query("ROLLBACK");

      return NextResponse.json(
        { error: "Invalid discount or tax" },
        { status: 400 }
      );
    }

    const discountCents = Math.round(discount * 100);
    const taxCents = Math.round(tax * 100);

    if (
      discountCents > subtotalCents ||
      !Number.isSafeInteger(subtotalCents + taxCents)
    ) {
      await client.query("ROLLBACK");

      return NextResponse.json(
        { error: "Invalid order totals" },
        { status: 400 }
      );
    }

    const totalCents =
      subtotalCents - discountCents + taxCents;

    // Preserve existing notes and status when not supplied
    const notes = body.notes !== undefined
      ? body.notes
      : order.notes;

    if (
      notes !== null &&
      notes !== undefined &&
      typeof notes !== "string"
    ) {
      await client.query("ROLLBACK");

      return NextResponse.json(
        { error: "Invalid order notes" },
        { status: 400 }
      );
    }

    const status = body.status !== undefined
      ? body.status
      : order.status;

    // Update order
    const updatedResult = await client.query(
      `UPDATE public.orders
       SET
         customer_id = $1,
         subtotal = $2,
         discount = $3,
         tax = $4,
         total = $5,
         notes = $6,
         status = $7,
         updated_at = NOW()
       WHERE id = $8
         AND user_id = $9
       RETURNING *`,
      [
        customerId,
        (subtotalCents / 100).toFixed(2),
        (discountCents / 100).toFixed(2),
        (taxCents / 100).toFixed(2),
        (totalCents / 100).toFixed(2),
        notes,
        status,
        orderId,
        session.user.id,
      ]
    );

    // Fetch updated items
    const itemsResult = await client.query(
      `SELECT *
       FROM public.order_items
       WHERE order_id = $1
         AND user_id = $2
       ORDER BY id ASC`,
      [orderId, session.user.id]
    );

    // Record order update in audit log
    const updatedOrder = updatedResult.rows[0];

    await logAuditEvent(
      {
        userId: session.user.id,
        action: "order.updated",
        entityType: "order",
        entityId: orderId,
        description: `Updated order ${order.order_number}`,
        oldValues: {
          customerId: order.customer_id,
          subtotal: order.subtotal,
          discount: order.discount,
          tax: order.tax,
          total: order.total,
          notes: order.notes,
          status: order.status,
          items: oldItems,
        },
        newValues: {
          customerId,
          subtotal: updatedOrder.subtotal,
          discount: updatedOrder.discount,
          tax: updatedOrder.tax,
          total: updatedOrder.total,
          notes,
          status,
          items: itemsResult.rows,
        },
      },
      client
    );

    // Record status changes separately
    if (order.status !== status) {
      await logAuditEvent(
        {
          userId: session.user.id,
          action:
            status === "Cancelled"
              ? "order.cancelled"
              : "order.status_changed",
          entityType: "order",
          entityId: orderId,
          description:
            status === "Cancelled"
              ? `Cancelled order ${order.order_number}`
              : `Changed order ${order.order_number} status from ${order.status} to ${status}`,
          oldValues: { status: order.status },
          newValues: { status },
        },
        client
      );
    }

    await client.query("COMMIT");

    return NextResponse.json({
      message: "Order updated successfully",
      order: {
        ...updatedResult.rows[0],
        items: itemsResult.rows,
      },
    });

  } catch (error) {
    await client.query("ROLLBACK");

    console.error("PUT orders error:", error);

    return NextResponse.json(
      { error: "Failed to update order" },
      { status: 500 }
    );
  } finally {
    client.release();
  }
}
