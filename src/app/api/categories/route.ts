
import { NextResponse } from "next/server";
import { pool } from "@/lib/database";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";

async function getAuthenticatedSession() {
  return auth.api.getSession({
    headers: await headers(),
  });
}

// GET: Fetch categories with product counts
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
                 'id', c.id,
                 'name', c.name,
                 'created_at', c.created_at,
                 'updated_at', c.updated_at,
                 'product_count', (
                   SELECT COUNT(*)::int
                   FROM public.products p
                   WHERE p.category_id = c.id
                     AND p.user_id = c.user_id
                 )
               )
               ORDER BY c.id ASC
             )
             FROM public.categories c
             WHERE c.user_id = $1
           ),
           '[]'::json
         ) AS categories,

         (
           SELECT COUNT(*)::int
           FROM public.products
           WHERE user_id = $1
         ) AS total_products`,
      [session.user.id]
    );

    return NextResponse.json({
      categories: result.rows[0].categories,
      totalProducts: result.rows[0].total_products,
    });
  } catch (error) {
    console.error("GET categories error:", error);

    return NextResponse.json(
      { error: "Failed to fetch categories" },
      { status: 500 }
    );
  }
}

// POST: Create a category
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
        { error: "A valid category name is required" },
        { status: 400 }
      );
    }

    const result = await pool.query(
      `INSERT INTO public.categories (name, user_id)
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
        { error: "This category already exists" },
        { status: 409 }
      );
    }

    console.error("POST categories error:", error);

    return NextResponse.json(
      { error: "Failed to create category" },
      { status: 500 }
    );
  }
}

// PUT: Update a category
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
        { error: "A valid category ID and name are required" },
        { status: 400 }
      );
    }

    const result = await pool.query(
      `UPDATE public.categories
       SET name = $1,
           updated_at = NOW()
       WHERE id = $2 AND user_id = $3
       RETURNING id, name, created_at, updated_at`,
      [body.name.trim(), body.id, session.user.id]
    );

    if (result.rowCount === 0) {
      return NextResponse.json(
        { error: "Category not found" },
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
        { error: "This category already exists" },
        { status: 409 }
      );
    }

    console.error("PUT categories error:", error);

    return NextResponse.json(
      { error: "Failed to update category" },
      { status: 500 }
    );
  }
}

// DELETE: Delete a category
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
        { error: "A valid category ID is required" },
        { status: 400 }
      );
    }

    const result = await pool.query(
      `DELETE FROM public.categories
       WHERE id = $1 AND user_id = $2
       RETURNING id`,
      [body.id, session.user.id]
    );

    if (result.rowCount === 0) {
      return NextResponse.json(
        { error: "Category not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      message: "Category deleted successfully",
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
          error: "This category has products assigned to it. Reassign or delete those products first.",
        },
        { status: 409 }
      );
    }

    console.error("DELETE categories error:", error);

    return NextResponse.json(
      { error: "Failed to delete category" },
      { status: 500 }
    );
  }
}
