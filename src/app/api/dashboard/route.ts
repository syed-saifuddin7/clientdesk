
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

    const [
      summaryResult,
      orderStatusResult,
      recentOrdersResult,
      topCustomersResult,
      topProductsResult,
    ] = await Promise.all([

      // Main dashboard summary
      pool.query(
        `SELECT
           (SELECT COUNT(*)::int
            FROM public.customers
            WHERE user_id = $1) AS total_customers,

           (SELECT COUNT(*)::int
            FROM public.products
            WHERE user_id = $1) AS total_products,

           COUNT(*)::int AS total_orders,

           COALESCE(
             SUM(total) FILTER (
               WHERE status <> 'Cancelled'
             ),
             0
           ) AS total_revenue

         FROM public.orders
         WHERE user_id = $1`,
        [userId]
      ),

      // Order status overview
      pool.query(
        `SELECT
           COUNT(*) FILTER (
             WHERE status = 'Pending'
           )::int AS pending,

           COUNT(*) FILTER (
             WHERE status = 'Processing'
           )::int AS processing,

           COUNT(*) FILTER (
             WHERE status = 'Delivered'
           )::int AS delivered,

           COUNT(*) FILTER (
             WHERE status = 'Cancelled'
           )::int AS cancelled

         FROM public.orders
         WHERE user_id = $1`,
        [userId]
      ),

      // Five most recent orders
      pool.query(
        `SELECT
           o.id,
           o.order_number,
           o.order_date,
           o.status,
           o.total,
           c.name AS customer_name

         FROM public.orders o

         INNER JOIN public.customers c
           ON c.id = o.customer_id
          AND c.user_id = o.user_id

         WHERE o.user_id = $1

         ORDER BY o.created_at DESC
         LIMIT 5`,
        [userId]
      ),

      // Top five customers by non-cancelled order value
      pool.query(
        `SELECT
           c.id,
           c.name,
           c.company,
           COUNT(o.id)::int AS total_orders,
           COALESCE(SUM(o.total), 0) AS total_spent

         FROM public.customers c

         INNER JOIN public.orders o
           ON o.customer_id = c.id
          AND o.user_id = c.user_id
          AND o.status <> 'Cancelled'

         WHERE c.user_id = $1

         GROUP BY c.id, c.name, c.company

         ORDER BY total_spent DESC, total_orders DESC
         LIMIT 5`,
        [userId]
      ),

      // Top five products by units sold
      pool.query(
        `SELECT
           p.id,
           p.name,
           p.sku,
           COALESCE(SUM(oi.quantity), 0)::int AS units_sold,
           COALESCE(SUM(oi.line_total), 0) AS sales_value

         FROM public.products p

         INNER JOIN public.order_items oi
           ON oi.product_id = p.id
          AND oi.user_id = p.user_id

         INNER JOIN public.orders o
           ON o.id = oi.order_id
          AND o.user_id = oi.user_id
          AND o.status <> 'Cancelled'

         WHERE p.user_id = $1

         GROUP BY p.id, p.name, p.sku

         HAVING SUM(oi.quantity) > 0

         ORDER BY units_sold DESC, sales_value DESC

         LIMIT 5`,
        [userId]
      ),
    ]);

    return NextResponse.json({
      summary: {
        totalCustomers:
          summaryResult.rows[0].total_customers,

        totalProducts:
          summaryResult.rows[0].total_products,

        totalOrders:
          summaryResult.rows[0].total_orders,

        totalRevenue:
          Number(summaryResult.rows[0].total_revenue),
      },

      orderStatus: orderStatusResult.rows[0],

      recentOrders: recentOrdersResult.rows,

      topCustomers: topCustomersResult.rows,

      topProducts: topProductsResult.rows,
    });

  } catch (error) {
    console.error("GET dashboard error:", error);

    return NextResponse.json(
      { error: "Failed to fetch dashboard data" },
      { status: 500 }
    );
  }
}
