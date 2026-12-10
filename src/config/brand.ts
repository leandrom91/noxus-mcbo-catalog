export interface OrderMessageLine {
  productName: string;
  sku: string;
  size: string;
  colorName: string;
  quantity: number;
  unitPriceCents: number;
}

const DEFAULT_INSTAGRAM_URL = "https://www.instagram.com/noxus_mcbo/";
const DEFAULT_WHATSAPP_FALLBACK = "584140000000";
const DEFAULT_SITE_URL = "http://localhost:3000";

function sanitizeDigits(raw: string | undefined, fallback: string): string {
  const digits = (raw ?? "").replace(/\D/g, "");
  return digits.length >= 8 ? digits : fallback;
}

function sanitizeHttpUrl(raw: string | undefined, fallback: string): string {
  if (!raw) return fallback;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
    return fallback;
  } catch {
    return fallback;
  }
}

export const BRAND_CONFIG = {
  name: "NOXUS",
  handle: "@noxus_mcbo",
  tagline: "Curaduría urbana & streetwear esencial desde Maracaibo.",
  location: "Maracaibo, Venezuela",
  currency: "USD",
  currencySymbol: "$",
  instagramUrl: sanitizeHttpUrl(process.env.NEXT_PUBLIC_INSTAGRAM_URL, DEFAULT_INSTAGRAM_URL),
  whatsappNumber: sanitizeDigits(
    process.env.NEXT_PUBLIC_WHATSAPP_NUMBER,
    DEFAULT_WHATSAPP_FALLBACK,
  ),
  isWhatsappConfigured:
    (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "").replace(/\D/g, "").length >= 8,
  siteUrl: sanitizeHttpUrl(process.env.NEXT_PUBLIC_SITE_URL, DEFAULT_SITE_URL),
} as const;

export function formatPrice(priceCents: number): string {
  const safeCents = Number.isFinite(priceCents) ? Math.max(0, Math.round(priceCents)) : 0;
  return `${BRAND_CONFIG.currencySymbol}${(safeCents / 100).toFixed(2)}`;
}

export function buildOrderMessage(items: readonly OrderMessageLine[], subtotalCents: number): string {
  const header = `Hola ${BRAND_CONFIG.handle}, quiero consultar disponibilidad para el siguiente pedido:`;
  const lines = items.map((item, index) => {
    const lineTotal = formatPrice(item.unitPriceCents * item.quantity);
    return `${index + 1}. ${item.productName} (${item.size} / ${item.colorName}) x${item.quantity} — ${lineTotal} [SKU: ${item.sku}]`;
  });
  const footer = `Subtotal estimado: ${formatPrice(subtotalCents)} ${BRAND_CONFIG.currency}\n\nQuedo atento(a) para confirmar envío o entrega en Maracaibo.`;

  return [header, "", ...lines, "", footer].join("\n");
}

export function buildSingleProductInquiryMessage(
  productName: string,
  size: string,
  colorName: string,
  sku: string,
  quantity: number,
  unitPriceCents: number,
): string {
  return buildOrderMessage(
    [
      {
        productName,
        sku,
        size,
        colorName,
        quantity,
        unitPriceCents,
      },
    ],
    unitPriceCents * quantity,
  );
}

export function buildWhatsAppOrderUrl(message: string): string {
  const encodedText = encodeURIComponent(message);
  return `https://wa.me/${BRAND_CONFIG.whatsappNumber}?text=${encodedText}`;
}
