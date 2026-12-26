import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { orders, type OrderAuditEntry, type OrderLineItem } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { calculateBill, roundMoney } from "@/lib/format";

export const dynamic = "force-dynamic";

const lineItemSchema = z.object({
  menuItemId: z.number().int(),
  name: z.string().min(1),
  category: z.string().min(1),
  unitPrice: z.number().nonnegative(),
  quantity: z.number().int().positive(),
});

const patchOrderSchema = z.object({
  items: z.array(lineItemSchema).min(1).optional(),
  taxPercent: z.coerce.number().min(0).max(100).optional(),
  discountType: z.enum(["flat", "percent"]).optional(),
  discountValue: z.coerce.number().min(0).optional(),
  paymentMode: z.enum(["CASH", "ONLINE"]).optional(),
  amountPaid: z.coerce.number().min(0).optional(),
  status: z.enum(["COMPLETED", "EDITED", "VOIDED"]).optional(),
  notes: z.string().max(400).optional(),
  auditNote: z.string().max(300).optional(),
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
      return NextResponse.json({ error: "Invalid order ID" }, { status: 400 });
    }

    const found = await db
      .select()
      .from(orders)
      .where(eq(orders.id, id))
      .limit(1);

    const row = found[0];
    if (!row) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    return NextResponse.json({
      order: {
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
      },
    });
  } catch (error) {
    console.error("GET /api/orders/[id] error:", error);
    return NextResponse.json({ error: "Failed to load order" }, { status: 500 });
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
      return NextResponse.json({ error: "Invalid order ID" }, { status: 400 });
    }

    const existingRows = await db
      .select()
      .from(orders)
      .where(eq(orders.id, id))
      .limit(1);
    const existing = existingRows[0];

    if (!existing) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    const body = await request.json();
    const parsed = patchOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid order update" },
        { status: 400 }
      );
    }

    const currentUser = await getCurrentUser();
    const actor = currentUser?.name ?? existing.cashierName ?? "Counter Staff";

    const nextItems: OrderLineItem[] = parsed.data.items
      ? parsed.data.items.map((item) => ({
          menuItemId: item.menuItemId,
          name: item.name,
          category: item.category,
          unitPrice: roundMoney(item.unitPrice),
          quantity: item.quantity,
          lineTotal: roundMoney(item.unitPrice * item.quantity),
        }))
      : existing.items;

    const nextTaxPercent = parsed.data.taxPercent ?? existing.taxPercent;
    const nextDiscountType =
      parsed.data.discountType ??
      (existing.discountType === "percent" ? "percent" : "flat");
    const nextDiscountValue = parsed.data.discountValue ?? existing.discountValue;
    const nextPaymentMode =
      parsed.data.paymentMode ??
      (existing.paymentMode === "ONLINE" ? "ONLINE" : "CASH");

    const prelimBill = calculateBill({
      items: nextItems,
      taxPercent: nextTaxPercent,
      discountType: nextDiscountType,
      discountValue: nextDiscountValue,
      amountPaid: parsed.data.amountPaid ?? existing.amountPaid,
    });

    const nextAmountPaid =
      parsed.data.amountPaid !== undefined
        ? roundMoney(parsed.data.amountPaid)
        : nextPaymentMode === "ONLINE"
        ? prelimBill.totalAmount
        : existing.amountPaid;

    const finalBill = calculateBill({
      items: nextItems,
      taxPercent: nextTaxPercent,
      discountType: nextDiscountType,
      discountValue: nextDiscountValue,
      amountPaid: nextAmountPaid,
    });

    let nextStatus = parsed.data.status ?? existing.status;
    let action: OrderAuditEntry["action"] = "EDITED";

    if (parsed.data.status === "VOIDED" && existing.status !== "VOIDED") {
      nextStatus = "VOIDED";
      action = "VOIDED";
    } else if (existing.status === "VOIDED" && parsed.data.status === "COMPLETED") {
      nextStatus = "COMPLETED";
      action = "RESTORED";
    } else if (nextStatus !== "VOIDED") {
      nextStatus = "EDITED";
      action = "EDITED";
    }

    const now = new Date();
    const auditNote =
      parsed.data.auditNote?.trim() ||
      (action === "VOIDED"
        ? "Order voided by cashier"
        : action === "RESTORED"
        ? "Order restored from voided state"
        : `Updated order (${nextPaymentMode}, Total ₹${finalBill.totalAmount}, Paid ₹${nextAmountPaid})`);

    const nextAuditLog: OrderAuditEntry[] = [
      ...(Array.isArray(existing.auditLog) ? existing.auditLog : []),
      {
        timestamp: now.toISOString(),
        actor,
        action,
        note: auditNote,
      },
    ];

    const [updated] = await db
      .update(orders)
      .set({
        items: nextItems,
        subtotal: finalBill.subtotal,
        taxPercent: nextTaxPercent,
        taxAmount: finalBill.taxAmount,
        discountType: nextDiscountType,
        discountValue: nextDiscountValue,
        discountAmount: finalBill.discountAmount,
        totalAmount: finalBill.totalAmount,
        paymentMode: nextPaymentMode,
        amountPaid: nextAmountPaid,
        changeReturned: finalBill.changeToReturn,
        status: nextStatus,
        notes: parsed.data.notes !== undefined ? parsed.data.notes.trim() : existing.notes,
        auditLog: nextAuditLog,
        updatedAt: now,
      })
      .where(eq(orders.id, id))
      .returning();

    return NextResponse.json({
      order: {
        ...updated,
        discountType: updated.discountType === "percent" ? "percent" : "flat",
        paymentMode: updated.paymentMode === "ONLINE" ? "ONLINE" : "CASH",
        status:
          updated.status === "VOIDED"
            ? "VOIDED"
            : updated.status === "EDITED"
            ? "EDITED"
            : "COMPLETED",
        createdAt: updated.createdAt.toISOString(),
        updatedAt: updated.updatedAt.toISOString(),
      },
    });
  } catch (error) {
    console.error("PATCH /api/orders/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to update order" },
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
      return NextResponse.json({ error: "Invalid order ID" }, { status: 400 });
    }

    const deleted = await db
      .delete(orders)
      .where(eq(orders.id, id))
      .returning();

    if (deleted.length === 0) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    return NextResponse.json({ ok: true, id });
  } catch (error) {
    console.error("DELETE /api/orders/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to delete order" },
      { status: 500 }
    );
  }
}
