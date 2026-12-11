
import { NextResponse } from "next/server";
import { pool } from "@/lib/database";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";

async function getAuthenticatedSession() {
  return auth.api.getSession({
    headers: await headers(),
  });
}

// GET: Fetch one product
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

    if (!/^\d+$/.test(id) || Number(id) <= 0) {
      return NextResponse.json(
        { error: "Invalid product ID" },
        { status: 400 }
      );
    }

    const result = await pool.query(
      `SELECT
         p.id,
         p.name,
         p.sku,
         p.description,
         p.image_url,
         p.image_path,
         p.price,
         p.stock,
         p.brand_id,
         p.category_id,
         b.name AS brand,
         c.name AS category,
         p.created_at,
         p.updated_at
       FROM public.products p
       INNER JOIN public.brands b
         ON b.id = p.brand_id
        AND b.user_id = p.user_id
       INNER JOIN public.categories c
         ON c.id = p.category_id
        AND c.user_id = p.user_id
       WHERE p.id = $1
         AND p.user_id = $2`,
      [id, session.user.id]
    );

    if (result.rowCount === 0) {
      return NextResponse.json(
        { error: "Product not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(result.rows[0]);
  } catch (error) {
    console.error("GET product error:", error);

    return NextResponse.json(
      { error: "Failed to fetch product" },
      { status: 500 }
    );
  }
}
