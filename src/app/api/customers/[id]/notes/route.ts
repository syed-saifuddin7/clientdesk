
import { NextResponse } from "next/server";
import { pool } from "@/lib/database";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";

async function getAuthenticatedSession() {
  return auth.api.getSession({
    headers: await headers(),
  });
}

// GET: Fetch notes belonging to this customer's owner
export async function GET(
  _request: Request,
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

    if (!/^\d+$/.test(id)) {
      return NextResponse.json(
        { error: "Invalid customer ID" },
        { status: 400 }
      );
    }

    const result = await pool.query(
      `SELECT n.id, n.customer_id, n.content,
              n.created_at, n.updated_at
       FROM public.customer_notes n
       INNER JOIN public.customers c
         ON c.id = n.customer_id
       WHERE n.customer_id = $1
         AND n.user_id = $2
         AND c.user_id = $2
       ORDER BY n.created_at DESC`,
      [id, session.user.id]
    );

    return NextResponse.json(result.rows);
  } catch (error) {
    console.error("GET customer notes error:", error);

    return NextResponse.json(
      { error: "Failed to fetch customer notes" },
      { status: 500 }
    );
  }
}

// POST: Add a note to a customer
export async function POST(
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

    if (!/^\d+$/.test(id)) {
      return NextResponse.json(
        { error: "Invalid customer ID" },
        { status: 400 }
      );
    }

    const body = await request.json();

    if (
      typeof body.content !== "string" ||
      body.content.trim() === "" ||
      body.content.trim().length > 5000
    ) {
      return NextResponse.json(
        { error: "Note must contain between 1 and 5000 characters" },
        { status: 400 }
      );
    }

    const result = await pool.query(
      `INSERT INTO public.customer_notes
         (customer_id, user_id, content)
       SELECT c.id, c.user_id, $3
       FROM public.customers c
       WHERE c.id = $1 AND c.user_id = $2
       RETURNING id, customer_id, content, created_at, updated_at`,
      [id, session.user.id, body.content.trim()]
    );

    if (result.rowCount === 0) {
      return NextResponse.json(
        { error: "Customer not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(result.rows[0], { status: 201 });
  } catch (error) {
    console.error("POST customer note error:", error);

    return NextResponse.json(
      { error: "Failed to add customer note" },
      { status: 500 }
    );
  }
}


// PUT: Update an existing customer note
export async function PUT(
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

    if (!/^\d+$/.test(id)) {
      return NextResponse.json(
        { error: "Invalid customer ID" },
        { status: 400 }
      );
    }

    const body = await request.json();

    if (
      (typeof body.noteId !== "string" &&
        typeof body.noteId !== "number") ||
      !/^\d+$/.test(String(body.noteId)) ||
      typeof body.content !== "string" ||
      body.content.trim() === "" ||
      body.content.trim().length > 5000
    ) {
      return NextResponse.json(
        { error: "Please provide valid note details" },
        { status: 400 }
      );
    }

    const result = await pool.query(
      `UPDATE public.customer_notes n
       SET content = $1,
           updated_at = NOW()
       WHERE n.id = $2
         AND n.customer_id = $3
         AND n.user_id = $4
         AND EXISTS (
           SELECT 1
           FROM public.customers c
           WHERE c.id = n.customer_id
             AND c.user_id = $4
         )
       RETURNING n.id, n.customer_id, n.content,
                 n.created_at, n.updated_at`,
      [
        body.content.trim(),
        body.noteId,
        id,
        session.user.id,
      ]
    );

    if (result.rowCount === 0) {
      return NextResponse.json(
        { error: "Note not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(result.rows[0]);
  } catch (error) {
    console.error("PUT customer note error:", error);

    return NextResponse.json(
      { error: "Failed to update customer note" },
      { status: 500 }
    );
  }
}

// DELETE: Delete an existing customer note
export async function DELETE(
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

    if (!/^\d+$/.test(id)) {
      return NextResponse.json(
        { error: "Invalid customer ID" },
        { status: 400 }
      );
    }

    const body = await request.json();

    if (
      (typeof body.noteId !== "string" &&
        typeof body.noteId !== "number") ||
      !/^\d+$/.test(String(body.noteId))
    ) {
      return NextResponse.json(
        { error: "A valid note ID is required" },
        { status: 400 }
      );
    }

    const result = await pool.query(
      `DELETE FROM public.customer_notes n
       WHERE n.id = $1
         AND n.customer_id = $2
         AND n.user_id = $3
         AND EXISTS (
           SELECT 1
           FROM public.customers c
           WHERE c.id = n.customer_id
             AND c.user_id = $3
         )
       RETURNING n.id`,
      [body.noteId, id, session.user.id]
    );

    if (result.rowCount === 0) {
      return NextResponse.json(
        { error: "Note not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      message: "Note deleted successfully",
      id: result.rows[0].id,
    });
  } catch (error) {
    console.error("DELETE customer note error:", error);

    return NextResponse.json(
      { error: "Failed to delete customer note" },
      { status: 500 }
    );
  }
}
