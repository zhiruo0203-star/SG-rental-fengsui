"use client";

import { useMemo, useState } from "react";
import { PasteButton } from "@/components/PasteButton";
import { extractListingUrl } from "@/lib/extract";
import { whatsappLink } from "@/lib/phone";
import { DISTRICTS, FURNISHINGS, LEASE_TERMS, PROPERTY_TYPES, STATUSES, type Property, type PropertyInput } from "@/lib/types";
import { fromDateAndTime, toDateInput, toTimeInput } from "@/lib/viewing";

const empty: PropertyInput = {
  name: "",
  unitNumber: "",
  propertyType: "Condo",
  district: "",
  nearestMrt: "",
  walkMinutes: null,
  monthlyRent: null,
  sizeSqft: null,
  bedrooms: null,
  bathrooms: null,
  leaseTerm: "1年",
  moveInDate: "",
  furnishing: "全配",
  status: "待确认",
  rating: null,
  agentName: "",
  agentPhone: "",
  listingUrl: "",
  coverImageUrl: "",
  address: "",
  description: "",
  notes: "",
  viewingNotes: "",
  viewingAt: "",
  viewingLocationNote: "",
};

function numOrNull(value: string): number | null {
  if (!value.trim()) return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

export function PropertyForm({
  initial,
  submitLabel,
  onSubmit,
}: {
  initial?: Partial<Property> | Partial<PropertyInput>;
  submitLabel: string;
  onSubmit: (value: PropertyInput) => Promise<void>;
}) {
  const start = useMemo(() => ({ ...empty, ...initial }), [initial]);
  const [form, setForm] = useState<PropertyInput>(start);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const pps =
    form.monthlyRent && form.sizeSqft ? (Number(form.monthlyRent) / Number(form.sizeSqft)).toFixed(2) : "—";

  function set<K extends keyof PropertyInput>(key: K, value: PropertyInput[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  return (
    <form
      className="panel"
      style={{ padding: 16 }}
      onSubmit={async (event) => {
        event.preventDefault();
        setSaving(true);
        setError("");
        try {
          await onSubmit({
            ...form,
            district: form.district || null,
            unitNumber: form.unitNumber || null,
            moveInDate: form.moveInDate || null,
            listingUrl: form.listingUrl || null,
            coverImageUrl: form.coverImageUrl || null,
            viewingAt: form.viewingAt || null,
            viewingLocationNote: form.viewingLocationNote || null,
          });
        } catch (err) {
          setError(err instanceof Error ? err.message : "保存失败");
        } finally {
          setSaving(false);
        }
      }}
    >
      <div className="form-grid">
        <label className="field span-2">楼盘 / 房屋名称
          <input value={form.name} onChange={(e) => set("name", e.target.value)} required placeholder="例如 The Sail @ Marina Bay" />
        </label>
        <label className="field span-2">栋号 / 楼层 / 门牌号
          <input
            value={form.unitNumber || ""}
            onChange={(e) => set("unitNumber", e.target.value)}
            placeholder="例如 Blk 12 #08-05 或 #15-03"
          />
        </label>
        <label className="field">类型
          <select value={form.propertyType} onChange={(e) => set("propertyType", e.target.value)}>
            {PROPERTY_TYPES.map((item) => <option key={item}>{item}</option>)}
          </select>
        </label>
        <label className="field">看房状态
          <select value={form.status} onChange={(e) => set("status", e.target.value)}>
            {STATUSES.map((item) => <option key={item}>{item}</option>)}
          </select>
        </label>
        <label className="field">邮区
          <select value={form.district || ""} onChange={(e) => set("district", e.target.value)}>
            <option value="">未选</option>
            {DISTRICTS.map((item) => <option key={item}>{item}</option>)}
          </select>
        </label>
        <label className="field">最近地铁
          <input value={form.nearestMrt || ""} onChange={(e) => set("nearestMrt", e.target.value)} placeholder="Raffles Place" />
        </label>
        <label className="field">步行分钟
          <input type="number" min={0} max={90} value={form.walkMinutes ?? ""} onChange={(e) => set("walkMinutes", numOrNull(e.target.value))} />
        </label>
        <label className="field">月租 S$
          <input type="number" min={0} value={form.monthlyRent ?? ""} onChange={(e) => set("monthlyRent", numOrNull(e.target.value))} />
        </label>
        <label className="field">面积 sqft
          <input type="number" min={0} value={form.sizeSqft ?? ""} onChange={(e) => set("sizeSqft", numOrNull(e.target.value))} />
        </label>
        <label className="field">每平方尺
          <input value={pps === "—" ? "—" : `S$${pps}`} readOnly />
        </label>
        <label className="field">卧室
          <input type="number" min={0} step={0.5} value={form.bedrooms ?? ""} onChange={(e) => set("bedrooms", numOrNull(e.target.value))} />
        </label>
        <label className="field">卫生间
          <input type="number" min={0} step={0.5} value={form.bathrooms ?? ""} onChange={(e) => set("bathrooms", numOrNull(e.target.value))} />
        </label>
        <label className="field">租期
          <select value={form.leaseTerm || ""} onChange={(e) => set("leaseTerm", e.target.value)}>
            <option value="">未选</option>
            {LEASE_TERMS.map((item) => <option key={item}>{item}</option>)}
          </select>
        </label>
        <label className="field">家具
          <select value={form.furnishing || ""} onChange={(e) => set("furnishing", e.target.value)}>
            <option value="">未选</option>
            {FURNISHINGS.map((item) => <option key={item}>{item}</option>)}
          </select>
        </label>
        <label className="field">可入住日期
          <input type="date" value={form.moveInDate || ""} onChange={(e) => set("moveInDate", e.target.value)} />
        </label>
        <label className="field">评分
          <select value={form.rating ?? ""} onChange={(e) => set("rating", e.target.value ? Number(e.target.value) : null)}>
            <option value="">未评</option>
            {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n} 星</option>)}
          </select>
        </label>
        <label className="field">中介姓名
          <input value={form.agentName || ""} onChange={(e) => set("agentName", e.target.value)} />
        </label>
        <label className="field span-2">中介电话或 WhatsApp 链接
          <input
            type="text"
            value={form.agentPhone || ""}
            onChange={(e) => set("agentPhone", e.target.value)}
            onPaste={(e) => {
              const text = e.clipboardData.getData("text");
              if (!text) return;
              e.preventDefault();
              set("agentPhone", text.trim());
            }}
            placeholder="9123 4567 / +65 91234567 / https://wa.me/6591234567"
          />
          <PasteButton onPasteText={(text) => set("agentPhone", text.trim())} onError={setError} />
          {whatsappLink(form.agentPhone, { name: form.name, unitNumber: form.unitNumber }) ? (
            <span className="meta">保存后可一键打开 WhatsApp 联系中介。</span>
          ) : form.agentPhone ? (
            <span className="meta">请填写新加坡手机号，或粘贴 wa.me / api.whatsapp.com 链接。</span>
          ) : null}
        </label>
        <label className="field span-2">地址
          <input value={form.address || ""} onChange={(e) => set("address", e.target.value)} />
        </label>
        <label className="field span-2">房源链接
          <input
            type="text"
            inputMode="url"
            value={form.listingUrl || ""}
            onChange={(e) => set("listingUrl", e.target.value)}
            onPaste={(e) => {
              const text = e.clipboardData.getData("text");
              if (!text) return;
              e.preventDefault();
              set("listingUrl", extractListingUrl(text) ?? text.trim());
            }}
            placeholder="https://www.propertyguru.com.sg/..."
          />
          <PasteButton
            onPasteText={(text) => set("listingUrl", extractListingUrl(text) ?? text.trim())}
            onError={setError}
          />
        </label>
        <label className="field span-2">封面图链接
          <input
            type="text"
            value={form.coverImageUrl || ""}
            onChange={(e) => set("coverImageUrl", e.target.value)}
            placeholder="/covers/500335472.jpg 或 https://sg1-cdn.pgimgs.com/..."
          />
        </label>
        <label className="field span-2">房源介绍
          <textarea value={form.description || ""} onChange={(e) => set("description", e.target.value)} />
        </label>
        <label className="field">看房日期
          <input
            type="date"
            value={toDateInput(form.viewingAt)}
            onChange={(e) => set("viewingAt", fromDateAndTime(e.target.value, toTimeInput(form.viewingAt)) || "")}
          />
        </label>
        <label className="field">看房时间
          <input
            type="time"
            value={toTimeInput(form.viewingAt)}
            onChange={(e) => set("viewingAt", fromDateAndTime(toDateInput(form.viewingAt), e.target.value) || "")}
          />
        </label>
        <label className="field span-2">看房集合地点
          <input
            value={form.viewingLocationNote || ""}
            onChange={(e) => set("viewingLocationNote", e.target.value)}
            placeholder="可选，只保存在你自己的看房本"
          />
        </label>
        <label className="field span-2">看房时间备注
          <input value={form.viewingNotes || ""} onChange={(e) => set("viewingNotes", e.target.value)} />
        </label>
        <label className="field span-2">自由笔记
          <textarea value={form.notes || ""} onChange={(e) => set("notes", e.target.value)} />
        </label>
      </div>
      {error ? <p className="notice" style={{ marginTop: 12 }}>{error}</p> : null}
      <div className="actions" style={{ marginTop: 14 }}>
        <button className="btn primary" disabled={saving} type="submit">{saving ? "保存中…" : submitLabel}</button>
      </div>
    </form>
  );
}
