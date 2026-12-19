import JSZip from "jszip";
import { sniffImage, safeFilename } from "./images";

const MAX_ZIP = 8_000_000;
const MAX_FILES = 30;
const MAX_UNCOMPRESSED = 20_000_000;

export type ChatImage = { filename: string; mime: string; bytes: Buffer };

export async function readWhatsappUpload(file: File): Promise<{ text: string; images: ChatImage[] }> {
  const buf = Buffer.from(await file.arrayBuffer());
  const name = file.name.toLowerCase();
  if (name.endsWith(".txt") || file.type === "text/plain") {
    if (buf.byteLength > 400_000) throw new Error("聊天文本太大，请只导出需要的那段对话。");
    return { text: buf.toString("utf8"), images: [] };
  }
  if (!name.endsWith(".zip") && file.type !== "application/zip" && file.type !== "application/x-zip-compressed") {
    throw new Error("请上传 WhatsApp 导出的 .txt 或 .zip。");
  }
  if (buf.byteLength > MAX_ZIP) throw new Error("压缩包超过 8MB，请缩小后再传。");

  const zip = await JSZip.loadAsync(buf);
  const entries = Object.values(zip.files).filter((entry) => !entry.dir);
  if (entries.length > MAX_FILES) throw new Error("压缩包里的文件太多，请只保留这段看房对话。");

  let text = "";
  const images: ChatImage[] = [];
  let uncompressed = 0;

  for (const entry of entries) {
    const filename = safeFilename(entry.name);
    if (entry.name.includes("..")) continue;
    const bytes = Buffer.from(await entry.async("uint8array"));
    uncompressed += bytes.byteLength;
    if (uncompressed > MAX_UNCOMPRESSED) throw new Error("压缩包解开后过大，已停止读取。");
    if (filename.toLowerCase().endsWith(".txt") && !text) {
      text = bytes.toString("utf8").slice(0, 400_000);
      continue;
    }
    const sniffed = sniffImage(bytes);
    if (sniffed && images.length < 12) {
      images.push({ filename, mime: sniffed.mime, bytes });
    }
  }

  if (!text && images.length === 0) throw new Error("没有在文件里找到聊天文本或图片。");
  return { text, images };
}
