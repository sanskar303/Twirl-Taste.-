import { NextResponse } from "next/server";
import { desc } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { orders, type OrderAuditEntry, type OrderLineItem } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { calculateBill, generateOrderNumber, roundMoney } from "@/lib/format";
import { ensureSeeded } from "@/lib/seed-data";

export const dynamic = "force-dynamic";

const lineItemSchema = z.object({
  menuItemId: z.number().int(),
  name: z.string().min(1),
  category: z.string().min(1),
  unitPrice: z.number().nonnegative(),
  quantity: z.number().int().positive(),
});

const createOrderSchema = z.object({
  orderNumber: z.string().min(3).max(40).optional(),
  items: z.array(lineItemSchema).min(1, "Order must contain at least one item"),
  taxPercent: z.coerce.number().min(0).max(100).default(5),
  discountType: z.enum(["flat", "percent"]).default("flat"),
  discountValue: z.coerce.number().min(0).default(0),
  paymentMode: z.enum(["CASH", "ONLINE"]).default("CASH"),
  amountPaid: z.coerce.number().min(0),
  notes: z.string().max(400).optional().default(""),
  createdAt: z.string().optional(),
});

export async function GET() {
  try {
    await ensureSeeded();
    const rows = await db
      .select()
      .from(orders)
      .orderBy(desc(orders.createdAt), desc(orders.id));

    return NextResponse.json({
      orders: rows.map((row) => ({
        ...row,
        discountType: row.discountType === "percent" ? "percent" : "flat",
        paymentMode: row.paymentMode === "ONLINE" ? "ONLINE" : "CASH",
        status:
          row.status === "VOIDED"
            ? "VOIDED"
            : row.status === "EDITED"
            ? "EDITED"
            : "COMPLETED",
        createdAt: row.createdAt.toISOString(),
        updatedAt: row.updatedAt.toISOString(),
      })),
    });
  } catch (error) {
    console.error("GET /api/orders error:", error);
    return NextResponse.json(
      { error: "Failed to load orders" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    await ensureSeeded();
    const body = await request.json();
    const parsed = createOrderSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid order payload" },
        { status: 400 }
      );
    }

    const currentUser = await getCurrentUser();
    const lineItems: OrderLineItem[] = parsed.data.items.map((item) => ({
      menuItemId: item.menuItemId,
      name: item.name,
      category: item.category,
      unitPrice: roundMoney(item.unitPrice),
      quantity: item.quantity,
      lineTotal: roundMoney(item.unitPrice * item.quantity),
    }));

    const bill = calculateBill({
      items: lineItems,
      taxPercent: parsed.data.taxPercent,
      discountType: parsed.data.discountType,
      discountValue: parsed.data.discountValue,
      amountPaid: parsed.data.amountPaid,
    });

    if (parsed.data.amountPaid + 0.01 < bill.totalAmount) {
      return NextResponse.json(
        {
          error: `Amount paid (₹${parsed.data.amountPaid}) is less than total bill (₹${bill.totalAmount}).`,
        },
        { status: 400 }
      );
    }

    const createdDate = parsed.data.createdAt
      ? new Date(parsed.data.createdAt)
      : new Date();
    const safeCreatedAt = Number.isNaN(createdDate.getTime())
      ? new Date()
      : createdDate;

    const orderNumber = parsed.data.orderNumber?.trim() || generateOrderNumber(safeCreatedAt);
    const cashierName = currentUser?.name ?? "Counter Staff";

    const initialAudit: OrderAuditEntry[] = [
      {
        timestamp: safeCreatedAt.toISOString(),
        actor: cashierName,
        action: "CREATED",
        note: `Order confirmed via ${parsed.data.paymentMode === "CASH" ? "Cash" : "Online / UPI"} (Paid ₹${roundMoney(parsed.data.amountPaid)}, Change ₹${bill.changeToReturn})`,
      },
    ];

    const [created] = await db
      .insert(orders)
      .values({
        orderNumber,
        items: lineItems,
        subtotal: bill.subtotal,
        taxPercent: parsed.data.taxPercent,
        taxAmount: bill.taxAmount,
        discountType: parsed.data.discountType,
        discountValue: parsed.data.discountValue,
        discountAmount: bill.discountAmount,
        totalAmount: bill.totalAmount,
        paymentMode: parsed.data.paymentMode,
        amountPaid: roundMoney(parsed.data.amountPaid),
        changeReturned: bill.changeToReturn,
        status: "COMPLETED",
        notes: parsed.data.notes.trim(),
        auditLog: initialAudit,
        cashierId: currentUser?.id ?? null,
        cashierName,
        createdAt: safeCreatedAt,
        updatedAt: safeCreatedAt,
      })
      .returning();

    return NextResponse.json(
      {
        order: {
          ...created,
          discountType: created.discountType === "percent" ? "percent" : "flat",
          paymentMode: created.paymentMode === "ONLINE" ? "ONLINE" : "CASH",
          status:
            created.status === "VOIDED"
              ? "VOIDED"
              : created.status === "EDITED"
              ? "EDITED"
              : "COMPLETED",
          createdAt: created.createdAt.toISOString(),
          updatedAt: created.updatedAt.toISOString(),
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/orders error:", error);
    return NextResponse.json(
      { error: "Failed to save order" },
      { status: 500 }
    );
  }
}
