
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

    // Revenue summary (excluding cancelled orders)
    const revenueSummaryQuery = pool.query(
      `SELECT
         COALESCE(SUM(total), 0) AS total_revenue,
         COUNT(*)::int AS total_orders,
         COALESCE(AVG(total), 0) AS average_order_value
       FROM public.orders
       WHERE user_id = $1
         AND status <> 'Cancelled'`,
      [userId]
    );

    // Monthly revenue over the last six months
    const revenueQuery = pool.query(
      `SELECT
         TO_CHAR(months.month, 'Mon YYYY') AS month,
         COALESCE(SUM(orders.total), 0) AS revenue
       FROM generate_series(
         DATE_TRUNC('month', CURRENT_DATE) - INTERVAL '5 months',
         DATE_TRUNC('month', CURRENT_DATE),
         INTERVAL '1 month'
       ) AS months(month)
       LEFT JOIN public.orders orders
         ON orders.order_date >= months.month
         AND orders.order_date < months.month + INTERVAL '1 month'
         AND orders.user_id = $1
         AND orders.status <> 'Cancelled'
       GROUP BY months.month
       ORDER BY months.month`,
      [userId]
    );

    // Order status distribution
    const orderStatusQuery = pool.query(
      `SELECT
         statuses.status,
         COUNT(orders.id)::int AS count
       FROM (
         VALUES
           ('Draft'),
           ('Pending'),
           ('Confirmed'),
           ('Processing'),
           ('Shipped'),
           ('Delivered'),
           ('Cancelled')
       ) AS statuses(status)
       LEFT JOIN public.orders orders
         ON orders.status = statuses.status
         AND orders.user_id = $1
       GROUP BY statuses.status
       ORDER BY
         CASE statuses.status
           WHEN 'Draft' THEN 1
           WHEN 'Pending' THEN 2
           WHEN 'Confirmed' THEN 3
           WHEN 'Processing' THEN 4
           WHEN 'Shipped' THEN 5
           WHEN 'Delivered' THEN 6
           WHEN 'Cancelled' THEN 7
         END`,
      [userId]
    );

    // Top five products by units sold (excluding cancelled orders)
    const productsQuery = pool.query(
      `SELECT
         items.product_id AS id,
         items.product_name AS name,
         items.sku,
         SUM(items.quantity)::int AS units_sold,
         SUM(items.line_total) AS sales_value
       FROM public.order_items items
       INNER JOIN public.orders orders
         ON orders.id = items.order_id
         AND orders.user_id = items.user_id
       WHERE items.user_id = $1
         AND orders.status <> 'Cancelled'
       GROUP BY
         items.product_id,
         items.product_name,
         items.sku
       ORDER BY units_sold DESC, sales_value DESC
       LIMIT 5`,
      [userId]
    );

    const [
      summary,
      growth,
      companies,
      revenueSummary,
      revenue,
      orderStatus,
      products,
    ] = await Promise.all([
      summaryQuery,
      growthQuery,
      companiesQuery,
      revenueSummaryQuery,
      revenueQuery,
      orderStatusQuery,
      productsQuery,
    ]);

    return NextResponse.json({
      summary: summary.rows[0],
      monthlyGrowth: growth.rows,
      topCompanies: companies.rows,
      revenueSummary: revenueSummary.rows[0],
      monthlyRevenue: revenue.rows,
      orderStatus: orderStatus.rows,
      topProducts: products.rows,
    });
  } catch (error) {
    console.error("GET analytics error:", error);

    return NextResponse.json(
      { error: "Failed to fetch analytics page." },
      { status: 500 }
    );
  }
}
