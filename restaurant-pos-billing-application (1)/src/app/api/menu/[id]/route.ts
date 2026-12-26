import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { menuItems } from "@/db/schema";
import { roundMoney } from "@/lib/format";

export const dynamic = "force-dynamic";

const updateMenuItemSchema = z.object({
  name: z.string().min(1).max(120).optional(),
  category: z.string().min(1).max(60).optional(),
  price: z.coerce.number().positive().optional(),
  description: z.string().max(300).optional(),
  imageUrl: z.string().max(500).optional(),
  isVeg: z.boolean().optional(),
  isHidden: z.boolean().optional(),
  sortOrder: z.number().int().optional(),
});

function parseId(raw: string): number | null {
  const num = Number(raw);
  return Number.isInteger(num) && num > 0 ? num : null;
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id: rawId } = await context.params;
    const id = parseId(rawId);
    if (!id) {
      return NextResponse.json({ error: "Invalid menu item ID" }, { status: 400 });
    }

    const found = await db
      .select()
      .from(menuItems)
      .where(eq(menuItems.id, id))
      .limit(1);

    const item = found[0];
    if (!item) {
      return NextResponse.json({ error: "Menu item not found" }, { status: 404 });
    }

    return NextResponse.json({
      item: {
        ...item,
        createdAt: item.createdAt.toISOString(),
        updatedAt: item.updatedAt.toISOString(),
      },
    });
  } catch (error) {
    console.error("GET /api/menu/[id] error:", error);
    return NextResponse.json({ error: "Failed to load menu item" }, { status: 500 });
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id: rawId } = await context.params;
    const id = parseId(rawId);
    if (!id) {
      return NextResponse.json({ error: "Invalid menu item ID" }, { status: 400 });
    }

    const body = await request.json();
    const parsed = updateMenuItemSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid update payload" },
        { status: 400 }
      );
    }

    const updateValues: Partial<typeof menuItems.$inferInsert> = {
      updatedAt: new Date(),
    };
    if (parsed.data.name !== undefined) updateValues.name = parsed.data.name.trim();
    if (parsed.data.category !== undefined)
      updateValues.category = parsed.data.category.trim();
    if (parsed.data.price !== undefined)
      updateValues.price = roundMoney(parsed.data.price);
    if (parsed.data.description !== undefined)
      updateValues.description = parsed.data.description.trim();
    if (parsed.data.imageUrl !== undefined)
      updateValues.imageUrl = parsed.data.imageUrl.trim();
    if (parsed.data.isVeg !== undefined) updateValues.isVeg = parsed.data.isVeg;
    if (parsed.data.isHidden !== undefined)
      updateValues.isHidden = parsed.data.isHidden;
    if (parsed.data.sortOrder !== undefined)
      updateValues.sortOrder = parsed.data.sortOrder;

    const updated = await db
      .update(menuItems)
      .set(updateValues)
      .where(eq(menuItems.id, id))
      .returning();

    const item = updated[0];
    if (!item) {
      return NextResponse.json({ error: "Menu item not found" }, { status: 404 });
    }

    return NextResponse.json({
      item: {
        ...item,
        createdAt: item.createdAt.toISOString(),
        updatedAt: item.updatedAt.toISOString(),
      },
    });
  } catch (error) {
    console.error("PATCH /api/menu/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to update menu item" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id: rawId } = await context.params;
    const id = parseId(rawId);
    if (!id) {
      return NextResponse.json({ error: "Invalid menu item ID" }, { status: 400 });
    }

    const deleted = await db
      .delete(menuItems)
      .where(eq(menuItems.id, id))
      .returning();

    if (deleted.length === 0) {
      return NextResponse.json({ error: "Menu item not found" }, { status: 404 });
    }

    return NextResponse.json({ ok: true, id });
  } catch (error) {
    console.error("DELETE /api/menu/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to delete menu item" },
      { status: 500 }
    );
  }
}
