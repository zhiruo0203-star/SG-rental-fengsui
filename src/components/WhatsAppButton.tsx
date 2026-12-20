import { whatsappLink } from "@/lib/phone";

export function WhatsAppButton({
  phone,
  name,
  unitNumber,
}: {
  phone: string | null | undefined;
  name?: string | null;
  unitNumber?: string | null;
}) {
  const href = whatsappLink(phone, { name, unitNumber });
  if (!href) return null;
  return (
    <a className="btn whatsapp" href={href} target="_blank" rel="noreferrer">
      WhatsApp 联系中介
    </a>
  );
}
