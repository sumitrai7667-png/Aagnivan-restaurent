import { z } from "zod";

export const phoneSchema = z
  .string()
  .transform((v) => v.replace(/\D/g, "").slice(-10))
  .refine((v) => /^[6-9]\d{9}$/.test(v), { message: "Enter a valid 10-digit Indian mobile number" });

export const emailSchema = z.string().trim().email("Enter a valid e-mail address").max(160);

export const cartLineSchema = z.object({
  menuItemId: z.string().min(10).max(60),
  quantity: z.coerce.number().int().min(1).max(30),
  modifierOptionIds: z.array(z.string().min(10).max(60)).max(20).optional(),
  notes: z.string().max(300).optional(),
});

export const createOrderSchema = z.object({
  cart: z.array(cartLineSchema).min(1, "Your cart is empty").max(50),
  fulfilment: z.enum(["delivery", "pickup", "dinein"]),
  customer: z.object({
    name: z.string().trim().min(2, "Enter the customer name").max(120),
    phone: phoneSchema,
    email: z.union([emailSchema, z.literal("")]).optional(),
  }),
  address: z
    .object({
      line1: z.string().trim().min(5, "Enter the delivery address").max(200),
      line2: z.string().trim().max(200).optional(),
      city: z.string().trim().min(2, "Enter the city").max(80),
      pincode: z.string().trim().regex(/^\d{6}$/, "Enter a 6-digit PIN code"),
      landmark: z.string().trim().max(120).optional(),
    })
    .optional(),
  tableToken: z.string().min(10).max(80).optional(),
  pickupSlot: z.string().max(20).optional(),
  paymentMethod: z.enum(["razorpay", "cod", "pay_at_restaurant", "pay_at_pickup"]),
  couponCode: z.string().trim().max(32).optional(),
  notes: z.string().max(500).optional(),
});

export const reservationSchema = z.object({
  customerName: z.string().trim().min(2, "Enter the guest name").max(120),
  phone: phoneSchema,
  email: z.union([emailSchema, z.literal("")]).optional(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a date"),
  time: z.string().regex(/^\d{2}:\d{2}$/, "Choose a time"),
  guests: z.coerce.number().int().min(1).max(60),
  specialRequests: z.string().max(500).optional(),
});

export const registerSchema = z.object({
  fullName: z.string().trim().min(2, "Enter your name").max(120),
  email: emailSchema,
  phone: phoneSchema,
  password: z.string().min(10, "Use at least 10 characters").max(200),
});

export const loginSchema = z.object({
  email: z.string().trim().min(3).max(160),
  password: z.string().min(1).max(200),
});

export const addressSchema = z.object({
  label: z.string().trim().max(40).optional(),
  recipientName: z.string().trim().min(2, "Enter the recipient name").max(120),
  phone: phoneSchema,
  line1: z.string().trim().min(5, "Enter the address").max(200),
  line2: z.string().trim().max(200).optional(),
  city: z.string().trim().min(2, "Enter the city").max(80),
  pincode: z.string().trim().regex(/^\d{6}$/, "Enter a 6-digit PIN code"),
  isDefault: z.boolean().optional(),
});

export const menuItemSchema = z.object({
  nameEn: z.string().trim().min(2, "Enter the dish name").max(120),
  nameHi: z.string().trim().max(120).optional(),
  descriptionEn: z.string().trim().max(600).optional(),
  descriptionHi: z.string().trim().max(600).optional(),
  categoryId: z.string().min(10),
  priceRupees: z.coerce.number().min(0, "Enter a price").max(100000),
  foodType: z.enum(["veg", "non_veg", "egg"]),
  imageUrl: z.string().trim().max(500).optional(),
  prepTimeMinutes: z.coerce.number().int().min(0).max(240).optional(),
  spiceLevel: z.coerce.number().int().min(0).max(3).optional(),
  isAvailable: z.boolean().optional(),
  isFeatured: z.boolean().optional(),
  isCombo: z.boolean().optional(),
});

export const couponSchema = z.object({
  code: z.string().trim().min(3, "Enter a code").max(32).transform((v) => v.toUpperCase()),
  descriptionEn: z.string().trim().max(200).optional(),
  descriptionHi: z.string().trim().max(200).optional(),
  discountType: z.enum(["percent", "fixed"]),
  discountValue: z.coerce.number().min(1),
  minOrderRupees: z.coerce.number().min(0).optional(),
  maxDiscountRupees: z.coerce.number().min(0).optional(),
  startsAt: z.string().optional(),
  expiresAt: z.string().optional(),
  usageLimit: z.coerce.number().int().min(1).optional(),
  usageLimitPerPhone: z.coerce.number().int().min(1).optional(),
  appliesTo: z.enum(["all", "delivery", "pickup", "dinein"]).optional(),
  isActive: z.boolean().optional(),
});

export const tableSchema = z.object({
  label: z.string().trim().min(1, "Enter a table label").max(20),
  seats: z.coerce.number().int().min(1, "At least 1 seat").max(40),
  zone: z.string().trim().max(60).optional(),
  isActive: z.boolean().optional(),
});

export const deliveryZoneSchema = z.object({
  name: z.string().trim().min(2, "Enter a zone name").max(80),
  pincodePrefix: z.string().trim().max(6).regex(/^\d{0,6}$/, "Digits only").optional(),
  chargeRupees: z.coerce.number().min(0).max(5000),
  minOrderRupees: z.coerce.number().min(0).max(100000).optional(),
  etaMinutes: z.coerce.number().int().min(5).max(240).optional(),
  isActive: z.boolean().optional(),
});

export const statusUpdateSchema = z.object({
  status: z.enum([
    "pending",
    "confirmed",
    "accepted",
    "preparing",
    "ready",
    "out_for_delivery",
    "completed",
    "cancelled",
    "refund_requested",
    "refunded",
  ]),
  note: z.string().max(300).optional(),
});

export const staffCreateSchema = z.object({
  fullName: z.string().trim().min(2, "Enter the name").max(120),
  email: emailSchema,
  password: z.string().min(10, "Use at least 10 characters").max(200),
  role: z.enum(["owner", "manager", "front_desk", "kitchen", "delivery"]),
});

export const settingsSchema = z.record(z.string(), z.union([z.string(), z.number(), z.boolean(), z.null()]));
