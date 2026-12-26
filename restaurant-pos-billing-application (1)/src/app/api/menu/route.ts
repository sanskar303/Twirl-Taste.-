import { NextResponse } from "next/server";
import { asc } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { menuItems } from "@/db/schema";
import { ensureSeeded } from "@/lib/seed-data";
import { roundMoney } from "@/lib/format";

export const dynamic = "force-dynamic";

const createMenuItemSchema = z.object({
  name: z.string().min(1, "Dish name is required").max(120),
  category: z.string().min(1, "Category is required").max(60),
  price: z.coerce.number().positive("Price must be greater than 0"),
  description: z.string().max(300).optional().default(""),
  imageUrl: z.string().max(500).optional().default(""),
  isVeg: z.boolean().optional().default(true),
  isHidden: z.boolean().optional().default(false),
});

export async function GET() {
  try {
    await ensureSeeded();
    const items = await db
      .select()
      .from(menuItems)
      .orderBy(asc(menuItems.sortOrder), asc(menuItems.id));

    return NextResponse.json({
      items: items.map((item) => ({
        ...item,
        createdAt: item.createdAt.toISOString(),
        updatedAt: item.updatedAt.toISOString(),
      })),
    });
  } catch (error) {
    console.error("GET /api/menu error:", error);
    return NextResponse.json(
      { error: "Failed to load menu items" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    await ensureSeeded();
    const body = await request.json();
    const parsed = createMenuItemSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid dish details" },
        { status: 400 }
      );
    }

    const defaultImgByCategory: Record<string, string> = {
      "Fast Food": "/images/burger.jpg",
      Drinks: "/images/coffee.jpg",
      "Main Course": "/images/biryani.jpg",
      Desserts: "/images/dessert.jpg",
    };

    const imageUrl =
      parsed.data.imageUrl.trim() ||
      defaultImgByCategory[parsed.data.category] ||
      "/images/burger.jpg";

    const [created] = await db
      .insert(menuItems)
      .values({
        name: parsed.data.name.trim(),
        category: parsed.data.category.trim(),
        price: roundMoney(parsed.data.price),
        description: parsed.data.description.trim(),
        imageUrl,
        isVeg: parsed.data.isVeg,
        isHidden: parsed.data.isHidden,
        sortOrder: 100,
      })
      .returning();

    return NextResponse.json(
      {
        item: {
          ...created,
          createdAt: created.createdAt.toISOString(),
          updatedAt: created.updatedAt.toISOString(),
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/menu error:", error);
    return NextResponse.json(
      { error: "Failed to create menu item" },
      { status: 500 }
    );
  }
}
