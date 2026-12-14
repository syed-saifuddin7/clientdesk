
import { NextResponse } from "next/server";
import { pool } from "@/lib/database";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { logAuditEvent } from "@/lib/audit-log";
import type { PoolClient } from "pg";

async function getAuthenticatedSession() {
  return auth.api.getSession({
    headers: await headers(),
  });
}

type CustomerInput = {
  name?: unknown;
  email?: unknown;
  company?: unknown;
  phone?: unknown;
  status?: unknown;
};

function isValidCustomer(data: CustomerInput) {
  return (
    typeof data.name === "string" &&
    data.name.trim() !== "" &&
    typeof data.email === "string" &&
    data.email.trim() !== "" &&
    typeof data.company === "string" &&
    data.company.trim() !== "" &&
    typeof data.phone === "string" &&
    data.phone.trim() !== "" &&
    (data.status === "Active" || data.status === "Inactive")
  );
}

// GET: Fetch only the logged-in user's customers
// READ operations are intentionally not logged.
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
      `SELECT id, name, email, company, phone, status, created_at
       FROM public.customers
       WHERE user_id = $1
       ORDER BY id DESC`,
      [session.user.id]
    );

    return NextResponse.json(result.rows);
  } catch (error) {
    console.error("GET customers error:", error);

    return NextResponse.json(
      { error: "Failed to fetch customers" },
      { status: 500 }
    );
  }
}

// POST: Create a customer
export async function POST(request: Request) {
  let client: PoolClient | undefined;

  try {
    const session = await getAuthenticatedSession();

    if (!session) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const body = await request.json();

    if (!isValidCustomer(body)) {
      return NextResponse.json(
        { error: "Please provide valid customer details" },
        { status: 400 }
      );
    }

    const values = {
      name: body.name.trim(),
      email: body.email.trim(),
      company: body.company.trim(),
      phone: body.phone.trim(),
      status: body.status,
    };

    client = await pool.connect();

    await client.query("BEGIN");

    const result = await client.query(
      `INSERT INTO public.customers
       (name, email, company, phone, status, user_id)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, name, email, company, phone, status,
                 created_at, updated_at`,
      [
        values.name,
        values.email,
        values.company,
        values.phone,
        values.status,
        session.user.id,
      ]
    );

    const customer = result.rows[0];

    await logAuditEvent(
      {
        userId: session.user.id,
        action: "customer.created",
        entityType: "customer",
        entityId: Number(customer.id),
        description: `Created customer "${customer.name}"`,
        newValues: {
          name: customer.name,
          email: customer.email,
          company: customer.company,
          phone: customer.phone,
          status: customer.status,
        },
      },
      client
    );

    await client.query("COMMIT");

    return NextResponse.json(customer, {
      status: 201,
    });
  } catch (error) {
    if (client) {
      try {
        await client.query("ROLLBACK");
      } catch (rollbackError) {
        console.error("POST customer rollback error:", rollbackError);
      }
    }

    console.error("POST customers error:", error);

    return NextResponse.json(
      { error: "Failed to add customer" },
      { status: 500 }
    );
  } finally {
    client?.release();
  }
}

// PUT: Update a customer
export async function PUT(request: Request) {
  let client: PoolClient | undefined;

  try {
    const session = await getAuthenticatedSession();

    if (!session) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const body = await request.json();

    if (
      (typeof body.id !== "string" &&
        typeof body.id !== "number") ||
      !/^\d+$/.test(String(body.id)) ||
      Number(body.id) <= 0 ||
      !isValidCustomer(body)
    ) {
      return NextResponse.json(
        { error: "Please provide a valid customer ID and details" },
        { status: 400 }
      );
    }

    const customerId = Number(body.id);

    const values = {
      name: body.name.trim(),
      email: body.email.trim(),
      company: body.company.trim(),
      phone: body.phone.trim(),
      status: body.status,
    };

    client = await pool.connect();

    await client.query("BEGIN");

    const currentResult = await client.query(
      `SELECT id, name, email, company, phone, status
       FROM public.customers
       WHERE id = $1
         AND user_id = $2
       FOR UPDATE`,
      [customerId, session.user.id]
    );

    if (currentResult.rowCount === 0) {
      await client.query("ROLLBACK");

      return NextResponse.json(
        { error: "Customer not found" },
        { status: 404 }
      );
    }

    const currentCustomer = currentResult.rows[0];

    const result = await client.query(
      `UPDATE public.customers
       SET name = $1,
           email = $2,
           company = $3,
           phone = $4,
           status = $5,
           updated_at = NOW()
       WHERE id = $6
         AND user_id = $7
       RETURNING id, name, email, company, phone, status,
                 created_at, updated_at`,
      [
        values.name,
        values.email,
        values.company,
        values.phone,
        values.status,
        customerId,
        session.user.id,
      ]
    );

    const updatedCustomer = result.rows[0];

    await logAuditEvent(
      {
        userId: session.user.id,
        action: "customer.updated",
        entityType: "customer",
        entityId: customerId,
        description: `Updated customer "${updatedCustomer.name}"`,
        oldValues: {
          name: currentCustomer.name,
          email: currentCustomer.email,
          company: currentCustomer.company,
          phone: currentCustomer.phone,
          status: currentCustomer.status,
        },
        newValues: {
          name: updatedCustomer.name,
          email: updatedCustomer.email,
          company: updatedCustomer.company,
          phone: updatedCustomer.phone,
          status: updatedCustomer.status,
        },
      },
      client
    );

    await client.query("COMMIT");

    return NextResponse.json(updatedCustomer);
  } catch (error) {
    if (client) {
      try {
        await client.query("ROLLBACK");
      } catch (rollbackError) {
        console.error("PUT customer rollback error:", rollbackError);
      }
    }

    console.error("PUT customers error:", error);

    return NextResponse.json(
      { error: "Failed to update customer" },
      { status: 500 }
    );
  } finally {
    client?.release();
  }
}

// DELETE: Delete a customer
export async function DELETE(request: Request) {
  let client: PoolClient | undefined;

  try {
    const session = await getAuthenticatedSession();

    if (!session) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const body = await request.json();

    if (
      (typeof body.id !== "string" &&
        typeof body.id !== "number") ||
      !/^\d+$/.test(String(body.id)) ||
      Number(body.id) <= 0
    ) {
      return NextResponse.json(
        { error: "A valid customer ID is required" },
        { status: 400 }
      );
    }

    const customerId = Number(body.id);

    client = await pool.connect();

    await client.query("BEGIN");

    const customerResult = await client.query(
      `SELECT id, name, email, company, phone, status
       FROM public.customers
       WHERE id = $1
         AND user_id = $2
       FOR UPDATE`,
      [customerId, session.user.id]
    );

    if (customerResult.rowCount === 0) {
      await client.query("ROLLBACK");

      return NextResponse.json(
        { error: "Customer not found" },
        { status: 404 }
      );
    }

    const customer = customerResult.rows[0];

    const result = await client.query(
      `DELETE FROM public.customers
       WHERE id = $1
         AND user_id = $2
       RETURNING id`,
      [customerId, session.user.id]
    );

    if (result.rowCount === 0) {
      await client.query("ROLLBACK");

      return NextResponse.json(
        { error: "Customer not found" },
        { status: 404 }
      );
    }

    await logAuditEvent(
      {
        userId: session.user.id,
        action: "customer.deleted",
        entityType: "customer",
        entityId: customerId,
        description: `Deleted customer "${customer.name}"`,
        oldValues: {
          name: customer.name,
          email: customer.email,
          company: customer.company,
          phone: customer.phone,
          status: customer.status,
        },
      },
      client
    );

    await client.query("COMMIT");

    return NextResponse.json({
      message: "Customer deleted successfully",
      id: result.rows[0].id,
    });
  } catch (error) {
    if (client) {
      try {
        await client.query("ROLLBACK");
      } catch (rollbackError) {
        console.error("DELETE customer rollback error:", rollbackError);
      }
    }

    console.error("DELETE customers error:", error);

    return NextResponse.json(
      { error: "Failed to delete customer" },
      { status: 500 }
    );
  } finally {
    client?.release();
  }
}
