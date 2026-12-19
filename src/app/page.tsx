"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { WhatsAppButton } from "@/components/WhatsAppButton";
import { api, money, photoUrl, unitPrice } from "@/lib/client";
import { DISTRICTS, PROPERTY_TYPES, STATUSES, type Property } from "@/lib/types";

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

  const hasSamples = properties.some((item) => item.isSample);

  return (
    <main className="page">
      <div className="hero">
        <div>
          <h1>看房清单</h1>
          <p>租金、地铁、优缺点和风水分数放在同一张卡片上，避免看完就混在一起。</p>
        </div>
        <Link className="btn primary" href="/properties/new">新增房源</Link>
      </div>

      {!loaded ? <div className="panel empty">正在打开看房清单…</div> : hasSamples ? (
        <div className="notice">
          下面带有「示例房源」的是练习数据，方便先试对比表和风水罗盘。
          <button
            className="btn amber"
            style={{ marginLeft: 10 }}
            onClick={async () => {
              const data = await api<{ properties: Property[] }>("/api/samples", {
                method: "POST",
                body: JSON.stringify({ action: "clear" }),
              });
              setProperties(data.properties);
            }}
          >
            一键清除示例
          </button>
        </div>
      ) : (
        <div className="notice ok">
          示例已清除。
          <button
            className="btn"
            style={{ marginLeft: 10 }}
            onClick={async () => {
              const data = await api<{ properties: Property[] }>("/api/samples", {
                method: "POST",
                body: JSON.stringify({ action: "restore" }),
              });
              setProperties(data.properties);
            }}
          >
            恢复示例房源
          </button>
        </div>
      )}

      <div className="toolbar">
        <input placeholder="搜索楼盘、门牌或地铁" value={query} onChange={(e) => setQuery(e.target.value)} />
        <select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option>全部</option>
          {STATUSES.map((item) => <option key={item}>{item}</option>)}
        </select>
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
              {item.coverPhotoId ? (
                <img className="cover" src={photoUrl(item.coverPhotoId)} alt={item.name} />
              ) : (
                <div className="cover" />
              )}
              <div className="card-body">
                <div className="row">
                  <h2>{item.name}</h2>
                  {item.isSample ? <span className="pill sample">示例房源</span> : null}
                </div>
                {item.unitNumber ? <div className="unit-no">{item.unitNumber}</div> : <div className="meta">门牌未填</div>}
                <div className="meta">
                  <span className="pill">{item.status}</span>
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
                <div className="meta">优点：{item.pros.map((p) => p.text).join("、") || "还没记"}</div>
                <div className="actions">
                  <Link className="btn primary" href={`/properties/${item.id}`}>打开</Link>
                  <Link className="btn" href={`/properties/${item.id}#fengshui`}>风水</Link>
                  <WhatsAppButton phone={item.agentPhone} name={item.name} unitNumber={item.unitNumber} />
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </main>
  );
}
