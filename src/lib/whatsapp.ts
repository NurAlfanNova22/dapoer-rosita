import type { CartItem, CheckoutFormData } from "@/types/menu";

export function formatRupiah(amount: number): string {
  return `Rp ${amount.toLocaleString("id-ID")}`;
}

export function normalizeWhatsAppNumber(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.startsWith("0")) {
    return `62${digits.slice(1)}`;
  }
  if (digits.startsWith("62")) {
    return digits;
  }
  return `62${digits}`;
}

export function buildWhatsAppOrderMessage(
  items: CartItem[],
  form: CheckoutFormData,
  storeName = "dapoer rosita"
): string {
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);

  const itemLines = items.map((item, idx) => {
    const variantPart = item.variant ? ` (${item.variant})` : "";
    const notePart = item.itemNote?.trim() ? ` [Catatan: ${item.itemNote.trim()}]` : "";
    const lineTotal = formatRupiah(item.price * item.quantity);
    return `${idx + 1}. ${item.name}${variantPart} x${item.quantity} = ${lineTotal}${notePart}`;
  });

  const addressValue =
    form.orderType === "Diantar"
      ? form.deliveryAddress.trim() || "-"
      : "- (Diambil sendiri di warung)";

  const notesValue = form.notes.trim() || "-";

  return [
    "Halo kak, Saya mau pesan...",
    "",
    "*Daftar Pesanan:*",
    ...itemLines,
    `*Total Pesanan: ${formatRupiah(subtotal)}*`,
    "",
    `* Nama pemesan : ${form.customerName.trim()}`,
    `* Di antar/di ambil : ${form.orderType}`,
    `* Alamat pengantaran : ${addressValue}`,
    `* jenis pembayaran : ${form.paymentMethod.toLowerCase()}`,
    `* catatan (opsional) : ${notesValue}`,
    "",
    `(Terimakasih sudah pesan di ${storeName.toLowerCase()})`,
    "Harga belum termasuk ongkir",
  ].join("\n");
}

export function buildWhatsAppUrl(phoneNumber: string, message: string): string {
  const normalized = normalizeWhatsAppNumber(phoneNumber);
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}
