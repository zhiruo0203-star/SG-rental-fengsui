const WA_HOSTS = new Set(["wa.me", "api.whatsapp.com", "whatsapp.com", "www.whatsapp.com"]);

export function normalizeSgPhone(input: string | null | undefined): string | null {
  if (!input) return null;
  const digits = input.replace(/\D/g, "");
  let local = digits;
  if (local.startsWith("65") && local.length === 10) local = local.slice(2);
  if (local.length === 8 && /^[689]\d{7}$/.test(local)) return local;
  return null;
}

export function parseWhatsAppUrl(raw: string | null | undefined): { phone: string | null; text: string | null } | null {
  if (!raw) return null;
  try {
    const url = new URL(raw.trim());
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    if (url.username || url.password) return null;
    const host = url.hostname.toLowerCase().replace(/\.$/, "");
    if (!WA_HOSTS.has(host)) return null;
    let digits = "";
    if (host === "wa.me") {
      digits = url.pathname.replace(/\D/g, "");
    } else {
      digits = (url.searchParams.get("phone") || "").replace(/\D/g, "");
      if (!digits) {
        const sendPath = url.pathname.match(/\/send\/?\??(?:phone=)?(\d{8,15})/i);
        digits = sendPath?.[1] ?? "";
      }
    }
    if (!digits) return { phone: null, text: url.searchParams.get("text") };
    return {
      phone: normalizeSgPhone(digits) ?? (digits.length >= 8 && digits.length <= 15 ? digits : null),
      text: url.searchParams.get("text"),
    };
  } catch {
    return null;
  }
}

export function extractWhatsAppUrl(text: string | null | undefined): string | null {
  if (!text) return null;
  const match = text.match(/https?:\/\/(?:wa\.me|(?:api\.)?whatsapp\.com)\/[^\s<>"']+/i);
  return match ? match[0].replace(/[),.;]+$/, "") : null;
}

export function normalizeAgentContact(input: string | null | undefined): string | null {
  if (!input) return null;
  const trimmed = input.trim();
  if (!trimmed) return null;
  const direct = parseWhatsAppUrl(trimmed);
  if (direct?.phone) return normalizeSgPhone(direct.phone) ?? direct.phone;
  const embedded = extractWhatsAppUrl(trimmed);
  if (embedded) {
    const parsed = parseWhatsAppUrl(embedded);
    if (parsed?.phone) return normalizeSgPhone(parsed.phone) ?? parsed.phone;
  }
  return normalizeSgPhone(trimmed);
}

export function whatsappLink(
  phoneOrUrl: string | null | undefined,
  inquiry?: { name?: string | null; unitNumber?: string | null },
): string | null {
  const contact = normalizeAgentContact(phoneOrUrl);
  if (!contact) return null;
  const local = normalizeSgPhone(contact);
  const e164 = local ? `65${local}` : contact.replace(/\D/g, "");
  if (e164.length < 8 || e164.length > 15) return null;
  const url = new URL(`https://wa.me/${e164}`);
  const name = inquiry?.name?.trim();
  if (name) {
    const unit = inquiry?.unitNumber?.trim() ? ` ${inquiry.unitNumber.trim()}` : "";
    url.searchParams.set("text", `你好，我想询问 ${name}${unit} 这套房源，方便约看或补充资料吗？`);
  }
  return url.toString();
}

export function formatSgPhone(phone: string | null | undefined): string {
  const local = normalizeSgPhone(phone);
  if (!local) return phone?.trim() || "";
  return `${local.slice(0, 4)} ${local.slice(4)}`;
}
