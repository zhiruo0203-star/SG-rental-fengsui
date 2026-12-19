"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { PasteButton } from "@/components/PasteButton";
import { PropertyForm } from "@/components/PropertyForm";
import { api } from "@/lib/client";
import { extractListingUrl, type ExtractedListing } from "@/lib/extract";
import type { Property, PropertyInput } from "@/lib/types";

type ImportImage = { filename: string; mime: string; dataUrl: string };

function toInput(extracted: Partial<ExtractedListing> & { title?: string | null; coverImage?: string | null }, fallbackName = ""): PropertyInput {
  return {
    name: extracted.title || extracted.name || fallbackName || "未命名房源",
    unitNumber: extracted.unitNumber,
    propertyType: extracted.propertyType || "Condo",
    district: extracted.district,
    nearestMrt: extracted.nearestMrt,
    walkMinutes: extracted.walkMinutes,
    monthlyRent: extracted.monthlyRent,
    sizeSqft: extracted.sizeSqft,
    bedrooms: extracted.bedrooms,
    bathrooms: extracted.bathrooms,
    furnishing: extracted.furnishing,
    agentName: extracted.agentName,
    agentPhone: extracted.agentPhone,
    listingUrl: extracted.listingUrl,
    coverImageUrl: extracted.coverImage ?? null,
    floorplanImageUrl: extracted.floorPlanImage ?? null,
    description: extracted.description,
    viewingNotes: extracted.viewingNotes,
    status: "待确认",
  };
}

async function dataUrlToFile(image: ImportImage): Promise<File> {
  const blob = await fetch(image.dataUrl).then((res) => res.blob());
  return new File([blob], image.filename, { type: image.mime });
}

function cleanListingPaste(text: string): string {
  return extractListingUrl(text) ?? text.trim();
}

export default function ImportPage() {
  const router = useRouter();
  const [tab, setTab] = useState<"link" | "whatsapp">("link");
  const [url, setUrl] = useState("");
  const [pageText, setPageText] = useState("");
  const [chatText, setChatText] = useState("");
  const [hint, setHint] = useState("");
  const [draft, setDraft] = useState<PropertyInput | null>(null);
  const [images, setImages] = useState<ImportImage[]>([]);
  const [properties, setProperties] = useState<Property[]>([]);
  const [attachId, setAttachId] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api<{ properties: Property[] }>("/api/properties")
      .then((data) => setProperties(data.properties))
      .catch((err) => setHint(err instanceof Error ? err.message : "读取失败"));
  }, []);

  async function uploadImages(propertyId: number) {
    for (const [index, image] of images.entries()) {
      const form = new FormData();
      form.set("file", await dataUrlToFile(image));
      form.set("kind", index === 0 && /floor|plan|户型/i.test(image.filename) ? "floorplan" : "photo");
      await api(`/api/properties/${propertyId}/photos`, { method: "POST", body: form });
    }
  }

  async function readListing() {
    const pasted = url.trim();
    if (!pasted) {
      setHint("请先粘贴 PropertyGuru 等房源链接。");
      return;
    }
    setBusy(true);
    setHint("");
    try {
      const data = await api<{
        ok: boolean;
        hint?: string;
        listing?: ExtractedListing & { title?: string | null; sourceUrl?: string };
        extracted?: ExtractedListing;
      }>("/api/import/listing", { method: "POST", body: JSON.stringify({ url: pasted }) });
      const cleaned = extractListingUrl(pasted) ?? pasted;
      setUrl(cleaned);
      if (!data.ok) {
        setHint(data.hint || "自动读取没有成功，请粘贴文字或手工填写。");
        setDraft(toInput({ ...(data.extracted || {}), listingUrl: extractListingUrl(pasted) }, ""));
      } else if (data.listing) {
        setDraft(toInput({ ...data.listing, listingUrl: data.listing.sourceUrl || cleaned, name: data.listing.title }));
        setHint("已尽量读取标题、租金、介绍和中介联系方式，请核对后再保存。");
      }
    } catch (err) {
      setHint(err instanceof Error ? err.message : "读取失败，请改用粘贴文字。");
      setDraft(toInput({ listingUrl: extractListingUrl(pasted) }));
    } finally {
      setBusy(false);
    }
  }

  async function extractPageText() {
    if (!pageText.trim()) {
      setHint("请先把房源页面文字贴进来。");
      return;
    }
    setBusy(true);
    setHint("");
    try {
      const data = await api<{ extracted: ExtractedListing }>("/api/import/listing", {
        method: "POST",
        body: JSON.stringify({ text: pageText }),
      });
      setDraft(toInput({ ...data.extracted, listingUrl: extractListingUrl(url) || data.extracted.listingUrl }));
      setHint("已从粘贴文字里提取字段，请核对。");
    } catch (err) {
      setHint(err instanceof Error ? err.message : "提取失败，请再试一次。");
    } finally {
      setBusy(false);
    }
  }

  async function extractChat(text: string, imagesFromFile: ImportImage[] = []) {
    if (!text.trim() && imagesFromFile.length === 0) {
      setHint("请先粘贴 WhatsApp 消息，或上传导出文件。");
      return;
    }
    setBusy(true);
    setHint("");
    try {
      const data = await api<{ extracted: ExtractedListing; images: ImportImage[] }>("/api/import/whatsapp", {
        method: "POST",
        body: JSON.stringify({ text }),
      });
      setImages(imagesFromFile.length ? imagesFromFile : data.images || []);
      setDraft(toInput(data.extracted));
      setHint("已提取链接、租金、面积、门牌、地铁和电话。");
    } catch (err) {
      setHint(err instanceof Error ? err.message : "提取失败，请再试一次。");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="page">
      <div className="hero">
        <div>
          <h1>导入房源</h1>
          <p>可以贴 PropertyGuru 等链接，也可以贴中介的 WhatsApp 消息。读不到时直接改字段保存。</p>
        </div>
      </div>
      <div className="toolbar">
        <button className={`chip ${tab === "link" ? "active" : ""}`} onClick={() => setTab("link")}>房源链接导入</button>
        <button className={`chip ${tab === "whatsapp" ? "active" : ""}`} onClick={() => setTab("whatsapp")}>WhatsApp 房源导入</button>
      </div>

      {tab === "link" ? (
        <section className="panel" style={{ padding: 16, marginBottom: 16 }}>
          <label className="field">PropertyGuru / 99.co / EdgeProp / SRX 链接
            <input
              type="text"
              inputMode="url"
              autoComplete="off"
              spellCheck={false}
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              onPaste={(e) => {
                const text = e.clipboardData.getData("text");
                if (!text) return;
                e.preventDefault();
                setUrl(cleanListingPaste(text));
              }}
              placeholder="粘贴链接，或整段分享文字，例如 Check out this listing https://www.propertyguru.com.sg/..."
            />
          </label>
          <div className="actions">
            <PasteButton
              onPasteText={(text) => {
                setUrl(cleanListingPaste(text));
                setHint("已从剪贴板贴上链接。");
              }}
              onError={setHint}
            />
            <button className="btn primary" disabled={busy} onClick={() => void readListing()}>
              {busy ? "读取中…" : "尝试读取链接"}
            </button>
          </div>
          <label className="field" style={{ marginTop: 12 }}>如果网站拦截，把页面文字贴在这里
            <textarea
              value={pageText}
              onChange={(e) => setPageText(e.target.value)}
              placeholder="标题、S$ 租金、面积、地铁、介绍…"
            />
          </label>
          <div className="actions">
            <PasteButton onPasteText={setPageText} onError={setHint} />
            <button className="btn" disabled={busy} onClick={() => void extractPageText()}>
              从文字提取
            </button>
          </div>
        </section>
      ) : (
        <section className="panel" style={{ padding: 16, marginBottom: 16 }}>
          <label className="field">粘贴 WhatsApp 消息
            <textarea
              value={chatText}
              onChange={(e) => setChatText(e.target.value)}
              placeholder="中介发来的租金、地址、看房时间和电话…"
            />
          </label>
          <div className="actions">
            <PasteButton onPasteText={setChatText} onError={setHint} />
          </div>
          <label className="field">或上传导出的 .txt / .zip
            <input
              type="file"
              accept=".txt,.zip,text/plain,application/zip"
              onChange={async (event) => {
                const file = event.target.files?.[0];
                if (!file) return;
                const form = new FormData();
                form.set("file", file);
                form.set("text", chatText);
                setBusy(true);
                try {
                  const data = await api<{ extracted: ExtractedListing; text: string; images: ImportImage[] }>("/api/import/whatsapp", {
                    method: "POST",
                    body: form,
                  });
                  setChatText(data.text || chatText);
                  setImages(data.images || []);
                  setDraft(toInput(data.extracted));
                  setHint("已从聊天记录提取字段和图片。");
                } catch (err) {
                  setHint(err instanceof Error ? err.message : "无法读取文件");
                } finally {
                  setBusy(false);
                }
              }}
            />
          </label>
          <button className="btn primary" disabled={busy} onClick={() => void extractChat(chatText)}>
            {busy ? "提取中…" : "提取消息"}
          </button>
        </section>
      )}

      {hint ? <p className="notice">{hint}</p> : null}
      {images.length > 0 ? (
        <div className="tags" style={{ marginBottom: 12 }}>
          {images.map((image) => (
            <img key={image.filename} src={image.dataUrl} alt={image.filename} style={{ width: 92, height: 72, objectFit: "cover", borderRadius: 10 }} />
          ))}
        </div>
      ) : null}

      {draft ? (
        <>
          <PropertyForm
            key={JSON.stringify(draft)}
            initial={draft}
            submitLabel="保存为新房源"
            onSubmit={async (value) => {
              const data = await api<{ property: Property }>("/api/properties", {
                method: "POST",
                body: JSON.stringify(value),
              });
              await uploadImages(data.property.id);
              router.push(`/properties/${data.property.id}`);
            }}
          />
          <div className="panel" style={{ padding: 16, marginTop: 12 }}>
            <label className="field">或附加到已有房源
              <select value={attachId} onChange={(e) => setAttachId(e.target.value)}>
                <option value="">选择房源</option>
                {properties.map((item) => <option key={item.id} value={item.id}>{item.unitNumber ? `${item.name} · ${item.unitNumber}` : item.name}</option>)}
              </select>
            </label>
            <button
              className="btn"
              disabled={!attachId}
              onClick={async () => {
                const id = Number(attachId);
                await api(`/api/properties/${id}`, {
                  method: "PATCH",
                  body: JSON.stringify({
                    viewingNotes: draft.viewingNotes,
                    description: draft.description,
                    agentName: draft.agentName,
                    agentPhone: draft.agentPhone,
                    listingUrl: draft.listingUrl,
                    unitNumber: draft.unitNumber,
                    notes: draft.description,
                  }),
                });
                await uploadImages(id);
                router.push(`/properties/${id}`);
              }}
            >
              附加到这套房
            </button>
          </div>
        </>
      ) : null}
    </main>
  );
}
