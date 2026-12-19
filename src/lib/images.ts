const MAX_IMAGE_BYTES = 4_000_000;

export type SniffedImage = { mime: "image/jpeg" | "image/png" | "image/webp"; ext: string };

export function sniffImage(bytes: Uint8Array): SniffedImage | null {
  if (bytes.length < 12 || bytes.length > MAX_IMAGE_BYTES) return null;
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return { mime: "image/jpeg", ext: "jpg" };
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
    return { mime: "image/png", ext: "png" };
  }
  const riff = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]);
  const webp = String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11]);
  if (riff === "RIFF" && webp === "WEBP") return { mime: "image/webp", ext: "webp" };
  return null;
}

export function safeFilename(name: string): string {
  const base = name.split(/[/\\]/).pop() || "image";
  return base.replace(/[^\w.\u4e00-\u9fff-]+/g, "_").slice(0, 80) || "image";
}
