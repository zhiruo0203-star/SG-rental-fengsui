"use client";

import { useState } from "react";
import { api } from "@/lib/client";
import type { Property } from "@/lib/types";
import { formatViewingBadge, fromDateAndTime, toDateInput, toTimeInput, viewingPhase } from "@/lib/viewing";

export function ViewingBadge({
  property,
  onSaved,
}: {
  property: Property;
  onSaved: (property: Property) => void;
}) {
  const [open, setOpen] = useState(false);
  const [date, setDate] = useState(toDateInput(property.viewingAt));
  const [time, setTime] = useState(toTimeInput(property.viewingAt));
  const [place, setPlace] = useState(property.viewingLocationNote || "");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const phase = viewingPhase(property.viewingAt);
  const label = property.viewingAt ? formatViewingBadge(property.viewingAt) : "+ 标注看房日期";

  function openEditor() {
    setDate(toDateInput(property.viewingAt));
    setTime(toTimeInput(property.viewingAt));
    setPlace(property.viewingLocationNote || "");
    setError("");
    setOpen(true);
  }

  async function save(nextAt: string | null, nextPlace: string | null) {
    setSaving(true);
    setError("");
    try {
      const data = await api<{ property: Property }>(`/api/properties/${property.id}`, {
        method: "PATCH",
        body: JSON.stringify({ viewingAt: nextAt, viewingLocationNote: nextPlace }),
      });
      onSaved(data.property);
      setOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "保存失败");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="viewing-badge-wrap">
      <button
        type="button"
        className={`viewing-badge ${property.viewingAt ? "set" : "empty"} ${phase === "done" ? "done" : ""} ${phase === "upcoming" ? "upcoming" : ""}`}
        data-viewing-id={property.id}
        onClick={openEditor}
      >
        <span>{label}</span>
        {phase === "upcoming" ? <em>即将看房</em> : null}
        {phase === "done" ? <em>已看过</em> : null}
      </button>
      {open ? (
        <div className="viewing-editor">
          <label>
            日期
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </label>
          <label>
            时间
            <input type="time" value={time} onChange={(e) => setTime(e.target.value)} />
          </label>
          <label className="span-2">
            集合地点备注
            <input value={place} onChange={(e) => setPlace(e.target.value)} placeholder="可选，仅保存在你的看房本" />
          </label>
          {error ? <p className="meta">{error}</p> : null}
          <div className="actions">
            <button
              type="button"
              className="btn primary"
              disabled={saving || !date}
              onClick={() => void save(fromDateAndTime(date, time), place.trim() || null)}
            >
              {saving ? "保存中…" : "保存"}
            </button>
            <button type="button" className="btn" disabled={saving} onClick={() => void save(null, null)}>
              清除
            </button>
            <button type="button" className="btn" disabled={saving} onClick={() => setOpen(false)}>
              取消
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
