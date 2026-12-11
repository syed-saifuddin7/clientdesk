
import { NextResponse } from "next/server";
import { pool } from "@/lib/database";
import { auth } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { headers } from "next/headers";

const STORAGE_BUCKET = "product-images";

async function getAuthenticatedSession() {
  return auth.api.getSession({
    headers: await headers(),
  });
}

function getDatabaseErrorCode(error: unknown): string | undefined {
  if (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    typeof error.code === "string"
  ) {
    return error.code;
  }

  return undefined;
}

// Only allow storage paths belonging to the authenticated user.
function getOwnedStoragePath(
  path: unknown,
  userId: string
): string | null {
  if (typeof path !== "string" || !path.trim()) {
    return null;
  }

  const cleanPath = path.trim();

  if (
    !cleanPath.startsWith(`${userId}/`) ||
    cleanPath.includes("..") ||
    cleanPath.startsWith("/")
  ) {
    return null;
  }

  return cleanPath;
}

// Recover the path for older images that don't have image_path saved.
function getStoragePathFromUrl(
  imageUrl: string | null,
  userId: string
): string | null {
  if (!imageUrl) return null;

  try {
    const url = new URL(imageUrl);
    const marker = `/storage/v1/object/public/${STORAGE_BUCKET}/`;

    if (!url.pathname.includes(marker)) {
      return null;
    }

    const encodedPath = url.pathname.split(marker)[1];
    const decodedPath = decodeURIComponent(encodedPath);

    return getOwnedStoragePath(decodedPath, userId);
  } catch {
    return null;
  }
}

async function deleteStorageImage(path: string | null) {
  if (!path) return;

  const { error } = await supabase.storage
    .from(STORAGE_BUCKET)
    .remove([path]);

  if (error) {
    console.error("Storage image deletion error:", error.message);
  }
}

// GET: Fetch products and inventory summary
export async function GET() {
  try {
    const session = await getAuthenticatedSession();

    if (!session) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const [productsResult, summaryResult] = await Promise.all([
      pool.query(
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
         WHERE p.user_id = $1
         ORDER BY p.created_at DESC`,
        [session.user.id]
      ),

      pool.query(
        `SELECT
           COUNT(*)::int AS total_products,
           COALESCE(SUM(stock), 0)::int AS total_stock,
           COALESCE(SUM(price * stock), 0) AS inventory_value
         FROM public.products
         WHERE user_id = $1`,
        [session.user.id]
      ),
    ]);

    return NextResponse.json({
      products: productsResult.rows,
      summary: {
        totalProducts: summaryResult.rows[0].total_products,
        totalStock: summaryResult.rows[0].total_stock,
        inventoryValue: Number(summaryResult.rows[0].inventory_value),
      },
    });
  } catch (error) {
    console.error("GET products error:", error);

    return NextResponse.json(
      { error: "Failed to fetch products" },
      { status: 500 }
    );
  }
}

// POST: Create a product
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

    const imageUrl =
      typeof body.image_url === "string"
        ? body.image_url.trim() || null
        : null;

    if (
      body.image_url !== undefined &&
      body.image_url !== null &&
      typeof body.image_url !== "string"
    ) {
      return NextResponse.json(
        { error: "Image URL must be valid text" },
        { status: 400 }
      );
    }

    if (imageUrl && !imageUrl.startsWith("https://")) {
      return NextResponse.json(
        { error: "Image URL must be a valid HTTPS URL" },
        { status: 400 }
      );
    }

    const imagePath =
      body.image_path == null
        ? null
        : getOwnedStoragePath(body.image_path, session.user.id);

    if (body.image_path != null && !imagePath) {
      return NextResponse.json(
        { error: "Invalid image storage path" },
        { status: 400 }
      );
    }

    if (imagePath && !imageUrl) {
      return NextResponse.json(
        { error: "An image URL is required when an image path is provided" },
        { status: 400 }
      );
    }

    const name =
      typeof body.name === "string" ? body.name.trim() : "";

    const sku =
      typeof body.sku === "string" ? body.sku.trim() : "";

    const description =
      typeof body.description === "string"
        ? body.description.trim()
        : "";

    const price = Number(body.price);
    const stock = Number(body.stock);

    const brandId = body.brand_id;
    const categoryId = body.category_id;

    if (!name) {
      return NextResponse.json(
        { error: "A valid product name is required" },
        { status: 400 }
      );
    }

    if (
      (typeof brandId !== "string" && typeof brandId !== "number") ||
      !/^\d+$/.test(String(brandId)) ||
      Number(brandId) <= 0 ||
      (typeof categoryId !== "string" && typeof categoryId !== "number") ||
      !/^\d+$/.test(String(categoryId)) ||
      Number(categoryId) <= 0
    ) {
      return NextResponse.json(
        { error: "A valid brand and category are required" },
        { status: 400 }
      );
    }

    if (
      body.price === undefined ||
      body.price === null ||
      body.price === "" ||
      !Number.isFinite(price) ||
      price < 0
    ) {
      return NextResponse.json(
        { error: "A valid non-negative price is required" },
        { status: 400 }
      );
    }

    if (
      body.stock === undefined ||
      body.stock === null ||
      body.stock === "" ||
      !Number.isInteger(stock) ||
      stock < 0
    ) {
      return NextResponse.json(
        { error: "Stock must be a non-negative whole number" },
        { status: 400 }
      );
    }

    if (
      body.sku !== undefined &&
      body.sku !== null &&
      typeof body.sku !== "string"
    ) {
      return NextResponse.json(
        { error: "SKU must be valid text" },
        { status: 400 }
      );
    }

    if (
      body.description !== undefined &&
      body.description !== null &&
      typeof body.description !== "string"
    ) {
      return NextResponse.json(
        { error: "Description must be valid text" },
        { status: 400 }
      );
    }

    const result = await pool.query(
      `INSERT INTO public.products (
        name,
        sku,
        description,
        image_url,
        image_path,
        price,
        stock,
        brand_id,
        category_id,
        user_id
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      RETURNING id`,
      [
        name,
        sku || null,
        description || null,
        imageUrl,
        imagePath,
        price,
        stock,
        brandId,
        categoryId,
        session.user.id,
      ]
    );

    const productResult = await pool.query(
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
      [result.rows[0].id, session.user.id]
    );

    return NextResponse.json(productResult.rows[0], {
      status: 201,
    });
  } catch (error) {
    const code = getDatabaseErrorCode(error);

    if (code === "23505") {
      return NextResponse.json(
        { error: "This SKU already exists" },
        { status: 409 }
      );
    }

    if (code === "23503") {
      return NextResponse.json(
        { error: "The selected brand or category is invalid" },
        { status: 400 }
      );
    }

    console.error("POST products error:", error);

    return NextResponse.json(
      { error: "Failed to create product" },
      { status: 500 }
    );
  }
}

// PUT: Update an existing product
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

    const id = Number(body.id);
    const name =
      typeof body.name === "string" ? body.name.trim() : "";

    const sku =
      typeof body.sku === "string" ? body.sku.trim() || null : null;

    const description =
      typeof body.description === "string"
        ? body.description.trim() || null
        : null;

    const price = Number(body.price);
    const stock = Number(body.stock);
    const brandId = Number(body.brand_id);
    const categoryId = Number(body.category_id);

    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json(
        { error: "Invalid product ID" },
        { status: 400 }
      );
    }

    if (!name) {
      return NextResponse.json(
        { error: "Product name is required" },
        { status: 400 }
      );
    }

    if (
      body.price === undefined ||
      body.price === null ||
      body.price === "" ||
      !Number.isFinite(price) ||
      price < 0
    ) {
      return NextResponse.json(
        { error: "Enter a valid price" },
        { status: 400 }
      );
    }

    if (
      body.stock === undefined ||
      body.stock === null ||
      body.stock === "" ||
      !Number.isInteger(stock) ||
      stock < 0
    ) {
      return NextResponse.json(
        { error: "Enter a valid stock quantity" },
        { status: 400 }
      );
    }

    if (!Number.isInteger(brandId) || brandId <= 0) {
      return NextResponse.json(
        { error: "Select a valid brand" },
        { status: 400 }
      );
    }

    if (!Number.isInteger(categoryId) || categoryId <= 0) {
      return NextResponse.json(
        { error: "Select a valid category" },
        { status: 400 }
      );
    }

    if (
      body.sku !== undefined &&
      body.sku !== null &&
      typeof body.sku !== "string"
    ) {
      return NextResponse.json(
        { error: "SKU must be valid text" },
        { status: 400 }
      );
    }

    if (
      body.description !== undefined &&
      body.description !== null &&
      typeof body.description !== "string"
    ) {
      return NextResponse.json(
        { error: "Description must be valid text" },
        { status: 400 }
      );
    }

    // Get the current image before updating the product.
    const currentResult = await pool.query(
      `SELECT image_url, image_path
       FROM public.products
       WHERE id = $1 AND user_id = $2`,
      [id, session.user.id]
    );

    if (currentResult.rowCount === 0) {
      return NextResponse.json(
        { error: "Product not found" },
        { status: 404 }
      );
    }

    const currentProduct = currentResult.rows[0];

    const hasImageUrl = Object.prototype.hasOwnProperty.call(
      body,
      "image_url"
    );

    const hasImagePath = Object.prototype.hasOwnProperty.call(
      body,
      "image_path"
    );

    let imageUrl = currentProduct.image_url as string | null;
    let imagePath = currentProduct.image_path as string | null;

    if (hasImageUrl) {
      if (
        body.image_url !== null &&
        typeof body.image_url !== "string"
      ) {
        return NextResponse.json(
          { error: "Image URL must be valid text" },
          { status: 400 }
        );
      }

      imageUrl =
        typeof body.image_url === "string"
          ? body.image_url.trim() || null
          : null;

      if (imageUrl && !imageUrl.startsWith("https://")) {
        return NextResponse.json(
          { error: "Image URL must be a valid HTTPS URL" },
          { status: 400 }
        );
      }
    }

    if (hasImagePath) {
      imagePath =
        body.image_path === null
          ? null
          : getOwnedStoragePath(body.image_path, session.user.id);

      if (body.image_path !== null && !imagePath) {
        return NextResponse.json(
          { error: "Invalid image storage path" },
          { status: 400 }
        );
      }
    } else if (hasImageUrl && imageUrl !== currentProduct.image_url) {
      imagePath = null;
    }

    if (!imageUrl) {
      imagePath = null;
    }

    const oldImagePath =
      getOwnedStoragePath(
        currentProduct.image_path,
        session.user.id
      ) ||
      getStoragePathFromUrl(
        currentProduct.image_url,
        session.user.id
      );

    const result = await pool.query(
      `UPDATE public.products
       SET
         name = $1,
         sku = $2,
         description = $3,
         image_url = $4,
         image_path = $5,
         price = $6,
         stock = $7,
         brand_id = $8,
         category_id = $9,
         updated_at = NOW()
       WHERE id = $10
         AND user_id = $11
       RETURNING id`,
      [
        name,
        sku,
        description,
        imageUrl,
        imagePath,
        price,
        stock,
        brandId,
        categoryId,
        id,
        session.user.id,
      ]
    );

    if (result.rowCount === 0) {
      return NextResponse.json(
        { error: "Product not found" },
        { status: 404 }
      );
    }

    // Delete the previous image only after the database update succeeds.
    if (oldImagePath && oldImagePath !== imagePath) {
      await deleteStorageImage(oldImagePath);
    }

    const updatedProduct = await pool.query(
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

    return NextResponse.json(updatedProduct.rows[0]);
  } catch (error) {
    const code = getDatabaseErrorCode(error);

    if (code === "23505") {
      return NextResponse.json(
        { error: "A product with this SKU already exists" },
        { status: 409 }
      );
    }

    if (code === "23503") {
      return NextResponse.json(
        { error: "Selected brand or category is invalid" },
        { status: 400 }
      );
    }

    console.error("PUT product error:", error);

    return NextResponse.json(
      { error: "Failed to update product" },
      { status: 500 }
    );
  }
}

// DELETE: Delete an existing product
export async function DELETE(request: Request) {
  try {
    const session = await getAuthenticatedSession();

    if (!session) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const { id } = await request.json();
    const productId = Number(id);

    if (!Number.isInteger(productId) || productId <= 0) {
      return NextResponse.json(
        { error: "Invalid product ID" },
        { status: 400 }
      );
    }

    const productResult = await pool.query(
      `SELECT image_url, image_path
       FROM public.products
       WHERE id = $1 AND user_id = $2`,
      [productId, session.user.id]
    );

    if (productResult.rowCount === 0) {
      return NextResponse.json(
        { error: "Product not found" },
        { status: 404 }
      );
    }

    const product = productResult.rows[0];

    const imagePath =
      getOwnedStoragePath(product.image_path, session.user.id) ||
      getStoragePathFromUrl(product.image_url, session.user.id);

    const result = await pool.query(
      `DELETE FROM public.products
       WHERE id = $1
         AND user_id = $2
       RETURNING id`,
      [productId, session.user.id]
    );

    if (result.rowCount === 0) {
      return NextResponse.json(
        { error: "Product not found" },
        { status: 404 }
      );
    }

    await deleteStorageImage(imagePath);

    return NextResponse.json({
      message: "Product deleted successfully",
    });
  } catch (error) {
    console.error("DELETE product error:", error);

    return NextResponse.json(
      { error: "Failed to delete product" },
      { status: 500 }
    );
  }
}
