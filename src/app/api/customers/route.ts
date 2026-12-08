
import { NextResponse } from "next/server";
import { pool } from "@/lib/database";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";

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
export async function GET() {
  try {
    const session = await getAuthenticatedSession();

    if (!session) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const userId = session.user.id;

    const result = await pool.query(
        `SELECT id, name, email, company, phone, status, created_at
        FROM public.customers
        WHERE user_id = $1
        ORDER BY id DESC`,
      [userId]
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

// POST: Add a customer owned by the logged-in user
export async function POST(request: Request) {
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

    const userId = session.user.id;

    const result = await pool.query(
      `INSERT INTO public.customers
       (name, email, company, phone, status, user_id)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, name, email, company, phone, status, created_at, updated_at`,
      [
        body.name.trim(),
        body.email.trim(),
        body.company.trim(),
        body.phone.trim(),
        body.status,
        userId,
      ]
    );

    return NextResponse.json(result.rows[0], { status: 201 });
  } catch (error) {
    console.error("POST customers error:", error);

    return NextResponse.json(
      { error: "Failed to add customer" },
      { status: 500 }
    );
  }
}

// PUT: Update only the logged-in user's customer
export async function PUT(request: Request) {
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
      (typeof body.id !== "string" && typeof body.id !== "number") ||
      !isValidCustomer(body)
    ) {
      return NextResponse.json(
        { error: "Please provide a valid customer ID and details" },
        { status: 400 }
      );
    }

    const userId = session.user.id;

    const result = await pool.query(
      `UPDATE public.customers
       SET name = $1,
           email = $2,
           company = $3,
           phone = $4,
           status = $5,
           updated_at = NOW()
       WHERE id = $6 AND user_id = $7
       RETURNING id, name, email, company, phone, status, created_at, updated_at`,
      [
        body.name.trim(),
        body.email.trim(),
        body.company.trim(),
        body.phone.trim(),
        body.status,
        body.id,
        userId,
      ]
    );

    if (result.rowCount === 0) {
      return NextResponse.json(
        { error: "Customer not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(result.rows[0]);
  } catch (error) {
    console.error("PUT customers error:", error);

    return NextResponse.json(
      { error: "Failed to update customer" },
      { status: 500 }
    );
  }
}

// DELETE: Delete only the logged-in user's customer
export async function DELETE(request: Request) {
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
      typeof body.id !== "string" &&
      typeof body.id !== "number"
    ) {
      return NextResponse.json(
        { error: "A valid customer ID is required" },
        { status: 400 }
      );
    }

    const userId = session.user.id;

    const result = await pool.query(
      `DELETE FROM public.customers
       WHERE id = $1 AND user_id = $2
       RETURNING id`,
      [body.id, userId]
    );

    if (result.rowCount === 0) {
      return NextResponse.json(
        { error: "Customer not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      message: "Customer deleted successfully",
      id: result.rows[0].id,
    });
  } catch (error) {
    console.error("DELETE customers error:", error);

    return NextResponse.json(
      { error: "Failed to delete customer" },
      { status: 500 }
    );
  }
}
