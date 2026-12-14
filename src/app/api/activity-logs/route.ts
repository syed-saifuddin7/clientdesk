
import { NextResponse } from "next/server";
import { pool } from "@/lib/database";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";

async function getAuthenticatedSession() {
  return auth.api.getSession({
    headers: await headers(),
  });
}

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

    const search = searchParams.get("search")?.trim() || "";
    const action = searchParams.get("action") || "All";
    const entityType = searchParams.get("entity") || "All";
    const dateFrom = searchParams.get("dateFrom") || "";
    const dateTo = searchParams.get("dateTo") || "";

    const requestedPage = Number(searchParams.get("page") || 1);
    const requestedLimit = Number(searchParams.get("limit") || 10);

    const page =
      Number.isSafeInteger(requestedPage) && requestedPage > 0
        ? requestedPage
        : 1;

    const limit =
      Number.isSafeInteger(requestedLimit) &&
      requestedLimit > 0 &&
      requestedLimit <= 100
        ? requestedLimit
        : 10;

    const conditions: string[] = ["user_id = $1"];
    const values: unknown[] = [session.user.id];

    function addCondition(condition: string, value: unknown) {
      values.push(value);
      conditions.push(condition.replace("?", `$${values.length}`));
    }

    if (search) {
      addCondition(
        `(
          description ILIKE ?
          OR action ILIKE ?
          OR entity_type ILIKE ?
          OR entity_id::text ILIKE ?
        )`,
        `%${search}%`
      );

      // Reuse the search value for the remaining search columns.
      const searchIndex = values.length;
      conditions[conditions.length - 1] = `(
        description ILIKE $${searchIndex}
        OR action ILIKE $${searchIndex}
        OR entity_type ILIKE $${searchIndex}
        OR entity_id::text ILIKE $${searchIndex}
      )`;
    }

    if (action.toLowerCase() !== "all") { 
      addCondition("action = ?", action);
    }

    if (entityType.toLowerCase() !== "all") {
      addCondition("entity_type = ?", entityType);
    }

    if (dateFrom) {
      if (Number.isNaN(Date.parse(dateFrom))) {
        return NextResponse.json(
          { error: "Invalid start date" },
          { status: 400 }
        );
      }

      addCondition("created_at >= ?::date", dateFrom);
    }

    if (dateTo) {
      if (Number.isNaN(Date.parse(dateTo))) {
        return NextResponse.json(
          { error: "Invalid end date" },
          { status: 400 }
        );
      }

      addCondition(
        "created_at < (?::date + INTERVAL '1 day')",
        dateTo
      );
    }

    const whereClause = conditions.join(" AND ");

    const countResult = await pool.query(
      `SELECT COUNT(*)::int AS total
       FROM public.audit_logs
       WHERE ${whereClause}`,
      values
    );

    const total = countResult.rows[0].total;
    const totalPages = Math.ceil(total / limit);

    const offset = (page - 1) * limit;

    const result = await pool.query(
      `SELECT
         id,
         action,
         entity_type,
         entity_id,
         description,
         old_values,
         new_values,
         metadata,
         created_at
       FROM public.audit_logs
       WHERE ${whereClause}
       ORDER BY created_at DESC, id DESC
       LIMIT $${values.length + 1}
       OFFSET $${values.length + 2}`,
      [...values, limit, offset]
    );

    const optionsResult = await pool.query(
      `SELECT
         ARRAY(
           SELECT DISTINCT action
           FROM public.audit_logs
           WHERE user_id = $1
           ORDER BY action
         ) AS actions,
         ARRAY(
           SELECT DISTINCT entity_type
           FROM public.audit_logs
           WHERE user_id = $1
           ORDER BY entity_type
         ) AS entities`,
      [session.user.id]
    );

    return NextResponse.json({
      logs: result.rows,
      pagination: {
        page,
        limit,
        total,
        totalPages,
      },
      filters: {
        actions: optionsResult.rows[0].actions,
        entities: optionsResult.rows[0].entities,
      },
    });
  } catch (error) {
    console.error("GET audit logs error:", error);

    return NextResponse.json(
      { error: "Failed to fetch activity logs" },
      { status: 500 }
    );
  }
}
