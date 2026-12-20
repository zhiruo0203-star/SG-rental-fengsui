"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { CoverImage } from "@/components/CoverImage";
import { NoteTags } from "@/components/NoteTags";
import { StatusToggle } from "@/components/StatusToggle";
import { ViewingBadge } from "@/components/ViewingBadge";
import { WhatsAppButton } from "@/components/WhatsAppButton";
import { api, money, unitPrice } from "@/lib/client";
import { DISTRICTS, PROPERTY_TYPES, STATUSES, type Property, type Status } from "@/lib/types";

export default function HomePage() {
  const [properties, setProperties] = useState<Property[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("全部");
  const [district, setDistrict] = useState("全部");
  const [type, setType] = useState("全部");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("updated");

  async function load() {
    try {
      const data = await api<{ properties: Property[] }>("/api/properties");
      setProperties(data.properties);
    } catch (err) {
      setError(err instanceof Error ? err.message : "读取失败");
    } finally {
      setLoaded(true);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  const visible = useMemo(() => {
    const filtered = properties.filter((item) => {
      if (status !== "全部" && item.status !== status) return false;
      if (district !== "全部" && item.district !== district) return false;
      if (type !== "全部" && item.propertyType !== type) return false;
      if (query && !`${item.name} ${item.unitNumber} ${item.nearestMrt} ${item.address}`.toLowerCase().includes(query.toLowerCase())) return false;
      return true;
    });
    return filtered.sort((a, b) => {
      if (sort === "rent") return (a.monthlyRent ?? 1e9) - (b.monthlyRent ?? 1e9);
      if (sort === "score") return (b.fengShuiScore ?? -1) - (a.fengShuiScore ?? -1);
      if (sort === "rating") return (b.rating ?? -1) - (a.rating ?? -1);
      return b.updatedAt.localeCompare(a.updatedAt);
    });
  }, [properties, status, district, type, query, sort]);

  return (
    <main className="page">
      <div className="hero">
        <div>
          <h1>看房清单</h1>
          <p>租金、地铁、优缺点和风水分数放在同一张卡片上，避免看完就混在一起。</p>
        </div>
        <Link className="btn primary" href="/properties/new">新增房源</Link>
      </div>

      {!loaded ? <div className="panel empty">正在打开看房清单…</div> : null}

      <div className="toolbar">
        <input placeholder="搜索楼盘、门牌或地铁" value={query} onChange={(e) => setQuery(e.target.value)} />
        <div className="status-toggle" role="group" aria-label="按状态筛选">
          {["全部", ...STATUSES].map((item) => (
            <button
              key={item}
              type="button"
              className={`status-toggle-btn ${item === "满意" ? "good" : item === "淘汰" ? "out" : "wait"} ${status === item ? "on" : ""}`}
              onClick={() => setStatus(item)}
            >
              {item}
            </button>
          ))}
        </div>
        <select value={district} onChange={(e) => setDistrict(e.target.value)}>
          <option>全部</option>
          {DISTRICTS.map((item) => <option key={item}>{item}</option>)}
        </select>
        <select value={type} onChange={(e) => setType(e.target.value)}>
          <option>全部</option>
          {PROPERTY_TYPES.map((item) => <option key={item}>{item}</option>)}
        </select>
        <select value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="updated">最近更新</option>
          <option value="rent">月租从低到高</option>
          <option value="score">风水分数</option>
          <option value="rating">个人评分</option>
        </select>
      </div>

      {error ? <p className="notice">{error}</p> : null}
      {visible.length === 0 ? <div className="panel empty">还没有符合条件的房源。</div> : null}

      <div className="grid">
        {visible.map((item) => {
          return (
            <article className="card" key={item.id}>
              <CoverImage property={item} className="cover" />
              <div className="card-body">
                <div className="row">
                  <h2>{item.name}</h2>
                  {item.isSample ? <span className="pill sample">示例房源</span> : null}
                </div>
                <ViewingBadge
                  property={item}
                  onSaved={(next) => setProperties((prev) => prev.map((row) => (row.id === next.id ? next : row)))}
                />
                {item.unitNumber ? <div className="unit-no">{item.unitNumber}</div> : <div className="meta">门牌未填</div>}
                <StatusToggle
                  value={item.status}
                  onChange={(next: Status) => {
                    setProperties((prev) => prev.map((row) => (row.id === item.id ? { ...row, status: next } : row)));
                    void api<{ property: Property }>(`/api/properties/${item.id}`, {
                      method: "PATCH",
                      body: JSON.stringify({ status: next }),
                    }).then((data) => {
                      setProperties((prev) => prev.map((row) => (row.id === item.id ? data.property : row)));
                    }).catch(() => {
                      void load();
                    });
                  }}
                />
                <div className="meta">
                  <span>{item.propertyType}</span>
                  <span>{item.district || "邮区未填"}</span>
                  <span>{item.nearestMrt || "地铁未填"}{item.walkMinutes != null ? ` · ${item.walkMinutes} 分钟` : ""}</span>
                </div>
                <div className="row">
                  <div className="price">{money(item.monthlyRent)}<span style={{ fontSize: 13, fontWeight: 500 }}>/月</span></div>
                  <div className="meta">{item.sizeSqft ? `${item.sizeSqft} sqft` : "面积未填"} · {item.pricePerSqft ? `${unitPrice(item.pricePerSqft)}/sqft` : "单价未算"}</div>
                </div>
                <div className="row">
                  <span className="stars">{item.rating ? "★".repeat(item.rating) : "尚未评分"}</span>
                  {item.fengShuiScore != null ? (
                    <span className={`pill ${item.fengShuiScore >= 68 ? "jade" : "warn"}`}>风水 {item.fengShuiScore}</span>
                  ) : (
                    <span className="pill">未做风水</span>
                  )}
                </div>
                {item.fengShuiHeadline ? <div className="meta">{item.fengShuiHeadline}</div> : null}
                <NoteTags pros={item.pros} cons={item.cons} />
                {item.notes ? <div className="meta">{item.notes}</div> : null}
                <div className="actions">
                  <Link className="btn primary" href={`/properties/${item.id}`}>打开</Link>
                  <Link className="btn" href={`/properties/${item.id}#fengshui`}>风水</Link>
                  <WhatsAppButton phone={item.agentPhone} name={item.name} unitNumber={item.unitNumber} />
                  {item.listingUrl ? <a className="btn" href={item.listingUrl} target="_blank" rel="noreferrer">PropertyGuru</a> : null}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </main>
  );
}
