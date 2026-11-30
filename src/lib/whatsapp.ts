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
  storeName = "Dapoer Rosita"
): string {
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);

  const itemLines = items.map((item) => {
    const variantPart = item.variant ? ` (${item.variant})` : "";
    const notePart = item.itemNote?.trim() ? ` [Catatan: ${item.itemNote.trim()}]` : "";
    const lineTotal = formatRupiah(item.price * item.quantity);
    return `- ${item.name}${variantPart} x ${item.quantity} = ${lineTotal}${notePart}`;
  });

  const addressValue =
    form.orderType === "Diantar"
      ? form.deliveryAddress.trim() || "-"
      : "- (Diambil sendiri di warung)";

  const notesValue = form.notes.trim() || "-";

  const messageLines = [
    "Halo kak, Saya mau pesan...",
    "",
    "*Daftar Pesanan:*",
    ...itemLines,
    `*Total Pesanan: ${formatRupiah(subtotal)}*`,
    "",
  ];

  if (form.orderType === "Diantar") {
    messageLines.push("Harga belum termasuk ongkir", "");
  }

  messageLines.push(
    `* ${"Nama pemesan".padEnd(20)} : ${form.customerName.trim()}`,
    `* ${"Di antar/di ambil".padEnd(20)} : ${form.orderType}`,
  );

  if (form.orderType === "Diantar") {
    messageLines.push(`* ${"Jam diantar".padEnd(20)} : ${form.deliveryTime.trim() || "-"}`);
  }

  messageLines.push(
    `* ${"Alamat pengantaran".padEnd(20)} : ${addressValue}`,
  );

  if (form.orderType === "Diantar") {
    messageLines.push(
      `* ${"Ciri-ciri rumah".padEnd(20)} : ${form.houseMarker.trim() || "-"}`,
      `* ${"Titik lokasi".padEnd(20)} : ${form.deliveryMapsLink.trim() || "-"}`,
    );
  }

  messageLines.push(
    `* ${"Jenis pembayaran".padEnd(20)} : ${form.paymentMethod.toLowerCase()}`,
    `* ${"Catatan (opsional)".padEnd(20)} : ${notesValue}`,
    "",
    "Pembayaran dilakukan setelah pesanan dikonfirmasi melalui admin.",
    "",
    `(Terimakasih sudah pesan di ${storeName})`,
  );

  return messageLines.join("\n");
}

export function buildWhatsAppUrl(phoneNumber: string, message: string): string {
  const normalized = normalizeWhatsAppNumber(phoneNumber);
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}
