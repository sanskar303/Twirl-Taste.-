import {
  pgTable,
  serial,
  text,
  integer,
  doublePrecision,
  boolean,
  timestamp,
  jsonb,
} from "drizzle-orm/pg-core";

export interface OrderLineItem {
  menuItemId: number;
  name: string;
  category: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface OrderAuditEntry {
  timestamp: string;
  actor: string;
  action: "CREATED" | "EDITED" | "VOIDED" | "RESTORED";
  note: string;
}

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  pin: text("pin").notNull().default("1234"),
  role: text("role").notNull().default("cashier"), // "manager" | "cashier"
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const sessions = pgTable("sessions", {
  id: text("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const menuItems = pgTable("menu_items", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  category: text("category").notNull(), // "Fast Food" | "Drinks" | "Main Course" | "Desserts"
  price: doublePrecision("price").notNull(),
  description: text("description").notNull().default(""),
  imageUrl: text("image_url").notNull().default(""),
  isVeg: boolean("is_veg").notNull().default(true),
  isHidden: boolean("is_hidden").notNull().default(false),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const orders = pgTable("orders", {
  id: serial("id").primaryKey(),
  orderNumber: text("order_number").notNull().unique(),
  items: jsonb("items").$type<OrderLineItem[]>().notNull(),
  subtotal: doublePrecision("subtotal").notNull(),
  taxPercent: doublePrecision("tax_percent").notNull().default(5),
  taxAmount: doublePrecision("tax_amount").notNull().default(0),
  discountType: text("discount_type").notNull().default("flat"), // "flat" | "percent"
  discountValue: doublePrecision("discount_value").notNull().default(0),
  discountAmount: doublePrecision("discount_amount").notNull().default(0),
  totalAmount: doublePrecision("total_amount").notNull(),
  paymentMode: text("payment_mode").notNull().default("CASH"), // "CASH" | "ONLINE"
  amountPaid: doublePrecision("amount_paid").notNull(),
  changeReturned: doublePrecision("change_returned").notNull().default(0),
  status: text("status").notNull().default("COMPLETED"), // "COMPLETED" | "EDITED" | "VOIDED"
  notes: text("notes").notNull().default(""),
  auditLog: jsonb("audit_log").$type<OrderAuditEntry[]>().notNull().default([]),
  cashierId: integer("cashier_id").references(() => users.id, {
    onDelete: "set null",
  }),
  cashierName: text("cashier_name").notNull().default("Counter Staff"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export type UserRecord = typeof users.$inferSelect;
export type MenuItemRecord = typeof menuItems.$inferSelect;
export type OrderRecord = typeof orders.$inferSelect;
