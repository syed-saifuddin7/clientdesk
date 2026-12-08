
import { NextResponse } from "next/server";
import { pool } from "@/lib/database";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";

async function getAuthenticatedSession() {
  return auth.api.getSession({
    headers: await headers(),
  });
}

// GET: Fetch brands with product counts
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
         COALESCE(
           (
             SELECT json_agg(
               json_build_object(
                 'id', b.id,
                 'name', b.name,
                 'created_at', b.created_at,
                 'updated_at', b.updated_at,
                 'product_count', (
                   SELECT COUNT(*)::int
                   FROM public.products p
                   WHERE p.brand_id = b.id
                     AND p.user_id = b.user_id
                 )
               )
               ORDER BY b.id ASC
             )
             FROM public.brands b
             WHERE b.user_id = $1
           ),
           '[]'::json
         ) AS brands,

         (
           SELECT COUNT(*)::int
           FROM public.products
           WHERE user_id = $1
         ) AS total_products`,
      [session.user.id]
    );

    return NextResponse.json({
      brands: result.rows[0].brands,
      totalProducts: result.rows[0].total_products,
    });
  } catch (error) {
    console.error("GET brands error:", error);

    return NextResponse.json(
      { error: "Failed to fetch brands" },
      { status: 500 }
    );
  }
}

// POST: Create a brand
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

    if (
      typeof body.name !== "string" ||
      body.name.trim() === ""
    ) {
      return NextResponse.json(
        { error: "A valid brand name is required" },
        { status: 400 }
      );
    }

    const result = await pool.query(
      `INSERT INTO public.brands (name, user_id)
       VALUES ($1, $2)
       RETURNING id, name, created_at, updated_at`,
      [body.name.trim(), session.user.id]
    );

    return NextResponse.json(result.rows[0], {
      status: 201,
    });
  } catch (error) {
    if (
      error &&
      typeof error === "object" &&
      "code" in error &&
      error.code === "23505"
    ) {
      return NextResponse.json(
        { error: "This brand already exists" },
        { status: 409 }
      );
    }

    console.error("POST brands error:", error);

    return NextResponse.json(
      { error: "Failed to create brand" },
      { status: 500 }
    );
  }
}

// PUT: Update a brand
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
      (typeof body.id !== "string" &&
        typeof body.id !== "number") ||
      typeof body.name !== "string" ||
      body.name.trim() === ""
    ) {
      return NextResponse.json(
        { error: "A valid brand ID and name are required" },
        { status: 400 }
      );
    }

    const result = await pool.query(
      `UPDATE public.brands
       SET name = $1,
           updated_at = NOW()
       WHERE id = $2 AND user_id = $3
       RETURNING id, name, created_at, updated_at`,
      [body.name.trim(), body.id, session.user.id]
    );

    if (result.rowCount === 0) {
      return NextResponse.json(
        { error: "Brand not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(result.rows[0]);
  } catch (error) {
    if (
      error &&
      typeof error === "object" &&
      "code" in error &&
      error.code === "23505"
    ) {
      return NextResponse.json(
        { error: "This brand already exists" },
        { status: 409 }
      );
    }

    console.error("PUT brands error:", error);

    return NextResponse.json(
      { error: "Failed to update brand" },
      { status: 500 }
    );
  }
}

// DELETE: Delete a brand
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
        { error: "A valid brand ID is required" },
        { status: 400 }
      );
    }

    const result = await pool.query(
      `DELETE FROM public.brands
       WHERE id = $1 AND user_id = $2
       RETURNING id`,
      [body.id, session.user.id]
    );

    if (result.rowCount === 0) {
      return NextResponse.json(
        { error: "Brand not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      message: "Brand deleted successfully",
      id: result.rows[0].id,
    });
  } catch (error) {
    if (
      error &&
      typeof error === "object" &&
      "code" in error &&
      error.code === "23503"
    ) {
      return NextResponse.json(
        {
          error: "This brand has products assigned to it. Reassign or delete those products first.",
        },
        { status: 409 }
      );
    }

    console.error("DELETE brands error:", error);

    return NextResponse.json(
      { error: "Failed to delete brand" },
      { status: 500 }
    );
  }
}
