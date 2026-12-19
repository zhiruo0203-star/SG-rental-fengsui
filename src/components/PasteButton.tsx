"use client";

export async function readClipboardText(): Promise<string> {
  if (!navigator.clipboard?.readText) {
    throw new Error("这个浏览器不能直接读取剪贴板，请用 ⌘V 或 Ctrl+V 粘贴。");
  }
  const text = await navigator.clipboard.readText();
  if (!text.trim()) throw new Error("剪贴板是空的。");
  return text;
}

export function PasteButton({
  onPasteText,
  onError,
}: {
  onPasteText: (text: string) => void;
  onError: (message: string) => void;
}) {
  return (
    <button
      className="btn"
      type="button"
      onClick={async () => {
        try {
          onPasteText(await readClipboardText());
        } catch (error) {
          onError(error instanceof Error ? error.message : "无法读取剪贴板，请改用 ⌘V 或 Ctrl+V。");
        }
      }}
    >
      从剪贴板粘贴
    </button>
  );
}
