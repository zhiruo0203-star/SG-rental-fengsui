"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { CoverImage } from "@/components/CoverImage";
import { ViewingBadge } from "@/components/ViewingBadge";
import { api } from "@/lib/client";
import type { Property } from "@/lib/types";
import { formatViewingDayHeading, fromDateAndTime, viewingDateKey, viewingTimeLabel } from "@/lib/viewing";

export default function SchedulePage() {
  const [properties, setProperties] = useState<Property[]>([]);
  const [error, setError] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [pickId, setPickId] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [saving, setSaving] = useState(false);

  async function load() {
    try {
      const data = await api<{ properties: Property[] }>("/api/properties");
      setProperties(data.properties);
      setPickId((current) => current || String(data.properties.find((item) => !item.viewingAt)?.id ?? data.properties[0]?.id ?? ""));
    } catch (err) {
      setError(err instanceof Error ? err.message : "读取失败");
    } finally {
      setLoaded(true);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  const scheduled = useMemo(() => {
    return properties
      .filter((item) => item.viewingAt)
      .sort((a, b) => String(a.viewingAt).localeCompare(String(b.viewingAt)));
  }, [properties]);

  const groups = useMemo(() => {
    const map = new Map<string, Property[]>();
    for (const item of scheduled) {
      const key = viewingDateKey(item.viewingAt);
      if (!key) continue;
      const list = map.get(key) ?? [];
      list.push(item);
      map.set(key, list);
    }
    return [...map.entries()];
  }, [scheduled]);

  const unscheduled = useMemo(() => properties.filter((item) => !item.viewingAt), [properties]);

  function replace(next: Property) {
    setProperties((prev) => prev.map((row) => (row.id === next.id ? next : row)));
  }

  async function patchViewing(id: number, viewingAt: string | null) {
    const data = await api<{ property: Property }>(`/api/properties/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ viewingAt }),
    });
    replace(data.property);
  }

  return (
    <main className="page">
      <div className="hero">
        <div>
          <h1>看房日程</h1>
          <p>按日期排出要看的房子。日期只保存在你自己的看房本里，示例房源不会预填任何看房时间。</p>
        </div>
      </div>

      {error ? <p className="notice">{error}</p> : null}
      {!loaded ? <div className="panel empty">正在打开看房日程…</div> : null}

      <section className="panel schedule-bar">
        <strong>安排看房</strong>
        <select value={pickId} onChange={(e) => setPickId(e.target.value)}>
          <option value="">选择房源</option>
          {properties.map((item) => (
            <option key={item.id} value={item.id}>{item.name}</option>
          ))}
        </select>
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        <input type="time" value={time} onChange={(e) => setTime(e.target.value)} />
        <button
          className="btn primary"
          type="button"
          disabled={saving || !pickId || !date}
          onClick={() => {
            const viewingAt = fromDateAndTime(date, time);
            if (!viewingAt) return;
            setSaving(true);
            void patchViewing(Number(pickId), viewingAt)
              .then(() => {
                setDate("");
                setTime("");
              })
              .catch((err) => setError(err instanceof Error ? err.message : "保存失败"))
              .finally(() => setSaving(false));
          }}
        >
          {saving ? "保存中…" : "加入日程"}
        </button>
      </section>

      {groups.length > 0 ? (
        <div className="schedule-strip">
          {groups.map(([key, items]) => (
            <a key={key} className="schedule-day-chip" href={`#day-${key}`}>
              {formatViewingDayHeading(key)}
              <span>{items.length} 套</span>
            </a>
          ))}
        </div>
      ) : loaded ? (
        <div className="panel empty">还没有安排看房。在上方选一套房子和日期，或在下面给未安排的房源点选日期。</div>
      ) : null}

      <div className="schedule-groups">
        {groups.map(([key, items]) => (
          <section key={key} id={`day-${key}`} className="panel schedule-day">
            <h2>{formatViewingDayHeading(key)}</h2>
            {items.map((item) => (
              <article key={item.id} className="schedule-row">
                <CoverImage property={item} className="schedule-thumb" />
                <div className="schedule-main">
                  <div className="row">
                    <strong>{viewingTimeLabel(item.viewingAt) || "时间未定"}</strong>
                    <span className={`pill ${item.status === "满意" ? "jade" : item.status === "淘汰" ? "warn" : ""}`}>{item.status}</span>
                  </div>
                  <div>{item.name}</div>
                  <div className="meta">
                    <span>{item.district || "邮区未填"}</span>
                    <span>{item.nearestMrt || "地铁未填"}</span>
                    {item.viewingLocationNote ? <span>{item.viewingLocationNote}</span> : null}
                  </div>
                  <ViewingBadge property={item} onSaved={replace} />
                </div>
                <div className="actions">
                  <Link className="btn primary" href={`/properties/${item.id}`}>打开详情</Link>
                  <Link className="btn" href={`/properties/${item.id}#fengshui`}>风水</Link>
                  <button
                    className="btn"
                    type="button"
                    onClick={() => {
                      document.querySelector<HTMLButtonElement>(`[data-viewing-id="${item.id}"]`)?.click();
                    }}
                  >
                    改时间
                  </button>
                  <button
                    className="btn"
                    type="button"
                    onClick={() => {
                      void patchViewing(item.id, null).catch((err) => setError(err instanceof Error ? err.message : "保存失败"));
                    }}
                  >
                    取消日程
                  </button>
                </div>
              </article>
            ))}
          </section>
        ))}
      </div>

      <section className="panel" style={{ padding: 16, marginTop: 16 }}>
        <h2 style={{ marginTop: 0 }}>尚未安排看房时间的房源</h2>
        {loaded && unscheduled.length === 0 ? <p className="meta">清单里的房子都已排进日程。</p> : null}
        <div className="schedule-unscheduled">
          {unscheduled.map((item) => (
            <article key={item.id} className="schedule-row">
              <CoverImage property={item} className="schedule-thumb" />
              <div className="schedule-main">
                <strong>{item.name}</strong>
                <div className="meta">
                  <span>{item.district || "邮区未填"}</span>
                  <span>{item.nearestMrt || "地铁未填"}</span>
                  <span>{item.status}</span>
                </div>
                <ViewingBadge property={item} onSaved={replace} />
              </div>
              <Link className="btn" href={`/properties/${item.id}`}>打开详情</Link>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
