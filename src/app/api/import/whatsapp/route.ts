import { json, rejectCrossSite, requireViewer } from "@/lib/auth";
import { extractFromText } from "@/lib/extract";
import { readWhatsappUpload } from "@/lib/whatsapp-file";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const blocked = rejectCrossSite(request);
  if (blocked) return blocked;
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;

  const contentType = request.headers.get("content-type") || "";
  let text = "";
  let images: Array<{ filename: string; mime: string; dataUrl: string }> = [];

  if (contentType.includes("multipart/form-data")) {
    const form = await request.formData().catch(() => null);
    const pasted = String(form?.get("text") || "");
    const file = form?.get("file");
    text = pasted;
    if (file instanceof File && file.size > 0) {
      if (file.size > 8_000_000) return json({ error: "文件请小于 8MB。" }, 400);
      try {
        const parsed = await readWhatsappUpload(file);
        text = [pasted, parsed.text].filter(Boolean).join("\n");
        images = parsed.images.map((image) => ({
          filename: image.filename,
          mime: image.mime,
          dataUrl: `data:${image.mime};base64,${image.bytes.toString("base64")}`,
        }));
      } catch (error) {
        return json({ error: error instanceof Error ? error.message : "无法读取这个文件。" }, 400);
      }
    }
  } else {
    const body = (await request.json().catch(() => null)) as { text?: string } | null;
    text = body?.text ?? "";
  }

  if (!text.trim() && images.length === 0) return json({ error: "请粘贴 WhatsApp 消息，或上传导出文件。" }, 400);
  if (text.length > 200_000) return json({ error: "文本太长，请只粘贴相关对话。" }, 400);

  return json({
    ok: true,
    extracted: extractFromText(text),
    text: text.slice(0, 8000),
    images,
  });
}
