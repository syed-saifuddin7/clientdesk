
import { NextResponse } from "next/server";
import { pool } from "@/lib/database";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";

async function getAuthenticatedSession() {
  return auth.api.getSession({
    headers: await headers(),
  });
}

// GET: Fetch the logged-in user's preferences
export async function GET() {
  try {
    const session = await getAuthenticatedSession();

    if (!session) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const userId = session.user.id;

    const preferences = await pool.query(
      `SELECT email_notifications
       FROM public.user_preferences
       WHERE user_id = $1`,
      [userId]
    );

    return NextResponse.json(preferences.rows[0]);
  } catch (error) {
    console.error("GET preferences error:", error);

    return NextResponse.json(
      { error: "Failed to fetch preferences" },
      { status: 500 }
    );
  }
}

// PUT: Update the logged-in user's preferences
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

    if (typeof body.email_notifications !== "boolean") {
      return NextResponse.json(
        { error: "Invalid notification preference" },
        { status: 400 }
      );
    }

    const userId = session.user.id;

    const result = await pool.query(
      `INSERT INTO public.user_preferences
       (user_id, email_notifications, updated_at)
       VALUES ($1, $2, NOW())
       ON CONFLICT (user_id)
       DO UPDATE SET
         email_notifications = EXCLUDED.email_notifications,
         updated_at = NOW()
       RETURNING email_notifications`,
      [userId, body.email_notifications]
    );

    return NextResponse.json(result.rows[0]);
  } catch (error) {
    console.error("PUT preferences error:", error);

    return NextResponse.json(
      { error: "Failed to update preferences" },
      { status: 500 }
    );
  }
}
