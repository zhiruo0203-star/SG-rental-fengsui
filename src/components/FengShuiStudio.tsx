"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { api, photoUrl } from "@/lib/client";
import {
  CHECKLIST_ITEMS,
  ROOM_LABEL,
  SITTINGS,
  analyzeFengShui,
  directionFromPoint,
  sectorStars,
  sittingMeta,
  type Checklist,
  type Pin,
  type RoomKind,
  type SittingId,
} from "@/lib/fengshui";
import type { Property } from "@/lib/types";

const ROOM_KINDS: RoomKind[] = ["door", "master", "bedroom", "kitchen", "bath", "balcony", "living"];

type RecordState = {
  northDeg: number;
  sitting: SittingId | null;
  floorplanPhotoId: number | null;
  pins: Pin[];
  checklist: Checklist;
  birthYear: number | null;
  gender: "男" | "女" | null;
};

export function FengShuiStudio({ property, onSaved }: { property: Property; onSaved: () => void }) {
  const stageRef = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<RecordState>({
    northDeg: 0,
    sitting: "坐北朝南",
    floorplanPhotoId: property.floorplanPhotoId,
    pins: [],
    checklist: {},
    birthYear: null,
    gender: null,
  });
  const [kind, setKind] = useState<RoomKind>("door");
  const [showGrid, setShowGrid] = useState(true);
  const [showStars, setShowStars] = useState(true);
  const [message, setMessage] = useState("");
  const dragPin = useRef<string | null>(null);

  useEffect(() => {
    api<{ fengshui: RecordState }>(`/api/properties/${property.id}/fengshui`)
      .then((data) => setState({
        northDeg: data.fengshui.northDeg ?? 0,
        sitting: data.fengshui.sitting ?? "坐北朝南",
        floorplanPhotoId: data.fengshui.floorplanPhotoId ?? property.floorplanPhotoId,
        pins: data.fengshui.pins ?? [],
        checklist: data.fengshui.checklist ?? {},
        birthYear: data.fengshui.birthYear,
        gender: data.fengshui.gender,
      }))
      .catch(() => undefined);
  }, [property.id, property.floorplanPhotoId]);

  const report = useMemo(
    () => analyzeFengShui({
      northDeg: state.northDeg,
      sitting: state.sitting,
      pins: state.pins,
      checklist: state.checklist,
      birthYear: state.birthYear,
      gender: state.gender,
    }),
    [state],
  );

  const sectors = sectorStars(state.sitting ?? "坐北朝南", state.northDeg);
  const planId = state.floorplanPhotoId ?? property.floorplanPhotoId;
  const planSrc = planId ? photoUrl(planId) : property.floorplanImageUrl;
  const ready = Boolean(planSrc) && state.pins.some((pin) => pin.kind === "door");

  function rotatePoint(x: number, y: number) {
    const rad = (state.northDeg * Math.PI) / 180;
    const dx = x - 50;
    const dy = y - 50;
    return {
      x: 50 + dx * Math.cos(rad) - dy * Math.sin(rad),
      y: 50 + dx * Math.sin(rad) + dy * Math.cos(rad),
    };
  }

  function pointFromEvent(event: React.PointerEvent) {
    const box = stageRef.current?.getBoundingClientRect();
    if (!box) return null;
    return {
      x: Math.max(0, Math.min(100, ((event.clientX - box.left) / box.width) * 100)),
      y: Math.max(0, Math.min(100, ((event.clientY - box.top) / box.height) * 100)),
    };
  }

  async function uploadPlan(file: File) {
    const form = new FormData();
    form.set("file", file);
    form.set("kind", "floorplan");
    const data = await api<{ photo: { id: number } }>(`/api/properties/${property.id}/photos`, { method: "POST", body: form });
    setState((prev) => ({ ...prev, floorplanPhotoId: data.photo.id }));
    onSaved();
  }

  return (
    <section id="fengshui" className="panel" style={{ padding: 16, marginTop: 16 }}>
      <div className="row">
        <div>
          <h2 style={{ margin: 0, fontFamily: "Noto Serif SC, serif" }}>户型图与风水罗盘</h2>
          <p className="meta">先上传户型图，再旋转罗盘让「北」对准图纸上的北方。点选房间后会自动算出九宫与八宅。</p>
        </div>
        <div className={`score ${!ready ? "mid" : report.score >= 68 ? "" : report.score >= 52 ? "mid" : "low"}`}>
          {ready ? report.score : "—"}
        </div>
      </div>

      <div className="studio" style={{ marginTop: 12 }}>
        <div>
          <div
            className="plan-stage"
            ref={stageRef}
            onPointerDown={(event) => {
              if ((event.target as HTMLElement).dataset.pin) return;
              const point = pointFromEvent(event);
              if (!point || !planSrc) return;
              setState((prev) => ({
                ...prev,
                pins: [...prev.pins, { id: `${kind}-${Date.now()}`, kind, x: point.x, y: point.y }],
              }));
            }}
            onPointerMove={(event) => {
              if (!dragPin.current) return;
              const point = pointFromEvent(event);
              if (!point) return;
              setState((prev) => ({
                ...prev,
                pins: prev.pins.map((pin) => (pin.id === dragPin.current ? { ...pin, ...point } : pin)),
              }));
            }}
            onPointerUp={() => {
              dragPin.current = null;
            }}
          >
            {planSrc ? <img src={planSrc} alt="户型图" /> : <div className="empty">请先上传户型图 PNG / JPG / WebP</div>}
            {planSrc && showGrid ? (
              <svg className="overlay" viewBox="0 0 100 100" preserveAspectRatio="none">
                <g transform={`rotate(${state.northDeg} 50 50)`} opacity="0.9">
                  <rect x="8" y="8" width="84" height="84" fill="rgba(251,247,238,0.18)" stroke="#C5A059" strokeWidth="0.45" />
                  <line x1="36" y1="8" x2="36" y2="92" stroke="#C5A059" strokeWidth="0.35" />
                  <line x1="64" y1="8" x2="64" y2="92" stroke="#C5A059" strokeWidth="0.35" />
                  <line x1="8" y1="36" x2="92" y2="36" stroke="#C5A059" strokeWidth="0.35" />
                  <line x1="8" y1="64" x2="92" y2="64" stroke="#C5A059" strokeWidth="0.35" />
                </g>
              </svg>
            ) : null}
            {planSrc && showGrid
              ? sectors.map((sector) => {
                  const rad = ((sector.centerAngle - 90) * Math.PI) / 180;
                  const x = 50 + Math.cos(rad) * 30;
                  const y = 50 + Math.sin(rad) * 30;
                  return (
                    <span
                      key={sector.direction}
                      className={`map-label ${showStars ? (sector.auspicious ? "good" : "bad") : ""}`}
                      style={{ left: `${x}%`, top: `${y}%` }}
                    >
                      {showStars ? `${sector.palace}·${sector.star}` : sector.palace}
                    </span>
                  );
                })
              : null}
            {planSrc && showGrid ? (
              <span className="map-label" style={{ left: "50%", top: "50%" }}>中宫</span>
            ) : null}
            {planSrc && showGrid ? (
              <span
                className="map-label north"
                style={{ left: `${rotatePoint(50, 8).x}%`, top: `${rotatePoint(50, 8).y}%` }}
              >
                北
              </span>
            ) : null}
            {state.pins.map((pin) => (
              <button
                key={pin.id}
                className="pin"
                data-pin="1"
                style={{ left: `${pin.x}%`, top: `${pin.y}%` }}
                onPointerDown={(event) => {
                  event.stopPropagation();
                  dragPin.current = pin.id;
                }}
                onDoubleClick={() => setState((prev) => ({ ...prev, pins: prev.pins.filter((item) => item.id !== pin.id) }))}
              >
                {ROOM_LABEL[pin.kind]}
              </button>
            ))}
          </div>
          <div className="actions">
            <label className="btn">
              上传户型图
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                hidden
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) void uploadPlan(file).catch((err) => setMessage(err instanceof Error ? err.message : "上传失败"));
                }}
              />
            </label>
            <button className="btn" onClick={() => setShowGrid((v) => !v)}>{showGrid ? "隐藏九宫格" : "显示九宫格"}</button>
            <button className="btn" onClick={() => setShowStars((v) => !v)}>{showStars ? "隐藏八宅" : "显示八宅"}</button>
          </div>
        </div>

        <div>
          <div className="tags">
            {ROOM_KINDS.map((item) => (
              <button key={item} className={`tag ${kind === item ? "on" : ""}`} onClick={() => setKind(item)}>
                {ROOM_LABEL[item]}
              </button>
            ))}
          </div>
          <p className="meta">当前点选：{ROOM_LABEL[kind]}。拖动标记可调整，双击删除。</p>

          <svg
            className="compass"
            viewBox="0 0 168 168"
            onPointerDown={(event) => {
              const svg = event.currentTarget;
              const move = (ev: PointerEvent) => {
                const box = svg.getBoundingClientRect();
                const dx = ev.clientX - (box.left + box.width / 2);
                const dy = ev.clientY - (box.top + box.height / 2);
                const deg = (Math.atan2(dx, -dy) * 180) / Math.PI;
                setState((prev) => ({ ...prev, northDeg: (deg + 360) % 360 }));
              };
              move(event.nativeEvent);
              const up = () => {
                window.removeEventListener("pointermove", move);
                window.removeEventListener("pointerup", up);
              };
              window.addEventListener("pointermove", move);
              window.addEventListener("pointerup", up);
            }}
          >
            <circle cx="84" cy="84" r="78" fill="#ffffff" stroke="#C5A059" strokeWidth="2" />
            <circle cx="84" cy="84" r="68" fill="none" stroke="#E8E2D5" />
            <g transform={`rotate(${state.northDeg} 84 84)`}>
              <polygon points="84,18 92,84 84,76 76,84" fill="#C5A059" />
            </g>
            {[
              ["北", 0, "#111111"],
              ["东", 90, "#5c5c5c"],
              ["南", 180, "#5c5c5c"],
              ["西", 270, "#5c5c5c"],
            ].map(([label, offset, color]) => {
              const rad = ((state.northDeg + Number(offset) - 90) * Math.PI) / 180;
              return (
                <text
                  key={String(label)}
                  x={84 + Math.cos(rad) * 58}
                  y={88 + Math.sin(rad) * 58}
                  textAnchor="middle"
                  fontSize="13"
                  fill={String(color)}
                >
                  {label}
                </text>
              );
            })}
          </svg>
          <label className="field">罗盘角度 {Math.round(state.northDeg)}°
            <input
              type="range"
              min={0}
              max={359}
              value={Math.round(state.northDeg)}
              onChange={(e) => setState((prev) => ({ ...prev, northDeg: Number(e.target.value) }))}
            />
          </label>

          <div className="tags" style={{ marginTop: 8 }}>
            {SITTINGS.map((item) => (
              <button
                key={item.id}
                className={`tag ${state.sitting === item.id ? "on" : ""}`}
                onClick={() => setState((prev) => ({ ...prev, sitting: item.id, northDeg: item.defaultNorthDeg }))}
              >
                {item.id}
              </button>
            ))}
          </div>
          <p className="meta">
            当前为{sittingMeta(state.sitting).gua}宅，{sittingMeta(state.sitting).group}。选择坐向时会把默认北方对齐到图纸，之后仍可再转罗盘校准。
          </p>

          <div className="tags">
            {CHECKLIST_ITEMS.map((item) => (
              <button
                key={item.key}
                className={`tag ${item.kind === "warn" ? "bad" : ""} ${state.checklist[item.key] ? "on" : ""}`}
                onClick={() => setState((prev) => ({
                  ...prev,
                  checklist: { ...prev.checklist, [item.key]: !prev.checklist[item.key] },
                }))}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="form-grid" style={{ marginTop: 10 }}>
            <label className="field">出生年（可选）
              <input
                type="number"
                value={state.birthYear ?? ""}
                onChange={(e) => setState((prev) => ({ ...prev, birthYear: e.target.value ? Number(e.target.value) : null }))}
              />
            </label>
            <label className="field">性别（可选）
              <select
                value={state.gender ?? ""}
                onChange={(e) => setState((prev) => ({ ...prev, gender: e.target.value === "男" || e.target.value === "女" ? e.target.value : null }))}
              >
                <option value="">不填</option>
                <option>男</option>
                <option>女</option>
              </select>
            </label>
          </div>

          <div className="report">
            <p><strong>{ready ? report.headline : "上传户型图并标出入户门后，这里会给出分数和说明。"}</strong></p>
            {report.kua ? <p className="meta">{report.kua.note} 命卦数 {report.kua.number}。</p> : null}
            <h3>吉位亮点</h3>
            <ul>{report.strengths.map((item) => <li key={item}>{item}</li>)}</ul>
            <h3>隐患提醒</h3>
            <ul>{report.warnings.map((item) => <li key={item}>{item}</li>)}</ul>
            <h3>租房友好化解建议</h3>
            <ul>{report.remedies.map((item) => <li key={item}>{item}</li>)}</ul>
            <h3>房间落宫</h3>
            <ul>
              {report.rooms.map((room) => (
                <li key={room.id}>
                  {room.label}：{room.direction === "C" ? "中宫" : `${room.palace}宫`} · {room.star}
                  {directionFromPoint(room.x, room.y, state.northDeg) ? "" : ""}
                </li>
              ))}
            </ul>
          </div>
          <button
            className="btn primary"
            disabled={!ready}
            onClick={async () => {
              await api(`/api/properties/${property.id}/fengshui`, {
                method: "PUT",
                body: JSON.stringify(state),
              });
              setMessage("风水报告已保存，分数会显示在清单和对比表上。");
              onSaved();
            }}
          >
            保存风水分析
          </button>
          {message ? <p className="notice ok">{message}</p> : null}
          <p className="meta">罗盘转动时分数会即时重算，保存后才会写回清单和对比表。此分析按传统八宅作租房参考，不构成专业意见。化解建议都限于屏风、门帘、绿植、灯光和家具摆位。</p>
        </div>
      </div>
    </section>
  );
}
