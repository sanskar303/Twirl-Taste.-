import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { users } from "@/db/schema";
import { createSession, verifyPassword } from "@/lib/auth";
import { ensureSeeded } from "@/lib/seed-data";

const emailLoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const pinLoginSchema = z.object({
  pin: z.string().min(4).max(8),
});

export async function POST(request: Request) {
  try {
    await ensureSeeded();
    const body = await request.json();

    // Quick PIN login support for fast restaurant shift switching
    if (typeof body?.pin === "string") {
      const parsedPin = pinLoginSchema.safeParse(body);
      if (!parsedPin.success) {
        return NextResponse.json({ error: "Enter a valid 4-digit PIN." }, { status: 400 });
      }
      const found = await db
        .select()
        .from(users)
        .where(eq(users.pin, parsedPin.data.pin.trim()))
        .limit(1);

      const user = found[0];
      if (!user) {
        return NextResponse.json(
          { error: "No staff account matched that PIN. Try 1234 (Manager) or 2580 (Cashier)." },
          { status: 401 }
        );
      }

      await createSession(user.id);
      return NextResponse.json({
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role === "manager" ? "manager" : "cashier",
        },
      });
    }

    const parsed = emailLoginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please provide a valid email and password." },
        { status: 400 }
      );
    }

    const emailNormalized = parsed.data.email.trim().toLowerCase();
    const found = await db
      .select()
      .from(users)
      .where(eq(users.email, emailNormalized))
      .limit(1);

    const user = found[0];
    if (!user) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    const valid = await verifyPassword(parsed.data.password, user.passwordHash);
    if (!valid) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    await createSession(user.id);
    return NextResponse.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role === "manager" ? "manager" : "cashier",
      },
    });
  } catch (error) {
    console.error("Login error:", error);
    return NextResponse.json(
      { error: "Failed to sign in. Please try again." },
      { status: 500 }
    );
  }
}
