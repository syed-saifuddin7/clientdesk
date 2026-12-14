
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

// GET: Fetch brands with product counts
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
        { error: "A valid brand name is required" },
        { status: 400 }
      );
    }

    const name = body.name.trim();

    client = await pool.connect();

    await client.query("BEGIN");

    const result = await client.query(
      `INSERT INTO public.brands (name, user_id)
       VALUES ($1, $2)
       RETURNING id, name, created_at, updated_at`,
      [name, session.user.id]
    );

    const brand = result.rows[0];

    await logAuditEvent(
      {
        userId: session.user.id,
        action: "brand.created",
        entityType: "brand",
        entityId: Number(brand.id),
        description: `Created brand "${name}"`,
        newValues: {
          name: brand.name,
        },
      },
      client
    );

    await client.query("COMMIT");

    return NextResponse.json(brand, {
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
        { error: "This brand already exists" },
        { status: 409 }
      );
    }

    console.error("POST brands error:", error);

    return NextResponse.json(
      { error: "Failed to create brand" },
      { status: 500 }
    );
  } finally {
    client?.release();
  }
}

// PUT: Update a brand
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
        { error: "A valid brand ID and name are required" },
        { status: 400 }
      );
    }

    const brandId = Number(body.id);
    const name = body.name.trim();

    client = await pool.connect();

    await client.query("BEGIN");

    const currentResult = await client.query(
      `SELECT id, name
       FROM public.brands
       WHERE id = $1
         AND user_id = $2
       FOR UPDATE`,
      [brandId, session.user.id]
    );

    if (currentResult.rowCount === 0) {
      await client.query("ROLLBACK");

      return NextResponse.json(
        { error: "Brand not found" },
        { status: 404 }
      );
    }

    const currentBrand = currentResult.rows[0];

    const result = await client.query(
      `UPDATE public.brands
       SET name = $1,
           updated_at = NOW()
       WHERE id = $2
         AND user_id = $3
       RETURNING id, name, created_at, updated_at`,
      [name, brandId, session.user.id]
    );

    const updatedBrand = result.rows[0];

    await logAuditEvent(
      {
        userId: session.user.id,
        action: "brand.updated",
        entityType: "brand",
        entityId: brandId,
        description: `Updated brand "${name}"`,
        oldValues: {
          name: currentBrand.name,
        },
        newValues: {
          name: updatedBrand.name,
        },
      },
      client
    );

    await client.query("COMMIT");

    return NextResponse.json(updatedBrand);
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
        { error: "This brand already exists" },
        { status: 409 }
      );
    }

    console.error("PUT brands error:", error);

    return NextResponse.json(
      { error: "Failed to update brand" },
      { status: 500 }
    );
  } finally {
    client?.release();
  }
}

// DELETE: Delete a brand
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
        { error: "A valid brand ID is required" },
        { status: 400 }
      );
    }

    const brandId = Number(body.id);

    client = await pool.connect();

    await client.query("BEGIN");

    const brandResult = await client.query(
      `SELECT id, name
       FROM public.brands
       WHERE id = $1
         AND user_id = $2
       FOR UPDATE`,
      [brandId, session.user.id]
    );

    if (brandResult.rowCount === 0) {
      await client.query("ROLLBACK");

      return NextResponse.json(
        { error: "Brand not found" },
        { status: 404 }
      );
    }

    const brand = brandResult.rows[0];

    const result = await client.query(
      `DELETE FROM public.brands
       WHERE id = $1
         AND user_id = $2
       RETURNING id`,
      [brandId, session.user.id]
    );

    if (result.rowCount === 0) {
      await client.query("ROLLBACK");

      return NextResponse.json(
        { error: "Brand not found" },
        { status: 404 }
      );
    }

    await logAuditEvent(
      {
        userId: session.user.id,
        action: "brand.deleted",
        entityType: "brand",
        entityId: brandId,
        description: `Deleted brand "${brand.name}"`,
        oldValues: {
          name: brand.name,
        },
      },
      client
    );

    await client.query("COMMIT");

    return NextResponse.json({
      message: "Brand deleted successfully",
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
            "This brand has products assigned to it. Reassign or delete those products first.",
        },
        { status: 409 }
      );
    }

    console.error("DELETE brands error:", error);

    return NextResponse.json(
      { error: "Failed to delete brand" },
      { status: 500 }
    );
  } finally {
    client?.release();
  }
}
