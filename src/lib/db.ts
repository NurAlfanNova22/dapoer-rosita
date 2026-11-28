import crypto from "crypto";
import fs from "fs";
import path from "path";
import { createInitialDatabase } from "./seed";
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

interface SQLiteStatement {
  get: (...params: unknown[]) => Record<string, unknown> | undefined;
  all: (...params: unknown[]) => Record<string, unknown>[];
  run: (...params: unknown[]) => { changes: number; lastInsertRowid: number | bigint };
}

interface SQLiteDatabase {
  exec: (sql: string) => void;
  prepare: (sql: string) => SQLiteStatement;
}

const DATA_DIR = path.join(process.cwd(), "data");
export const DB_PATH = path.join(DATA_DIR, "dapoer-rosita.db");
export const UPLOADS_DIR = path.join(process.cwd(), "uploads");

const SCHEMA_VERSION = 2;

const globalForDb = globalThis as unknown as {
  __dapoerRositaSqlite?: SQLiteDatabase;
  __dapoerRositaSchemaVersion?: number;
};

function ensureSchema(db: SQLiteDatabase): void {
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS settings (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      store_name TEXT NOT NULL,
      tagline TEXT NOT NULL DEFAULT '',
      whatsapp_number TEXT NOT NULL,
      maps_url TEXT NOT NULL DEFAULT '',
      address TEXT NOT NULL DEFAULT '',
      open_hours TEXT NOT NULL DEFAULT '',
      delivery_fee_text TEXT NOT NULL DEFAULT '',
      is_open INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS admins (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      salt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      subtitle TEXT NOT NULL DEFAULT '',
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS menus (
      id TEXT PRIMARY KEY,
      category_id TEXT NOT NULL,
      name TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      price INTEGER NOT NULL,
      image_url TEXT,
      variant_label TEXT NOT NULL DEFAULT '',
      variants_json TEXT NOT NULL DEFAULT '[]',
      is_available INTEGER NOT NULL DEFAULT 1,
      is_featured INTEGER NOT NULL DEFAULT 0,
      sort_order INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE RESTRICT
    );

    CREATE TABLE IF NOT EXISTS finance_entries (
      id TEXT PRIMARY KEY,
      entry_date TEXT NOT NULL,
      type TEXT NOT NULL CHECK (type IN ('income', 'expense')),
      category TEXT NOT NULL,
      payment_method TEXT NOT NULL DEFAULT 'Cash',
      amount INTEGER NOT NULL CHECK (amount >= 0),
      description TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_finance_date
      ON finance_entries(entry_date DESC, created_at DESC);
  `);
}

function openSqlite(): SQLiteDatabase {
  let db = globalForDb.__dapoerRositaSqlite;
  if (!db) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });

    const getBuiltin = (
      process as NodeJS.Process & {
        getBuiltinModule?: (id: string) => unknown;
      }
    ).getBuiltinModule;
    const sqliteModule = getBuiltin?.("node:sqlite") as
      | { DatabaseSync: new (location: string) => SQLiteDatabase }
      | undefined;
    if (!sqliteModule?.DatabaseSync) {
      throw new Error("Node.js 22.5+ dengan built-in node:sqlite diperlukan.");
    }
    const { DatabaseSync } = sqliteModule;

    db = new DatabaseSync(DB_PATH);
    globalForDb.__dapoerRositaSqlite = db;
  }

  if (globalForDb.__dapoerRositaSchemaVersion !== SCHEMA_VERSION) {
    ensureSchema(db);
    seedIfEmpty(db);
    globalForDb.__dapoerRositaSchemaVersion = SCHEMA_VERSION;
  }

  return db;
}

function seedIfEmpty(db: SQLiteDatabase): void {
  const settingsRow = db.prepare("SELECT id FROM settings WHERE id = 1").get();
  if (settingsRow) return;

  const initial = createInitialDatabase();
  db.exec("BEGIN");
  try {
    db.prepare(
      `INSERT INTO settings (id, store_name, tagline, whatsapp_number, maps_url, address, open_hours, delivery_fee_text, is_open)
       VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      initial.settings.storeName,
      initial.settings.tagline,
      initial.settings.whatsappNumber,
      initial.settings.mapsUrl,
      initial.settings.address,
      initial.settings.openHours,
      initial.settings.deliveryFeeText,
      initial.settings.isOpen ? 1 : 0
    );

    db.prepare(
      `INSERT OR IGNORE INTO admins (username, password_hash, salt) VALUES (?, ?, ?)`
    ).run(initial.admin.username, initial.admin.passwordHash, initial.admin.salt);

    const insertCat = db.prepare(
      `INSERT OR IGNORE INTO categories (id, name, subtitle, sort_order) VALUES (?, ?, ?, ?)`
    );
    for (const cat of initial.categories) {
      insertCat.run(cat.id, cat.name, cat.subtitle || "", cat.sortOrder);
    }

    const insertMenu = db.prepare(
      `INSERT OR IGNORE INTO menus
       (id, category_id, name, description, price, image_url, variant_label, variants_json, is_available, is_featured, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    for (const menu of initial.menus) {
      insertMenu.run(
        menu.id,
        menu.categoryId,
        menu.name,
        menu.description,
        menu.price,
        menu.imageUrl,
        menu.variantLabel,
        JSON.stringify(menu.variants),
        menu.isAvailable ? 1 : 0,
        menu.isFeatured ? 1 : 0,
        menu.sortOrder
      );
    }

    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}

function mapSettings(row: Record<string, unknown>): StoreSettings {
  return {
    storeName: String(row.store_name),
    tagline: String(row.tagline || ""),
    whatsappNumber: String(row.whatsapp_number),
    mapsUrl: String(row.maps_url || ""),
    address: String(row.address || ""),
    openHours: String(row.open_hours || ""),
    deliveryFeeText: String(row.delivery_fee_text || ""),
    isOpen: Number(row.is_open) === 1,
  };
}

function mapCategory(row: Record<string, unknown>): Category {
  return {
    id: String(row.id),
    name: String(row.name),
    subtitle: String(row.subtitle || ""),
    sortOrder: Number(row.sort_order),
  };
}

function mapMenu(row: Record<string, unknown>): MenuItem {
  let variants: string[] = [];
  try {
    const parsed = JSON.parse(String(row.variants_json || "[]"));
    if (Array.isArray(parsed)) {
      variants = parsed.map((v) => String(v)).filter(Boolean);
    }
  } catch {
    variants = [];
  }

  return {
    id: String(row.id),
    categoryId: String(row.category_id),
    name: String(row.name),
    description: String(row.description || ""),
    price: Number(row.price),
    imageUrl: row.image_url ? String(row.image_url) : null,
    variantLabel: String(row.variant_label || ""),
    variants,
    isAvailable: Number(row.is_available) === 1,
    isFeatured: Number(row.is_featured) === 1,
    sortOrder: Number(row.sort_order),
  };
}

export async function getPublicStoreData(): Promise<PublicStoreData> {
  const db = openSqlite();
  const settingsRow = db.prepare("SELECT * FROM settings WHERE id = 1").get();
  if (!settingsRow) {
    throw new Error("Settings row missing");
  }
  const categoryRows = db
    .prepare("SELECT * FROM categories ORDER BY sort_order ASC, name ASC")
    .all();
  const menuRows = db
    .prepare("SELECT * FROM menus ORDER BY sort_order ASC, name ASC")
    .all();

  return {
    settings: mapSettings(settingsRow),
    categories: categoryRows.map(mapCategory),
    menus: menuRows.map(mapMenu),
  };
}

export async function getAdminByUsername(username: string): Promise<AdminCredentials | null> {
  const db = openSqlite();
  const row = db
    .prepare("SELECT username, password_hash, salt FROM admins WHERE lower(username) = lower(?)")
    .get(username.trim());
  if (!row) return null;
  return {
    username: String(row.username),
    passwordHash: String(row.password_hash),
    salt: String(row.salt),
  };
}

export async function updateAdminPassword(
  username: string,
  passwordHash: string,
  salt: string
): Promise<void> {
  const db = openSqlite();
  db.prepare(
    "UPDATE admins SET password_hash = ?, salt = ? WHERE lower(username) = lower(?)"
  ).run(passwordHash, salt, username.trim());
}

export async function updateStoreSettings(
  patch: Partial<StoreSettings>
): Promise<StoreSettings> {
  const db = openSqlite();
  const currentRow = db.prepare("SELECT * FROM settings WHERE id = 1").get();
  if (!currentRow) throw new Error("Settings row missing");
  const current = mapSettings(currentRow);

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

  db.prepare(
    `UPDATE settings
     SET store_name = ?, tagline = ?, whatsapp_number = ?, maps_url = ?, address = ?, open_hours = ?, delivery_fee_text = ?, is_open = ?
     WHERE id = 1`
  ).run(
    next.storeName,
    next.tagline,
    next.whatsappNumber,
    next.mapsUrl,
    next.address,
    next.openHours,
    next.deliveryFeeText,
    next.isOpen ? 1 : 0
  );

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
  const db = openSqlite();
  const cat = db.prepare("SELECT id FROM categories WHERE id = ?").get(input.categoryId);
  if (!cat) throw new Error("CATEGORY_NOT_FOUND");

  const maxRow = db
    .prepare("SELECT COALESCE(MAX(sort_order), 0) AS max_order FROM menus WHERE category_id = ?")
    .get(input.categoryId);
  const sortOrder = Number(maxRow?.max_order || 0) + 1;
  const id = `menu-${crypto.randomBytes(4).toString("hex")}`;

  db.prepare(
    `INSERT INTO menus
     (id, category_id, name, description, price, image_url, variant_label, variants_json, is_available, is_featured, sort_order)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    input.categoryId,
    input.name,
    input.description,
    input.price,
    input.imageUrl,
    input.variantLabel,
    JSON.stringify(input.variants),
    input.isAvailable ? 1 : 0,
    input.isFeatured ? 1 : 0,
    sortOrder
  );

  return {
    id,
    ...input,
    sortOrder,
  };
}

export async function updateMenu(
  id: string,
  patch: Partial<MenuItem>
): Promise<MenuItem | null> {
  const db = openSqlite();
  const existingRow = db.prepare("SELECT * FROM menus WHERE id = ?").get(id);
  if (!existingRow) return null;

  const current = mapMenu(existingRow);

  const nextCategoryId =
    patch.categoryId !== undefined ? String(patch.categoryId).trim() : current.categoryId;
  const catExists = db.prepare("SELECT id FROM categories WHERE id = ?").get(nextCategoryId);
  if (!catExists) throw new Error("CATEGORY_NOT_FOUND");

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

  db.prepare(
    `UPDATE menus
     SET category_id = ?, name = ?, description = ?, price = ?, image_url = ?, variant_label = ?, variants_json = ?, is_available = ?, is_featured = ?, sort_order = ?
     WHERE id = ?`
  ).run(
    next.categoryId,
    next.name,
    next.description,
    next.price,
    next.imageUrl,
    next.variantLabel,
    JSON.stringify(next.variants),
    next.isAvailable ? 1 : 0,
    next.isFeatured ? 1 : 0,
    next.sortOrder,
    id
  );

  return next;
}

export async function deleteMenu(id: string): Promise<boolean> {
  const db = openSqlite();
  const res = db.prepare("DELETE FROM menus WHERE id = ?").run(id);
  return res.changes > 0;
}

export async function createCategory(input: {
  name: string;
  subtitle: string;
}): Promise<Category> {
  const db = openSqlite();
  const maxRow = db
    .prepare("SELECT COALESCE(MAX(sort_order), 0) AS max_order FROM categories")
    .get();
  const sortOrder = Number(maxRow?.max_order || 0) + 1;
  const id = `cat-${crypto.randomBytes(4).toString("hex")}`;

  db.prepare("INSERT INTO categories (id, name, subtitle, sort_order) VALUES (?, ?, ?, ?)").run(
    id,
    input.name,
    input.subtitle,
    sortOrder
  );

  return {
    id,
    name: input.name,
    subtitle: input.subtitle,
    sortOrder,
  };
}

export async function updateCategory(
  id: string,
  patch: Partial<Pick<Category, "name" | "subtitle">>
): Promise<Category | null> {
  const db = openSqlite();
  const existingRow = db.prepare("SELECT * FROM categories WHERE id = ?").get(id);
  if (!existingRow) return null;

  const current = mapCategory(existingRow);
  const nextName = patch.name !== undefined ? String(patch.name).trim() : current.name;
  if (!nextName) throw new Error("INVALID_NAME");

  const nextSubtitle =
    patch.subtitle !== undefined ? String(patch.subtitle).trim() : current.subtitle || "";

  db.prepare("UPDATE categories SET name = ?, subtitle = ? WHERE id = ?").run(
    nextName,
    nextSubtitle,
    id
  );

  return {
    ...current,
    name: nextName,
    subtitle: nextSubtitle,
  };
}

export async function moveCategory(
  id: string,
  direction: "up" | "down"
): Promise<Category | null> {
  const db = openSqlite();
  const rows = db
    .prepare("SELECT * FROM categories ORDER BY sort_order ASC, name ASC")
    .all()
    .map(mapCategory);

  const idx = rows.findIndex((c) => c.id === id);
  if (idx === -1) return null;

  const swapIdx = direction === "up" ? idx - 1 : idx + 1;
  if (swapIdx < 0 || swapIdx >= rows.length) {
    return rows[idx];
  }

  const current = rows[idx];
  const neighbor = rows[swapIdx];

  db.exec("BEGIN");
  try {
    db.prepare("UPDATE categories SET sort_order = ? WHERE id = ?").run(
      neighbor.sortOrder,
      current.id
    );
    db.prepare("UPDATE categories SET sort_order = ? WHERE id = ?").run(
      current.sortOrder,
      neighbor.id
    );
    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }

  return { ...current, sortOrder: neighbor.sortOrder };
}

export async function deleteCategory(id: string): Promise<"OK" | "NOT_FOUND" | `IN_USE:${number}`> {
  const db = openSqlite();
  const exists = db.prepare("SELECT id FROM categories WHERE id = ?").get(id);
  if (!exists) return "NOT_FOUND";

  const countRow = db
    .prepare("SELECT COUNT(*) AS cnt FROM menus WHERE category_id = ?")
    .get(id);
  const usedCount = Number(countRow?.cnt || 0);
  if (usedCount > 0) return `IN_USE:${usedCount}`;

  db.prepare("DELETE FROM categories WHERE id = ?").run(id);
  return "OK";
}

function mapFinanceEntry(row: Record<string, unknown>): FinanceEntry {
  const rawType = String(row.type) === "expense" ? "expense" : "income";
  const rawMethod = String(row.payment_method || "Cash");
  const paymentMethod: FinancePaymentMethod =
    rawMethod === "QRIS" || rawMethod === "Transfer" ? rawMethod : "Cash";

  return {
    id: String(row.id),
    entryDate: String(row.entry_date),
    type: rawType,
    category: String(row.category),
    paymentMethod,
    amount: Number(row.amount),
    description: String(row.description || ""),
    createdAt: String(row.created_at),
  };
}

export async function listFinanceEntries(): Promise<FinanceEntry[]> {
  const db = openSqlite();
  const rows = db
    .prepare("SELECT * FROM finance_entries ORDER BY entry_date DESC, created_at DESC")
    .all();
  return rows.map(mapFinanceEntry);
}

export async function createFinanceEntry(input: {
  entryDate: string;
  type: FinanceType;
  category: string;
  paymentMethod: FinancePaymentMethod;
  amount: number;
  description: string;
}): Promise<FinanceEntry> {
  const db = openSqlite();
  const id = `fin-${crypto.randomBytes(4).toString("hex")}`;
  const createdAt = new Date().toISOString();

  db.prepare(
    `INSERT INTO finance_entries
     (id, entry_date, type, category, payment_method, amount, description, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    input.entryDate,
    input.type,
    input.category,
    input.paymentMethod,
    input.amount,
    input.description,
    createdAt
  );

  return {
    id,
    ...input,
    createdAt,
  };
}

export async function updateFinanceEntry(
  id: string,
  patch: Partial<Omit<FinanceEntry, "id" | "createdAt">>
): Promise<FinanceEntry | null> {
  const db = openSqlite();
  const row = db.prepare("SELECT * FROM finance_entries WHERE id = ?").get(id);
  if (!row) return null;

  const current = mapFinanceEntry(row);
  const nextAmount =
    patch.amount !== undefined ? Math.round(Number(patch.amount)) : current.amount;
  if (!Number.isFinite(nextAmount) || nextAmount < 0) {
    throw new Error("INVALID_AMOUNT");
  }

  const nextCategory =
    patch.category !== undefined ? String(patch.category).trim() : current.category;
  if (!nextCategory) {
    throw new Error("INVALID_CATEGORY");
  }

  const nextDate =
    patch.entryDate !== undefined ? String(patch.entryDate).trim() : current.entryDate;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(nextDate)) {
    throw new Error("INVALID_DATE");
  }

  const nextType: FinanceType =
    patch.type === "income" || patch.type === "expense" ? patch.type : current.type;

  const nextMethod: FinancePaymentMethod =
    patch.paymentMethod === "Cash" ||
    patch.paymentMethod === "QRIS" ||
    patch.paymentMethod === "Transfer"
      ? patch.paymentMethod
      : current.paymentMethod;

  const nextDescription =
    patch.description !== undefined
      ? String(patch.description).trim()
      : current.description;

  db.prepare(
    `UPDATE finance_entries
     SET entry_date = ?, type = ?, category = ?, payment_method = ?, amount = ?, description = ?
     WHERE id = ?`
  ).run(nextDate, nextType, nextCategory, nextMethod, nextAmount, nextDescription, id);

  return {
    ...current,
    entryDate: nextDate,
    type: nextType,
    category: nextCategory,
    paymentMethod: nextMethod,
    amount: nextAmount,
    description: nextDescription,
  };
}

export async function deleteFinanceEntry(id: string): Promise<boolean> {
  const db = openSqlite();
  const res = db.prepare("DELETE FROM finance_entries WHERE id = ?").run(id);
  return res.changes > 0;
}
