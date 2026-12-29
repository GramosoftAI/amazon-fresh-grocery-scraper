import type { FreshProductItem } from "../types/fresh";

export function csvSafeCell(value: unknown): string {
  let str = value === null || value === undefined ? "" : String(value);
  if (/^[=+\-@\t\r]/.test(str)) {
    str = "'" + str;
  }
  return `"${str.replace(/"/g, '""')}"`;
}

export function sanitizeFilenameSegment(raw: string): string {
  return (
    raw
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_|_$/g, "") || "groceries"
  );
}

export function downloadFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

export function buildCsv(items: FreshProductItem[]): string {
  const headers = [
    "Position",
    "ASIN",
    "Title",
    "Brand",
    "Category",
    "Price",
    "MRP",
    "Discount",
    "Unit Price",
    "Currency",
    "Stars",
    "Reviews",
    "Prime",
    "Organic",
    "Sponsored",
    "Deal",
    "Delivery Slot",
    "URL",
  ];

  const rows = items.map((r) =>
    [
      r.position,
      r.asin,
      r.title,
      r.brand,
      r.category,
      r.price,
      r.mrp,
      r.discount || "",
      r.unit_price,
      r.currency,
      r.stars,
      r.total_reviews,
      r.is_prime,
      r.is_organic_food,
      r.sponsored,
      r.limited_time_deal,
      r.delivery_slot,
      r.url,
    ]
      .map(csvSafeCell)
      .join(",")
  );

  return [headers.map(csvSafeCell).join(","), ...rows].join("\r\n");
}

export async function copyToClipboard(text: string): Promise<boolean> {
  if (!navigator.clipboard?.writeText) return false;
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
