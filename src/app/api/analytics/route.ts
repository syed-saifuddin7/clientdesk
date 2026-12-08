
import { NextResponse } from "next/server";
import { pool } from "@/lib/database";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";

export async function GET() {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const userId = session.user.id;

    // Customer totals and status counts
    const summaryQuery = pool.query(
      `SELECT
         COUNT(*)::int AS total,
         COUNT(*) FILTER (WHERE status = 'Active')::int AS active,
         COUNT(*) FILTER (WHERE status = 'Inactive')::int AS inactive
       FROM public.customers
       WHERE user_id = $1`,
      [userId]
    );

    // Customer registrations over the last six months
    const growthQuery = pool.query(
      `SELECT
         TO_CHAR(months.month, 'Mon YYYY') AS month,
         COUNT(customers.id)::int AS customers
       FROM generate_series(
         DATE_TRUNC('month', CURRENT_DATE) - INTERVAL '5 months',
         DATE_TRUNC('month', CURRENT_DATE),
         INTERVAL '1 month'
       ) AS months(month)
       LEFT JOIN public.customers customers
         ON customers.created_at >= months.month
         AND customers.created_at < months.month + INTERVAL '1 month'
         AND customers.user_id = $1
       GROUP BY months.month
       ORDER BY months.month`,
      [userId]
    );

    // Top five companies
    const companiesQuery = pool.query(
      `SELECT
         company,
         COUNT(*)::int AS customers
       FROM public.customers
       WHERE user_id = $1
       GROUP BY company
       ORDER BY customers DESC, company ASC
       LIMIT 5`,
      [userId]
    );

    const [summary, growth, companies] = await Promise.all([
      summaryQuery,
      growthQuery,
      companiesQuery,
    ]);

    return NextResponse.json({
      summary: summary.rows[0],
      monthlyGrowth: growth.rows,
      topCompanies: companies.rows,
    });
  } catch (error) {
    console.error("GET analytics error:", error);

    return NextResponse.json(
      { error: "Failed to fetch analytics page." },
      { status: 500 }
    );
  }
}
