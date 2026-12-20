"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { CoverImage } from "@/components/CoverImage";
import { NoteTags } from "@/components/NoteTags";
import { StatusToggle } from "@/components/StatusToggle";
import { ViewingBadge } from "@/components/ViewingBadge";
import { WhatsAppButton } from "@/components/WhatsAppButton";
import { api, money } from "@/lib/client";
import type { Property } from "@/lib/types";
import { formatViewingBadge } from "@/lib/viewing";

export default function ComparePage() {
  const [properties, setProperties] = useState<Property[]>([]);
  const [selected, setSelected] = useState<number[]>([]);
  const [sort, setSort] = useState("rent");
  const [error, setError] = useState("");

  useEffect(() => {
    api<{ properties: Property[] }>("/api/properties")
      .then((data) => {
        setProperties(data.properties);
        const shortlisted = data.properties.filter((item) => item.status === "满意" || item.status === "待确认").map((item) => item.id);
        setSelected(shortlisted.length >= 2 ? shortlisted.slice(0, 4) : data.properties.slice(0, 3).map((item) => item.id));
      })
      .catch((err) => setError(err instanceof Error ? err.message : "读取失败"));
  }, []);

  const rows = useMemo(() => {
    const chosen = properties.filter((item) => selected.includes(item.id));
    return chosen.sort((a, b) => {
      if (sort === "score") return (b.fengShuiScore ?? -1) - (a.fengShuiScore ?? -1);
      if (sort === "rating") return (b.rating ?? -1) - (a.rating ?? -1);
      if (sort === "walk") return (a.walkMinutes ?? 99) - (b.walkMinutes ?? 99);
      if (sort === "sqft") return (b.sizeSqft ?? 0) - (a.sizeSqft ?? 0);
      return (a.monthlyRent ?? 1e9) - (b.monthlyRent ?? 1e9);
    });
  }, [properties, selected, sort]);

  function toggle(id: number) {
    setSelected((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      return [...prev, id];
    });
  }

  return (
    <main className="page">
      <div className="hero">
        <div>
          <h1>综合对比表</h1>
          <p>选 2 到 4 套，或直接查看全部备选。可按租金、步行、评分和风水分数排序。</p>
        </div>
      </div>
      {error ? <p className="notice">{error}</p> : null}
      <div className="toolbar">
        <button className="btn" onClick={() => setSelected(properties.filter((p) => p.status === "满意" || p.status === "待确认").map((p) => p.id))}>查看满意和待确认</button>
        <button className="btn" onClick={() => setSelected(properties.slice(0, 4).map((p) => p.id))}>选前 4 套</button>
        <select value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="rent">按月租</option>
          <option value="sqft">按面积</option>
          <option value="walk">按地铁步行</option>
          <option value="rating">按评分</option>
          <option value="score">按风水分数</option>
        </select>
      </div>
      <div className="tags" style={{ marginBottom: 14 }}>
        {properties.map((item) => (
          <button key={item.id} className={`tag ${selected.includes(item.id) ? "on" : ""}`} onClick={() => toggle(item.id)}>
            {item.unitNumber ? `${item.name} · ${item.unitNumber}` : item.name}
          </button>
        ))}
      </div>
      {rows.length < 2 ? <div className="panel empty">请至少选择两套房源。</div> : (
        <div className="panel matrix-wrap">
          <table className="matrix">
            <thead>
              <tr>
                <th>项目</th>
                {rows.map((item) => (
                  <th key={item.id}>
                    <Link href={`/properties/${item.id}`}>{item.name}</Link>
                    <CoverImage property={item} className="compare-thumb" />
                    {item.unitNumber ? <div className="unit-no">{item.unitNumber}</div> : null}
                    <ViewingBadge
                      property={item}
                      onSaved={(next) => setProperties((prev) => prev.map((row) => (row.id === next.id ? next : row)))}
                    />
                    {item.isSample ? <div className="pill sample">示例房源</div> : null}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>状态</td>
                {rows.map((item) => (
                  <td key={item.id}>
                    <StatusToggle
                      value={item.status}
                      onChange={(next) => {
                        setProperties((prev) => prev.map((row) => (row.id === item.id ? { ...row, status: next } : row)));
                        void api<{ property: Property }>(`/api/properties/${item.id}`, {
                          method: "PATCH",
                          body: JSON.stringify({ status: next }),
                        }).then((data) => {
                          setProperties((prev) => prev.map((row) => (row.id === item.id ? data.property : row)));
                        }).catch((err) => setError(err instanceof Error ? err.message : "保存失败"));
                      }}
                    />
                  </td>
                ))}
              </tr>
              <tr><td>门牌</td>{rows.map((item) => <td key={item.id}>{item.unitNumber || "—"}</td>)}</tr>
              <tr><td>看房</td>{rows.map((item) => <td key={item.id}>{item.viewingAt ? `${formatViewingBadge(item.viewingAt)}${item.viewingLocationNote ? ` · ${item.viewingLocationNote}` : ""}` : "未安排"}</td>)}</tr>
              <tr><td>月租</td>{rows.map((item) => <td key={item.id}>{money(item.monthlyRent)}/月</td>)}</tr>
              <tr><td>面积</td>{rows.map((item) => <td key={item.id}>{item.sizeSqft ?? "—"} sqft</td>)}</tr>
              <tr><td>单价</td>{rows.map((item) => <td key={item.id}>{item.pricePerSqft ? `S$${item.pricePerSqft.toFixed(2)}` : "—"}</td>)}</tr>
              <tr><td>地铁</td>{rows.map((item) => <td key={item.id}>{item.nearestMrt || "—"} · {item.walkMinutes ?? "—"} 分钟</td>)}</tr>
              <tr><td>评分</td>{rows.map((item) => <td key={item.id}>{item.rating ? `${item.rating} 星` : "—"}</td>)}</tr>
              <tr><td>风水</td>{rows.map((item) => <td key={item.id}>{item.fengShuiScore ?? "—"}<div className="meta">{item.fengShuiHeadline}</div></td>)}</tr>
              <tr><td>优点</td>{rows.map((item) => <td key={item.id}><NoteTags pros={item.pros} cons={[]} /></td>)}</tr>
              <tr><td>缺点</td>{rows.map((item) => <td key={item.id}><NoteTags pros={[]} cons={item.cons} /></td>)}</tr>
              <tr><td>备注</td>{rows.map((item) => <td key={item.id}>{item.notes || "—"}</td>)}</tr>
              <tr><td>中介</td>{rows.map((item) => <td key={item.id}>{item.agentName || "—"}<div className="meta">{item.agentPhone || ""}</div></td>)}</tr>
              <tr>
                <td>联系</td>
                {rows.map((item) => (
                  <td key={item.id}>
                    <div className="actions">
                      <WhatsAppButton phone={item.agentPhone} name={item.name} unitNumber={item.unitNumber} />
                      {item.listingUrl ? <a className="btn" href={item.listingUrl} target="_blank" rel="noreferrer">PropertyGuru</a> : <span className="meta">无房源链接</span>}
                    </div>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
