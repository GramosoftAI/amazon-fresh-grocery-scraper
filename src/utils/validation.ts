import { MAX_PAGE, getDomainMeta } from "../config/amazonFresh";

export interface ValidationResult {
  valid: boolean;
  message?: string;
}

export function validateQuery(raw: string): ValidationResult {
  const val = raw.trim();
  if (!val) {
    return { valid: false, message: "Search query is required (e.g. milk, fresh vegetables)." };
  }
  if (/^(https?:\/\/|www\.)/i.test(val) || val.includes("://")) {
    return { valid: false, message: "URLs are not allowed. Enter a grocery keyword instead." };
  }
  if (val.length > 120) {
    return { valid: false, message: "Query must be 120 characters or fewer." };
  }
  return { valid: true };
}

export function validateZip(raw: string, domain: string): ValidationResult {
  const meta = getDomainMeta(domain);
  const val = raw.trim();
  if (!val) {
    return { valid: false, message: `Delivery Zipcode is required for ${meta.domain}.` };
  }
  if (/^(https?:\/\/|www\.)/i.test(val) || val.includes("://")) {
    return { valid: false, message: "URLs are not allowed in the Delivery Zipcode field." };
  }
  if (!meta.pattern.test(val)) {
    return { valid: false, message: meta.error };
  }
  return { valid: true };
}

export function validatePage(raw: string): ValidationResult {
  const str = raw.trim();
  if (!str) {
    return { valid: false, message: `Page number is required (1 to ${MAX_PAGE}).` };
  }
  if (!/^\d+$/.test(str)) {
    return { valid: false, message: `Page number must be a whole number between 1 and ${MAX_PAGE}.` };
  }
  const num = Number(str);
  if (num < 1 || num > MAX_PAGE) {
    return { valid: false, message: `Page number must be between 1 and ${MAX_PAGE}.` };
  }
  return { valid: true };
}

export function validateApiKey(raw: string): ValidationResult {
  const val = raw.trim();
  if (!val) {
    return { valid: false, message: "Enter your GcrawlAI API Key to run Live API requests." };
  }
  if (/\s/.test(val)) {
    return { valid: false, message: "API Key must not contain spaces or newlines." };
  }
  if (val.length < 8) {
    return { valid: false, message: "API Key looks too short. Paste your full X-API-Key." };
  }
  return { valid: true };
}

export function validateEndpointUrl(raw: string): ValidationResult {
  const val = raw.trim();
  if (!val) {
    return { valid: false, message: "Endpoint URL is required." };
  }
  if (val.startsWith("/")) {
    if (val.startsWith("//")) {
      return { valid: false, message: "Protocol-relative URLs are not allowed." };
    }
    return { valid: true };
  }
  try {
    const parsed = new URL(val);
    if (parsed.protocol !== "https:") {
      return { valid: false, message: "External endpoint URLs must use HTTPS (or use a relative /proxy path)." };
    }
    return { valid: true };
  } catch {
    return { valid: false, message: "Enter a valid HTTPS URL or relative proxy path (e.g. /gc/api/v1/amazon-fresh)." };
  }
}

export function maskApiKey(raw: string): string {
  const val = raw.trim();
  if (!val) return "";
  if (val.length <= 8) return "••••" + val.slice(-2);
  const prefix = val.startsWith("gc-") ? "gc-" : val.slice(0, 3);
  return `${prefix}••••••${val.slice(-4)}`;
}

export function isSafeHttpUrl(raw?: string): boolean {
  if (!raw) return false;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}
