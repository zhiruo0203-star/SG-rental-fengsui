export function normalizeSgPhone(input: string | null | undefined): string | null {
  if (!input) return null;
  const digits = input.replace(/\D/g, "");
  let local = digits;
  if (local.startsWith("65") && local.length === 10) local = local.slice(2);
  if (local.length === 8 && /^[689]\d{7}$/.test(local)) return local;
  return null;
}

export function whatsappLink(phone: string | null | undefined): string | null {
  const local = normalizeSgPhone(phone);
  if (!local) return null;
  return `https://wa.me/65${local}`;
}

export function formatSgPhone(phone: string | null | undefined): string {
  const local = normalizeSgPhone(phone);
  if (!local) return phone?.trim() || "";
  return `${local.slice(0, 4)} ${local.slice(4)}`;
}
