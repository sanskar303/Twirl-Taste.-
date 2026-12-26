import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { users } from "@/db/schema";
import { createSession, hashPassword } from "@/lib/auth";
import { ensureSeeded } from "@/lib/seed-data";

const registerSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters").max(80),
  email: z.string().email("Enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  pin: z.string().regex(/^\d{4,6}$/, "PIN must be 4 to 6 digits").optional(),
  role: z.enum(["manager", "cashier"]).optional(),
});

export async function POST(request: Request) {
  try {
    await ensureSeeded();
    const body = await request.json();
    const parsed = registerSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid registration details." },
        { status: 400 }
      );
    }

    const emailNormalized = parsed.data.email.trim().toLowerCase();
    const existing = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, emailNormalized))
      .limit(1);

    if (existing.length > 0) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(parsed.data.password);
    const pin = parsed.data.pin ?? String(Math.floor(1000 + Math.random() * 9000));
    const role = parsed.data.role ?? "cashier";

    const [created] = await db
      .insert(users)
      .values({
        name: parsed.data.name.trim(),
        email: emailNormalized,
        passwordHash,
        pin,
        role,
      })
      .returning();

    await createSession(created.id);

    return NextResponse.json(
      {
        user: {
          id: created.id,
          name: created.name,
          email: created.email,
          role: created.role === "manager" ? "manager" : "cashier",
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Register error:", error);
    return NextResponse.json(
      { error: "Failed to register staff account." },
      { status: 500 }
    );
  }
}
