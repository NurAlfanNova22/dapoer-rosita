import crypto from "crypto";
import { getSupabaseAdmin } from "./supabase";
import { INITIAL_CATEGORIES, INITIAL_SETTINGS, hashPassword } from "./seed";
import type {
  AdminCredentials,
  Category,
  FinanceEntry,
  FinancePaymentMethod,
  FinanceType,
  MenuItem,
  PublicStoreData,
  StoreSettings,
} from "@/types/menu";

interface SettingsRow {
  id: number;
  store_name: string;
  tagline: string;
  whatsapp_number: string;
  maps_url: string;
  address: string;
  open_hours: string;
  delivery_fee_text: string;
  is_open: boolean;
}

interface CategoryRow {
  id: string;
  name: string;
  subtitle: string;
  sort_order: number;
}

interface MenuRow {
  id: string;
  category_id: string;
  name: string;
  description: string;
  price: number;
  image_url: string | null;
  variant_label: string;
  variants: unknown;
  is_available: boolean;
  is_featured: boolean;
  sort_order: number;
}

interface FinanceRow {
  id: string;
  entry_date: string;
  type: string;
  category: string;
  payment_method: string;
  amount: number;
  description: string;
  created_at: string;
}

function mapSettings(row: SettingsRow): StoreSettings {
  return {
    storeName: row.store_name,
    tagline: row.tagline || "",
    whatsappNumber: row.whatsapp_number,
    mapsUrl: row.maps_url || "",
    address: row.address || "",
    openHours: row.open_hours || "",
    deliveryFeeText: row.delivery_fee_text || "",
    isOpen: Boolean(row.is_open),
  };
}

function mapCategory(row: CategoryRow): Category {
  return {
    id: row.id,
    name: row.name,
    subtitle: row.subtitle || "",
    sortOrder: Number(row.sort_order),
  };
}

function mapMenu(row: MenuRow): MenuItem {
  let variants: string[] = [];
  if (Array.isArray(row.variants)) {
    variants = row.variants.map((v) => String(v)).filter(Boolean);
  } else if (typeof row.variants === "string") {
    try {
      const parsed = JSON.parse(row.variants);
      if (Array.isArray(parsed)) {
        variants = parsed.map((v) => String(v)).filter(Boolean);
      }
    } catch {
      variants = [];
    }
  }

  return {
    id: row.id,
    categoryId: row.category_id,
    name: row.name,
    description: row.description || "",
    price: Number(row.price),
    imageUrl: row.image_url || null,
    variantLabel: row.variant_label || "",
    variants,
    isAvailable: Boolean(row.is_available),
    isFeatured: Boolean(row.is_featured),
    sortOrder: Number(row.sort_order),
  };
}

function mapFinanceEntry(row: FinanceRow): FinanceEntry {
  const type: FinanceType = row.type === "expense" ? "expense" : "income";
  const paymentMethod: FinancePaymentMethod =
    row.payment_method === "QRIS" || row.payment_method === "Transfer"
      ? row.payment_method
      : "Cash";

  return {
    id: row.id,
    entryDate: String(row.entry_date).slice(0, 10),
    type,
    category: row.category,
    paymentMethod,
    amount: Number(row.amount),
    description: row.description || "",
    createdAt: row.created_at,
  };
}

async function ensureDefaultAdmin(): Promise<void> {
  const supabase = getSupabaseAdmin();
  const { count, error } = await supabase
    .from("admins")
    .select("id", { count: "exact", head: true });

  if (error) throw new Error(`Supabase admins error: ${error.message}`);
  if ((count ?? 0) > 0) return;

  const username = (process.env.ADMIN_DEFAULT_USERNAME || "admin").trim();
  const password = process.env.ADMIN_DEFAULT_PASSWORD || "rosita123";
  const salt = crypto.randomBytes(16).toString("hex");
  const passwordHash = hashPassword(password, salt);

  const { error: insertErr } = await supabase.from("admins").upsert(
    {
      username,
      password_hash: passwordHash,
      salt,
    },
    { onConflict: "username", ignoreDuplicates: true }
  );
  if (insertErr) throw new Error(`Failed seeding admin: ${insertErr.message}`);
}

async function ensureDefaultSettingsAndCategories(): Promise<void> {
  const supabase = getSupabaseAdmin();

  const { data: existingSettings, error: settingsErr } = await supabase
    .from("settings")
    .select("id")
    .eq("id", 1)
    .maybeSingle();

  if (settingsErr) throw new Error(`Supabase settings error: ${settingsErr.message}`);

  if (!existingSettings) {
    await supabase.from("settings").insert({
      id: 1,
      store_name: INITIAL_SETTINGS.storeName,
      tagline: INITIAL_SETTINGS.tagline,
      whatsapp_number: INITIAL_SETTINGS.whatsappNumber,
      maps_url: INITIAL_SETTINGS.mapsUrl,
      address: INITIAL_SETTINGS.address,
      open_hours: INITIAL_SETTINGS.openHours,
      delivery_fee_text: INITIAL_SETTINGS.deliveryFeeText,
      is_open: INITIAL_SETTINGS.isOpen,
    });
  }

  const { count: catCount } = await supabase
    .from("categories")
    .select("id", { count: "exact", head: true });

  if ((catCount ?? 0) === 0) {
    await supabase.from("categories").insert(
      INITIAL_CATEGORIES.map((c) => ({
        id: c.id,
        name: c.name,
        subtitle: c.subtitle || "",
        sort_order: c.sortOrder,
      }))
    );
  }
}

export async function getPublicStoreData(): Promise<PublicStoreData> {
  const supabase = getSupabaseAdmin();
  await ensureDefaultSettingsAndCategories();

  const [settingsRes, categoriesRes, menusRes] = await Promise.all([
    supabase.from("settings").select("*").eq("id", 1).single(),
    supabase
      .from("categories")
      .select("*")
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true }),
    supabase
      .from("menus")
      .select("*")
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true }),
  ]);

  if (settingsRes.error) throw new Error(settingsRes.error.message);
  if (categoriesRes.error) throw new Error(categoriesRes.error.message);
  if (menusRes.error) throw new Error(menusRes.error.message);

  return {
    settings: mapSettings(settingsRes.data as SettingsRow),
    categories: (categoriesRes.data as CategoryRow[]).map(mapCategory),
    menus: (menusRes.data as MenuRow[]).map(mapMenu),
  };
}

export async function getAdminByUsername(
  username: string
): Promise<AdminCredentials | null> {
  await ensureDefaultAdmin();
  const supabase = getSupabaseAdmin();

  const { data, error } = await supabase
    .from("admins")
    .select("username, password_hash, salt")
    .ilike("username", username.trim())
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!data) return null;

  return {
    username: String(data.username),
    passwordHash: String(data.password_hash),
    salt: String(data.salt),
  };
}

export async function updateAdminPassword(
  username: string,
  passwordHash: string,
  salt: string
): Promise<void> {
  const supabase = getSupabaseAdmin();
  const { error } = await supabase
    .from("admins")
    .update({ password_hash: passwordHash, salt })
    .ilike("username", username.trim());

  if (error) throw new Error(error.message);
}

export async function updateStoreSettings(
  patch: Partial<StoreSettings>
): Promise<StoreSettings> {
  const supabase = getSupabaseAdmin();
  await ensureDefaultSettingsAndCategories();

  const { data: currentRow, error: getErr } = await supabase
    .from("settings")
    .select("*")
    .eq("id", 1)
    .single();
  if (getErr) throw new Error(getErr.message);

  const current = mapSettings(currentRow as SettingsRow);
  const next: StoreSettings = {
    storeName:
      patch.storeName !== undefined && patch.storeName.trim()
        ? patch.storeName.trim()
        : current.storeName,
    tagline: patch.tagline !== undefined ? patch.tagline.trim() : current.tagline,
    whatsappNumber:
      patch.whatsappNumber !== undefined && patch.whatsappNumber.trim()
        ? patch.whatsappNumber.trim()
        : current.whatsappNumber,
    mapsUrl: patch.mapsUrl !== undefined ? patch.mapsUrl.trim() : current.mapsUrl,
    address: patch.address !== undefined ? patch.address.trim() : current.address,
    openHours: patch.openHours !== undefined ? patch.openHours.trim() : current.openHours,
    deliveryFeeText:
      patch.deliveryFeeText !== undefined
        ? patch.deliveryFeeText.trim()
        : current.deliveryFeeText,
    isOpen: patch.isOpen !== undefined ? Boolean(patch.isOpen) : current.isOpen,
  };

  const { error: updErr } = await supabase
    .from("settings")
    .update({
      store_name: next.storeName,
      tagline: next.tagline,
      whatsapp_number: next.whatsappNumber,
      maps_url: next.mapsUrl,
      address: next.address,
      open_hours: next.openHours,
      delivery_fee_text: next.deliveryFeeText,
      is_open: next.isOpen,
    })
    .eq("id", 1);

  if (updErr) throw new Error(updErr.message);
  return next;
}

export async function createMenu(input: {
  categoryId: string;
  name: string;
  description: string;
  price: number;
  imageUrl: string | null;
  variantLabel: string;
  variants: string[];
  isAvailable: boolean;
  isFeatured: boolean;
}): Promise<MenuItem> {
  const supabase = getSupabaseAdmin();

  const { data: cat } = await supabase
    .from("categories")
    .select("id")
    .eq("id", input.categoryId)
    .maybeSingle();
  if (!cat) throw new Error("CATEGORY_NOT_FOUND");

  const { data: lastMenu } = await supabase
    .from("menus")
    .select("sort_order")
    .eq("category_id", input.categoryId)
    .order("sort_order", { ascending: false })
    .limit(1)
    .maybeSingle();

  const sortOrder = Number(lastMenu?.sort_order ?? 0) + 1;
  const id = `menu-${crypto.randomBytes(4).toString("hex")}`;

  const { data, error } = await supabase
    .from("menus")
    .insert({
      id,
      category_id: input.categoryId,
      name: input.name,
      description: input.description,
      price: input.price,
      image_url: input.imageUrl,
      variant_label: input.variantLabel,
      variants: input.variants,
      is_available: input.isAvailable,
      is_featured: input.isFeatured,
      sort_order: sortOrder,
    })
    .select("*")
    .single();

  if (error) throw new Error(error.message);
  return mapMenu(data as MenuRow);
}

export async function updateMenu(
  id: string,
  patch: Partial<MenuItem>
): Promise<MenuItem | null> {
  const supabase = getSupabaseAdmin();

  const { data: existingRow, error: getErr } = await supabase
    .from("menus")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (getErr) throw new Error(getErr.message);
  if (!existingRow) return null;

  const current = mapMenu(existingRow as MenuRow);

  const nextCategoryId =
    patch.categoryId !== undefined ? String(patch.categoryId).trim() : current.categoryId;
  const { data: cat } = await supabase
    .from("categories")
    .select("id")
    .eq("id", nextCategoryId)
    .maybeSingle();
  if (!cat) throw new Error("CATEGORY_NOT_FOUND");

  const nextName = patch.name !== undefined ? String(patch.name).trim() : current.name;
  if (!nextName) throw new Error("INVALID_NAME");

  const nextPrice =
    patch.price !== undefined ? Math.round(Number(patch.price)) : current.price;
  if (!Number.isFinite(nextPrice) || nextPrice < 0) throw new Error("INVALID_PRICE");

  const nextVariants =
    patch.variants !== undefined
      ? Array.isArray(patch.variants)
        ? patch.variants.map((v) => String(v).trim()).filter(Boolean)
        : []
      : current.variants;

  const next: MenuItem = {
    ...current,
    categoryId: nextCategoryId,
    name: nextName,
    description:
      patch.description !== undefined ? String(patch.description).trim() : current.description,
    price: nextPrice,
    imageUrl:
      patch.imageUrl !== undefined
        ? patch.imageUrl
          ? String(patch.imageUrl).trim()
          : null
        : current.imageUrl,
    variantLabel:
      patch.variantLabel !== undefined
        ? String(patch.variantLabel).trim()
        : current.variantLabel,
    variants: nextVariants,
    isAvailable:
      patch.isAvailable !== undefined ? Boolean(patch.isAvailable) : current.isAvailable,
    isFeatured:
      patch.isFeatured !== undefined ? Boolean(patch.isFeatured) : current.isFeatured,
    sortOrder: patch.sortOrder !== undefined ? Number(patch.sortOrder) : current.sortOrder,
  };

  const { data, error } = await supabase
    .from("menus")
    .update({
      category_id: next.categoryId,
      name: next.name,
      description: next.description,
      price: next.price,
      image_url: next.imageUrl,
      variant_label: next.variantLabel,
      variants: next.variants,
      is_available: next.isAvailable,
      is_featured: next.isFeatured,
      sort_order: next.sortOrder,
    })
    .eq("id", id)
    .select("*")
    .single();

  if (error) throw new Error(error.message);
  return mapMenu(data as MenuRow);
}

export async function deleteMenu(id: string): Promise<boolean> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("menus")
    .delete()
    .eq("id", id)
    .select("id");

  if (error) throw new Error(error.message);
  return Array.isArray(data) && data.length > 0;
}

export async function createCategory(input: {
  name: string;
  subtitle: string;
}): Promise<Category> {
  const supabase = getSupabaseAdmin();

  const { data: lastCat } = await supabase
    .from("categories")
    .select("sort_order")
    .order("sort_order", { ascending: false })
    .limit(1)
    .maybeSingle();

  const sortOrder = Number(lastCat?.sort_order ?? 0) + 1;
  const id = `cat-${crypto.randomBytes(4).toString("hex")}`;

  const { data, error } = await supabase
    .from("categories")
    .insert({
      id,
      name: input.name,
      subtitle: input.subtitle,
      sort_order: sortOrder,
    })
    .select("*")
    .single();

  if (error) throw new Error(error.message);
  return mapCategory(data as CategoryRow);
}

export async function updateCategory(
  id: string,
  patch: Partial<Pick<Category, "name" | "subtitle">>
): Promise<Category | null> {
  const supabase = getSupabaseAdmin();

  const { data: existingRow, error: getErr } = await supabase
    .from("categories")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (getErr) throw new Error(getErr.message);
  if (!existingRow) return null;

  const current = mapCategory(existingRow as CategoryRow);
  const nextName = patch.name !== undefined ? String(patch.name).trim() : current.name;
  if (!nextName) throw new Error("INVALID_NAME");

  const nextSubtitle =
    patch.subtitle !== undefined ? String(patch.subtitle).trim() : current.subtitle || "";

  const { data, error } = await supabase
    .from("categories")
    .update({ name: nextName, subtitle: nextSubtitle })
    .eq("id", id)
    .select("*")
    .single();

  if (error) throw new Error(error.message);
  return mapCategory(data as CategoryRow);
}

export async function moveCategory(
  id: string,
  direction: "up" | "down"
): Promise<Category | null> {
  const supabase = getSupabaseAdmin();

  const { data: rows, error } = await supabase
    .from("categories")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true });
  if (error) throw new Error(error.message);

  const list = (rows as CategoryRow[]).map(mapCategory);
  const idx = list.findIndex((c) => c.id === id);
  if (idx === -1) return null;

  const swapIdx = direction === "up" ? idx - 1 : idx + 1;
  if (swapIdx < 0 || swapIdx >= list.length) {
    return list[idx];
  }

  const current = list[idx];
  const neighbor = list[swapIdx];

  await Promise.all([
    supabase
      .from("categories")
      .update({ sort_order: neighbor.sortOrder })
      .eq("id", current.id),
    supabase
      .from("categories")
      .update({ sort_order: current.sortOrder })
      .eq("id", neighbor.id),
  ]);

  return { ...current, sortOrder: neighbor.sortOrder };
}

export async function deleteCategory(
  id: string
): Promise<"OK" | "NOT_FOUND" | `IN_USE:${number}`> {
  const supabase = getSupabaseAdmin();

  const { data: exists } = await supabase
    .from("categories")
    .select("id")
    .eq("id", id)
    .maybeSingle();
  if (!exists) return "NOT_FOUND";

  const { count } = await supabase
    .from("menus")
    .select("id", { count: "exact", head: true })
    .eq("category_id", id);

  const usedCount = count ?? 0;
  if (usedCount > 0) return `IN_USE:${usedCount}`;

  const { error } = await supabase.from("categories").delete().eq("id", id);
  if (error) throw new Error(error.message);
  return "OK";
}

export async function listOrders(): Promise<Order[]> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("orders")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);
  return (data as any[]).map((o) => ({
    id: o.id,
    customerName: o.customer_name,
    orderType: o.order_type,
    address: o.address,
    mapsLink: o.maps_link,
    houseMarker: o.house_marker,
    items: o.items as CartItem[],
    totalAmount: o.total_amount,
    paymentMethod: o.payment_method,
    notes: o.notes,
    createdAt: o.created_at,
  }));
}

export async function deleteOrder(id: string): Promise<boolean> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("orders")
    .delete()
    .eq("id", id)
    .select("id");

  if (error) throw new Error(error.message);
  return Array.isArray(data) && data.length > 0;
}

export async function createOrder(input: {
  customerName: string;
  orderType: "Diantar" | "Diambil";
  address: string | null;
  mapsLink: string | null;
  houseMarker: string | null;
  items: CartItem[];
  totalAmount: number;
  paymentMethod: "Cash" | "QRIS";
  notes: string | null;
}): Promise<Order> {
  const supabase = getSupabaseAdmin();
  const id = `ord-${crypto.randomBytes(4).toString("hex")}`;

  const { data, error } = await supabase
    .from("orders")
    .insert({
      id,
      customer_name: input.customerName,
      order_type: input.orderType,
      address: input.address,
      maps_link: input.mapsLink,
      house_marker: input.houseMarker,
      items: input.items,
      total_amount: input.totalAmount,
      payment_method: input.paymentMethod,
      notes: input.notes,
    })
    .select("*, created_at")
    .single();

  if (error) throw new Error(error.message);
  return {
    id: data.id,
    customerName: data.customer_name,
    orderType: data.order_type,
    address: data.address,
    mapsLink: data.maps_link,
    houseMarker: data.house_marker,
    items: data.items as CartItem[],
    totalAmount: data.total_amount,
    paymentMethod: data.payment_method,
    notes: data.notes,
    createdAt: data.created_at,
  };
}
