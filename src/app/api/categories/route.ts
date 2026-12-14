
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

// GET: Fetch categories with product counts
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

    if (
      typeof body.name !== "string" ||
      body.name.trim() === ""
    ) {
      return NextResponse.json(
        { error: "A valid category name is required" },
        { status: 400 }
      );
    }

    const name = body.name.trim();

    client = await pool.connect();

    await client.query("BEGIN");

    const result = await client.query(
      `INSERT INTO public.categories (name, user_id)
       VALUES ($1, $2)
       RETURNING id, name, created_at, updated_at`,
      [name, session.user.id]
    );

    const category = result.rows[0];

    await logAuditEvent(
      {
        userId: session.user.id,
        action: "category.created",
        entityType: "category",
        entityId: Number(category.id),
        description: `Created category "${name}"`,
        newValues: {
          name: category.name,
        },
      },
      client
    );

    await client.query("COMMIT");

    return NextResponse.json(category, {
      status: 201,
    });
  } catch (error) {
    if (client) {
      await client.query("ROLLBACK");
    }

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
  } finally {
    client?.release();
  }
}

// PUT: Update a category
export async function PUT(request: Request) {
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

    if (
      (typeof body.id !== "string" &&
        typeof body.id !== "number") ||
      !/^\d+$/.test(String(body.id)) ||
      Number(body.id) <= 0 ||
      typeof body.name !== "string" ||
      body.name.trim() === ""
    ) {
      return NextResponse.json(
        { error: "A valid category ID and name are required" },
        { status: 400 }
      );
    }

    const categoryId = Number(body.id);
    const name = body.name.trim();

    client = await pool.connect();

    await client.query("BEGIN");

    const currentResult = await client.query(
      `SELECT id, name
       FROM public.categories
       WHERE id = $1
         AND user_id = $2
       FOR UPDATE`,
      [categoryId, session.user.id]
    );

    if (currentResult.rowCount === 0) {
      await client.query("ROLLBACK");

      return NextResponse.json(
        { error: "Category not found" },
        { status: 404 }
      );
    }

    const currentCategory = currentResult.rows[0];

    const result = await client.query(
      `UPDATE public.categories
       SET name = $1,
           updated_at = NOW()
       WHERE id = $2
         AND user_id = $3
       RETURNING id, name, created_at, updated_at`,
      [name, categoryId, session.user.id]
    );

    const updatedCategory = result.rows[0];

    await logAuditEvent(
      {
        userId: session.user.id,
        action: "category.updated",
        entityType: "category",
        entityId: categoryId,
        description: `Updated category "${name}"`,
        oldValues: {
          name: currentCategory.name,
        },
        newValues: {
          name: updatedCategory.name,
        },
      },
      client
    );

    await client.query("COMMIT");

    return NextResponse.json(updatedCategory);
  } catch (error) {
    if (client) {
      await client.query("ROLLBACK");
    }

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
  } finally {
    client?.release();
  }
}

// DELETE: Delete a category
export async function DELETE(request: Request) {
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

    if (
      (typeof body.id !== "string" &&
        typeof body.id !== "number") ||
      !/^\d+$/.test(String(body.id)) ||
      Number(body.id) <= 0
    ) {
      return NextResponse.json(
        { error: "A valid category ID is required" },
        { status: 400 }
      );
    }

    const categoryId = Number(body.id);

    client = await pool.connect();

    await client.query("BEGIN");

    const categoryResult = await client.query(
      `SELECT id, name
       FROM public.categories
       WHERE id = $1
         AND user_id = $2
       FOR UPDATE`,
      [categoryId, session.user.id]
    );

    if (categoryResult.rowCount === 0) {
      await client.query("ROLLBACK");

      return NextResponse.json(
        { error: "Category not found" },
        { status: 404 }
      );
    }

    const category = categoryResult.rows[0];

    const result = await client.query(
      `DELETE FROM public.categories
       WHERE id = $1
         AND user_id = $2
       RETURNING id`,
      [categoryId, session.user.id]
    );

    if (result.rowCount === 0) {
      await client.query("ROLLBACK");

      return NextResponse.json(
        { error: "Category not found" },
        { status: 404 }
      );
    }

    await logAuditEvent(
      {
        userId: session.user.id,
        action: "category.deleted",
        entityType: "category",
        entityId: categoryId,
        description: `Deleted category "${category.name}"`,
        oldValues: {
          name: category.name,
        },
      },
      client
    );

    await client.query("COMMIT");

    return NextResponse.json({
      message: "Category deleted successfully",
      id: result.rows[0].id,
    });
  } catch (error) {
    if (client) {
      await client.query("ROLLBACK");
    }

    if (
      error &&
      typeof error === "object" &&
      "code" in error &&
      error.code === "23503"
    ) {
      return NextResponse.json(
        {
          error:
            "This category has products assigned to it. Reassign or delete those products first.",
        },
        { status: 409 }
      );
    }

    console.error("DELETE categories error:", error);

    return NextResponse.json(
      { error: "Failed to delete category" },
      { status: 500 }
    );
  } finally {
    client?.release();
  }
}
