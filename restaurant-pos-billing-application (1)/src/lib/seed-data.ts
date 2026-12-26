import { count } from "drizzle-orm";
import { db } from "@/db";
import { menuItems, orders, users, type OrderLineItem } from "@/db/schema";
import { hashPassword } from "./auth";
import { roundMoney } from "./format";

let seedPromise: Promise<void> | null = null;

export const INITIAL_MENU_SEED = [
  // Fast Food
  {
    name: "Crispy Paneer Burger",
    category: "Fast Food",
    price: 149,
    description: "Herb-crusted paneer patty, smoked chipotle mayo & toasted brioche bun",
    imageUrl: "/images/burger.jpg",
    isVeg: true,
    sortOrder: 1,
  },
  {
    name: "Chicken Smash Burger",
    category: "Fast Food",
    price: 179,
    description: "Double-seared minced chicken patty, melted cheddar & pickled jalapenos",
    imageUrl: "/images/burger.jpg",
    isVeg: false,
    sortOrder: 2,
  },
  {
    name: "Margherita Pizza (9\")",
    category: "Fast Food",
    price: 249,
    description: "San Marzano tomato base, buffalo mozzarella & fresh basil leaves",
    imageUrl: "/images/pizza.jpg",
    isVeg: true,
    sortOrder: 3,
  },
  {
    name: "Peri-Peri Paneer Pizza",
    category: "Fast Food",
    price: 299,
    description: "Spiced paneer cubes, roasted bell peppers, red paprika & mozzarella",
    imageUrl: "/images/pizza.jpg",
    isVeg: true,
    sortOrder: 4,
  },
  {
    name: "Grilled Club Sandwich",
    category: "Fast Food",
    price: 135,
    description: "Triple-decker toasted sourdough with mint chutney, veggies & cheese",
    imageUrl: "/images/sandwich.jpg",
    isVeg: true,
    sortOrder: 5,
  },
  {
    name: "Masala Cheese Fries",
    category: "Fast Food",
    price: 119,
    description: "Crisp skin-on fries tossed in chaat spice & warm cheddar drizzle",
    imageUrl: "/images/burger.jpg",
    isVeg: true,
    sortOrder: 6,
  },
  // Drinks
  {
    name: "Signature Cold Coffee",
    category: "Drinks",
    price: 129,
    description: "Double-shot espresso blended with chilled cream & cocoa dust",
    imageUrl: "/images/coffee.jpg",
    isVeg: true,
    sortOrder: 7,
  },
  {
    name: "Hazelnut Iced Latte",
    category: "Drinks",
    price: 159,
    description: "Velvety milk over ice with single-origin roast & roasted hazelnut",
    imageUrl: "/images/coffee.jpg",
    isVeg: true,
    sortOrder: 8,
  },
  {
    name: "Artisanal Cappuccino",
    category: "Drinks",
    price: 119,
    description: "Rich espresso topped with silky micro-foam rosetta art",
    imageUrl: "/images/coffee.jpg",
    isVeg: true,
    sortOrder: 9,
  },
  {
    name: "Fresh Mint Mojito",
    category: "Drinks",
    price: 99,
    description: "Crushed garden mint, fresh lime juice, cane syrup & sparkling soda",
    imageUrl: "/images/coffee.jpg",
    isVeg: true,
    sortOrder: 10,
  },
  {
    name: "Masala Kulhad Chai",
    category: "Drinks",
    price: 60,
    description: "Slow-brewed Assam tea with ginger, green cardamom & clove",
    imageUrl: "/images/coffee.jpg",
    isVeg: true,
    sortOrder: 11,
  },
  {
    name: "Chilled Coke (330ml)",
    category: "Drinks",
    price: 65,
    description: "Ice-cold classic sparkling cola served with lemon wedge",
    imageUrl: "/images/coffee.jpg",
    isVeg: true,
    sortOrder: 12,
  },
  // Main Course
  {
    name: "Hyderabadi Paneer Biryani",
    category: "Main Course",
    price: 289,
    description: "Saffron basmati rice slow-cooked on dum with spiced paneer & raita",
    imageUrl: "/images/biryani.jpg",
    isVeg: true,
    sortOrder: 13,
  },
  {
    name: "Dum Chicken Biryani",
    category: "Main Course",
    price: 329,
    description: "Aromatic long-grain basmati, tender spiced chicken & caramelized onion",
    imageUrl: "/images/biryani.jpg",
    isVeg: false,
    sortOrder: 14,
  },
  {
    name: "Paneer Butter Masala Bowl",
    category: "Main Course",
    price: 265,
    description: "Creamy tomato makhani gravy served with jeera rice & pickled onions",
    imageUrl: "/images/biryani.jpg",
    isVeg: true,
    sortOrder: 15,
  },
  {
    name: "Garlic Naan Dal Combo",
    category: "Main Course",
    price: 225,
    description: "Overnight-simmered Dal Makhani paired with 2 butter garlic naans",
    imageUrl: "/images/biryani.jpg",
    isVeg: true,
    sortOrder: 16,
  },
  // Desserts
  {
    name: "Chocolate Walnut Brownie",
    category: "Desserts",
    price: 175,
    description: "Warm Belgian dark chocolate fudge brownie with vanilla gelato scoop",
    imageUrl: "/images/dessert.jpg",
    isVeg: true,
    sortOrder: 17,
  },
  {
    name: "Classic Tiramisu Cup",
    category: "Desserts",
    price: 195,
    description: "Espresso-soaked savoiardi layered with whipped mascarpone cream",
    imageUrl: "/images/dessert.jpg",
    isVeg: true,
    sortOrder: 18,
  },
];

async function runSeed(): Promise<void> {
  // 1. Ensure default staff accounts exist
  const [{ value: userCount }] = await db.select({ value: count() }).from(users);
  let managerId: number | null = null;

  if (userCount === 0) {
    const managerHash = await hashPassword("admin123");
    const cashierHash = await hashPassword("cashier123");

    const insertedUsers = await db
      .insert(users)
      .values([
        {
          name: "Aarav Sharma",
          email: "manager@cafeflow.in",
          passwordHash: managerHash,
          pin: "1234",
          role: "manager",
        },
        {
          name: "Priya Nair",
          email: "cashier@cafeflow.in",
          passwordHash: cashierHash,
          pin: "2580",
          role: "cashier",
        },
      ])
      .returning();

    managerId = insertedUsers[0]?.id ?? null;
  } else {
    const firstUser = await db.query.users.findFirst();
    managerId = firstUser?.id ?? null;
  }

  // 2. Ensure menu items exist
  const [{ value: menuCount }] = await db.select({ value: count() }).from(menuItems);
  let seededMenu = await db.select().from(menuItems);

  if (menuCount === 0) {
    seededMenu = await db
      .insert(menuItems)
      .values(INITIAL_MENU_SEED)
      .returning();
  }

  // 3. Ensure sample orders exist so Order History & Reports shine immediately
  const [{ value: orderCount }] = await db.select({ value: count() }).from(orders);
  if (orderCount === 0 && seededMenu.length >= 10) {
    const findItem = (name: string) =>
      seededMenu.find((m) => m.name === name) ?? seededMenu[0];

    const buildOrder = (
      orderNumber: string,
      hoursAgo: number,
      picks: Array<{ name: string; qty: number }>,
      paymentMode: "CASH" | "ONLINE",
      amountPaidOverride: number | null,
      taxPercent = 5,
      discountValue = 0,
      status: "COMPLETED" | "EDITED" | "VOIDED" = "COMPLETED",
      cashierName = "Aarav Sharma",
      note = ""
    ) => {
      const items: OrderLineItem[] = picks.map((p) => {
        const m = findItem(p.name);
        return {
          menuItemId: m.id,
          name: m.name,
          category: m.category,
          unitPrice: m.price,
          quantity: p.qty,
          lineTotal: roundMoney(m.price * p.qty),
        };
      });
      const subtotal = roundMoney(items.reduce((s, i) => s + i.lineTotal, 0));
      const discountAmount = roundMoney(Math.min(subtotal, discountValue));
      const taxable = roundMoney(subtotal - discountAmount);
      const taxAmount = roundMoney((taxable * taxPercent) / 100);
      const totalAmount = roundMoney(taxable + taxAmount);
      const amountPaid =
        amountPaidOverride !== null ? amountPaidOverride : totalAmount;
      const changeReturned = roundMoney(Math.max(0, amountPaid - totalAmount));
      const createdAt = new Date(Date.now() - hoursAgo * 60 * 60 * 1000);

      const auditLog: Array<{
        timestamp: string;
        actor: string;
        action: "CREATED" | "EDITED" | "VOIDED" | "RESTORED";
        note: string;
      }> = [
        {
          timestamp: createdAt.toISOString(),
          actor: cashierName,
          action: "CREATED",
          note: `Order settled via ${paymentMode === "CASH" ? "Cash" : "Online / UPI"}`,
        },
      ];

      if (status === "EDITED") {
        auditLog.push({
          timestamp: new Date(createdAt.getTime() + 5 * 60 * 1000).toISOString(),
          actor: cashierName,
          action: "EDITED",
          note: note || "Adjusted quantity per customer request",
        });
      } else if (status === "VOIDED") {
        auditLog.push({
          timestamp: new Date(createdAt.getTime() + 3 * 60 * 1000).toISOString(),
          actor: cashierName,
          action: "VOIDED",
          note: note || "Duplicate bill voided by cashier",
        });
      }

      return {
        orderNumber,
        items,
        subtotal,
        taxPercent,
        taxAmount,
        discountType: "flat",
        discountValue,
        discountAmount,
        totalAmount,
        paymentMode,
        amountPaid,
        changeReturned,
        status,
        notes: note,
        auditLog,
        cashierId: managerId,
        cashierName,
        createdAt,
        updatedAt: createdAt,
      };
    };

    const sampleOrders = [
      buildOrder(
        "CF-2026-1008",
        0.5,
        [
          { name: "Crispy Paneer Burger", qty: 2 },
          { name: "Signature Cold Coffee", qty: 2 },
        ],
        "CASH",
        600,
        5,
        0,
        "COMPLETED",
        "Aarav Sharma",
        "Table 4 — Express Counter"
      ),
      buildOrder(
        "CF-2026-1007",
        1.4,
        [
          { name: "Margherita Pizza (9\")", qty: 1 },
          { name: "Fresh Mint Mojito", qty: 2 },
          { name: "Chocolate Walnut Brownie", qty: 1 },
        ],
        "ONLINE",
        null,
        5,
        20,
        "COMPLETED",
        "Priya Nair",
        "UPI Ref #8931"
      ),
      buildOrder(
        "CF-2026-1006",
        2.6,
        [
          { name: "Dum Chicken Biryani", qty: 2 },
          { name: "Chilled Coke (330ml)", qty: 2 },
        ],
        "CASH",
        1000,
        5,
        0,
        "EDITED",
        "Aarav Sharma",
        "Added extra Coke after billing"
      ),
      buildOrder(
        "CF-2026-1005",
        3.8,
        [
          { name: "Grilled Club Sandwich", qty: 1 },
          { name: "Masala Kulhad Chai", qty: 2 },
        ],
        "ONLINE",
        null,
        5,
        0,
        "COMPLETED",
        "Priya Nair",
        "Takeaway parcel"
      ),
      buildOrder(
        "CF-2026-1004",
        5.1,
        [
          { name: "Hazelnut Iced Latte", qty: 1 },
          { name: "Masala Cheese Fries", qty: 1 },
        ],
        "CASH",
        300,
        5,
        0,
        "VOIDED",
        "Priya Nair",
        "Customer cancelled before preparation"
      ),
      buildOrder(
        "CF-2026-1003",
        26, // Yesterday
        [
          { name: "Hyderabadi Paneer Biryani", qty: 2 },
          { name: "Paneer Butter Masala Bowl", qty: 1 },
          { name: "Artisanal Cappuccino", qty: 2 },
        ],
        "ONLINE",
        null,
        5,
        50,
        "COMPLETED",
        "Aarav Sharma",
        "Group lunch order"
      ),
      buildOrder(
        "CF-2026-1002",
        28.5, // Yesterday
        [
          { name: "Peri-Peri Paneer Pizza", qty: 1 },
          { name: "Chicken Smash Burger", qty: 1 },
          { name: "Classic Tiramisu Cup", qty: 1 },
        ],
        "CASH",
        800,
        5,
        0,
        "COMPLETED",
        "Priya Nair",
        "Counter dine-in"
      ),
      buildOrder(
        "CF-2026-1001",
        74, // 3 days ago (This Week)
        [
          { name: "Garlic Naan Dal Combo", qty: 2 },
          { name: "Masala Kulhad Chai", qty: 3 },
        ],
        "CASH",
        700,
        5,
        0,
        "COMPLETED",
        "Aarav Sharma",
        "Evening rush"
      ),
    ];

    await db.insert(orders).values(sampleOrders);
  }
}

export async function ensureSeeded(): Promise<void> {
  if (!seedPromise) {
    seedPromise = runSeed().catch((err) => {
      seedPromise = null;
      throw err;
    });
  }
  await seedPromise;
}
