"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { CoverImage } from "@/components/CoverImage";
import { NoteTags } from "@/components/NoteTags";
import { StatusToggle } from "@/components/StatusToggle";
import { FengShuiStudio } from "@/components/FengShuiStudio";
import { PropertyForm } from "@/components/PropertyForm";
import { ViewingBadge } from "@/components/ViewingBadge";
import { WhatsAppButton } from "@/components/WhatsAppButton";
import { api, money, photoUrl, unitPrice } from "@/lib/client";
import { CON_TAGS, PRO_TAGS, type NoteItem, type Property } from "@/lib/types";

function NotesEditor({
  title,
  tags,
  items,
  bad,
  onChange,
}: {
  title: string;
  tags: string[];
  items: NoteItem[];
  bad?: boolean;
  onChange: (items: NoteItem[]) => void;
}) {
  const [custom, setCustom] = useState("");
  const texts = new Set(items.map((item) => item.text));
  return (
    <div className="panel" style={{ padding: 14 }}>
      <h3 style={{ marginTop: 0 }}>{title}</h3>
      <div className="tags">
        {tags.map((tag) => (
          <button
            key={tag}
            className={`tag ${bad ? "bad" : ""} ${texts.has(tag) ? "on" : ""}`}
            onClick={() => {
              if (texts.has(tag)) onChange(items.filter((item) => item.text !== tag));
              else onChange([...items, { id: `${tag}-${Date.now()}`, text: tag }]);
            }}
          >
            {tag}
          </button>
        ))}
      </div>
      <div className="actions">
        <input value={custom} onChange={(e) => setCustom(e.target.value)} placeholder="自定义一条" />
        <button
          className="btn"
          onClick={() => {
            if (!custom.trim()) return;
            onChange([...items, { id: `c-${Date.now()}`, text: custom.trim() }]);
            setCustom("");
          }}
        >
          加上
        </button>
      </div>
      <div className="tags" style={{ marginTop: 10 }}>
        {items.map((item) => <span key={item.id} className={`tag ${bad ? "bad on" : "on"}`}>{item.text}</span>)}
      </div>
    </div>
  );
}

export default function PropertyDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [property, setProperty] = useState<Property | null>(null);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(false);

  async function load() {
    try {
      const data = await api<{ property: Property }>(`/api/properties/${params.id}`);
      setProperty(data.property);
    } catch (err) {
      setError(err instanceof Error ? err.message : "读取失败");
    }
  }

  useEffect(() => {
    void load();
  }, [params.id]);

  if (error) return <main className="page"><p className="notice">{error}</p></main>;
  if (!property) return <main className="page"><p className="meta">正在打开房源…</p></main>;

  async function saveNotes(patch: Partial<Property>) {
    if (!property) return;
    const data = await api<{ property: Property }>(`/api/properties/${property.id}`, {
      method: "PATCH",
      body: JSON.stringify(patch),
    });
    setProperty(data.property);
  }

  return (
    <main className="page">
      <CoverImage property={property} className="detail-cover" />

      <div className="hero">
        <div>
          <h1>{property.name}</h1>
          {property.unitNumber ? <div className="unit-no" style={{ marginTop: 8 }}>{property.unitNumber}</div> : <p className="meta">门牌未填</p>}
          <div style={{ marginTop: 10 }}>
            <ViewingBadge property={property} onSaved={setProperty} />
          </div>
          <p>
            {property.isSample ? "示例房源 · " : ""}
            {property.propertyType} · {property.district || "邮区未填"} · {money(property.monthlyRent)}/月
            {property.pricePerSqft ? ` · ${unitPrice(property.pricePerSqft)}/sqft` : ""}
          </p>
          <div style={{ marginTop: 10 }}>
            <StatusToggle
              value={property.status}
              onChange={(next) => {
                setProperty({ ...property, status: next });
                void api<{ property: Property }>(`/api/properties/${property.id}`, {
                  method: "PATCH",
                  body: JSON.stringify({ status: next }),
                }).then((data) => setProperty(data.property)).catch(() => void load());
              }}
            />
          </div>
        </div>
        <div className="actions">
          <WhatsAppButton phone={property.agentPhone} name={property.name} unitNumber={property.unitNumber} />
          <button className="btn" onClick={() => setEditing((v) => !v)}>{editing ? "收起编辑" : "编辑资料"}</button>
          <Link className="btn" href="/compare">去对比</Link>
        </div>
      </div>

      {editing ? (
        <PropertyForm
          initial={property}
          submitLabel="保存修改"
          onSubmit={async (value) => {
            const data = await api<{ property: Property }>(`/api/properties/${property.id}`, {
              method: "PATCH",
              body: JSON.stringify(value),
            });
            setProperty(data.property);
            setEditing(false);
          }}
        />
      ) : (
        <section className="panel" style={{ padding: 16 }}>
          <div className="meta">
            <span>{property.unitNumber || "门牌未填"}</span>
            <span>{property.nearestMrt || "地铁未填"} {property.walkMinutes != null ? `${property.walkMinutes} 分钟` : ""}</span>
            <span>{property.sizeSqft ?? "—"} sqft</span>
            <span>{property.bedrooms ?? "—"} 房 {property.bathrooms ?? "—"} 卫</span>
            <span>{property.furnishing || "家具未填"}</span>
            <span>{property.leaseTerm || "租期未填"}</span>
            <span>入住 {property.moveInDate || "未填"}</span>
            <span>{property.rating ? `${property.rating} 星` : "尚未评分"}</span>
            <span>{property.fengShuiScore != null ? `风水 ${property.fengShuiScore}` : "未做风水"}</span>
          </div>
          <NoteTags pros={property.pros} cons={property.cons} />
          {property.notes ? <p className="meta">{property.notes}</p> : null}
          {property.floorplanImageUrl || property.floorplanPhotoId ? (
            <div className="floorplan-preview">
              <img
                src={property.floorplanPhotoId ? photoUrl(property.floorplanPhotoId) : property.floorplanImageUrl || ""}
                alt={`${property.name} 户型图`}
              />
              <a className="btn primary" href="#fengshui">打开风水罗盘</a>
            </div>
          ) : null}
          {property.fengShuiHeadline ? <p>{property.fengShuiHeadline}</p> : null}
          {property.description ? <p>{property.description}</p> : null}
          {property.viewingLocationNote ? <p className="meta">集合地点：{property.viewingLocationNote}</p> : null}
          {property.viewingNotes ? <p className="meta">看房备注：{property.viewingNotes}</p> : null}
          {property.agentName || property.agentPhone ? <p className="meta">中介：{property.agentName || "未填"} {property.agentPhone || ""}</p> : null}
          <div className="actions">
            <WhatsAppButton phone={property.agentPhone} name={property.name} unitNumber={property.unitNumber} />
            {property.listingUrl ? <a className="btn" href={property.listingUrl} target="_blank" rel="noreferrer">打开原房源链接</a> : null}
          </div>
        </section>
      )}

      <div className="grid" style={{ marginTop: 16 }}>
        <NotesEditor title="优点" tags={PRO_TAGS} items={property.pros} onChange={(pros) => void saveNotes({ pros })} />
        <NotesEditor title="缺点" tags={CON_TAGS} items={property.cons} bad onChange={(cons) => void saveNotes({ cons })} />
      </div>

      <section className="panel" style={{ padding: 16, marginTop: 16 }}>
        <h3 style={{ marginTop: 0 }}>照片</h3>
        <div className="tags">
          {property.photos.filter((photo) => photo.kind !== "floorplan").map((photo) => (
            <div key={photo.id}>
              <img src={photoUrl(photo.id)} alt={photo.filename} style={{ width: 140, height: 100, objectFit: "cover", borderRadius: 12 }} />
              <button className="btn danger" onClick={async () => {
                await api(`/api/photos/${photo.id}`, { method: "DELETE" });
                await load();
              }}>删除</button>
            </div>
          ))}
        </div>
        <label className="btn" style={{ display: "inline-block", marginTop: 10, marginRight: 8 }}>
          上传封面
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            hidden
            onChange={async (event) => {
              const file = event.target.files?.[0];
              if (!file) return;
              const form = new FormData();
              form.set("file", file);
              form.set("kind", "cover");
              await api(`/api/properties/${property.id}/photos`, { method: "POST", body: form });
              await load();
            }}
          />
        </label>
        <label className="btn" style={{ display: "inline-block", marginTop: 10 }}>
          上传照片
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            hidden
            onChange={async (event) => {
              const file = event.target.files?.[0];
              if (!file) return;
              const form = new FormData();
              form.set("file", file);
              form.set("kind", "photo");
              await api(`/api/properties/${property.id}/photos`, { method: "POST", body: form });
              await load();
            }}
          />
        </label>
      </section>

      <FengShuiStudio property={property} onSaved={() => void load()} />

      <div className="actions" style={{ marginTop: 16 }}>
        <button
          className="btn danger"
          onClick={async () => {
            await api(`/api/properties/${property.id}`, { method: "DELETE" });
            router.push("/");
          }}
        >
          删除这套房源
        </button>
      </div>
    </main>
  );
}
