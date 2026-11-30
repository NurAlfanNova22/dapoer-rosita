export interface Category {
  id: string;
  name: string;
  subtitle?: string;
  sortOrder: number;
}

export interface MenuItem {
  id: string;
  categoryId: string;
  name: string;
  description: string;
  price: number;
  imageUrl: string | null;
  variantLabel: string;
  variants: string[];
  isAvailable: boolean;
  isFeatured: boolean;
  sortOrder: number;
}

export interface StoreSettings {
  storeName: string;
  tagline: string;
  whatsappNumber: string;
  mapsUrl: string;
  address: string;
  openHours: string;
  deliveryFeeText: string;
  isOpen: boolean;
}

export interface AdminCredentials {
  username: string;
  passwordHash: string;
  salt: string;
}

export interface StoreDatabase {
  settings: StoreSettings;
  admin: AdminCredentials;
  categories: Category[];
  menus: MenuItem[];
}

export interface PublicStoreData {
  settings: StoreSettings;
  categories: Category[];
  menus: MenuItem[];
}

export interface CartItem {
  cartKey: string;
  menuId: string;
  name: string;
  price: number;
  variant: string | null;
  quantity: number;
  itemNote?: string;
  imageUrl: string | null;
}

export interface CheckoutFormData {
  customerName: string;
  orderType: "Diantar" | "Diambil";
  deliveryAddress: string;
  houseMarker: string;
  deliveryMapsLink: string;
  paymentMethod: "Cash" | "QRIS";
  notes: string;
}

export type FinanceType = "income" | "expense";
export type FinancePaymentMethod = "Cash" | "QRIS" | "Transfer";

export interface Order {
  id: string;
  customerName: string;
  orderType: "Diantar" | "Diambil";
  address: string | null;
  mapsLink: string | null;
  houseMarker: string | null;
  items: CartItem[];
  totalAmount: number;
  paymentMethod: "Cash" | "QRIS";
  notes: string | null;
  createdAt: string;
}

