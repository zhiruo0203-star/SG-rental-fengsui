import { sql } from "./db";
import type { Viewer } from "./auth";
import {
  analyzeFengShui,
  type Checklist,
  type FengShuiReport,
  type Pin,
  type SittingId,
  SITTINGS,
} from "./fengshui";
import { getProperty } from "./properties";

export type FengShuiRecord = {
  propertyId: number;
  northDeg: number;
  sitting: SittingId | null;
  floorplanPhotoId: number | null;
  pins: Pin[];
  checklist: Checklist;
  birthYear: number | null;
  gender: "男" | "女" | null;
  report: FengShuiReport | null;
};

type Row = {
  property_id: string | number;
  north_deg: string | number;
  sitting: string | null;
  floorplan_photo_id: string | number | null;
  pins: Pin[] | string;
  checklist: Checklist | string;
  birth_year: number | null;
  gender: "男" | "女" | null;
  report: FengShuiReport | string | null;
};

function parseJson<T>(value: T | string | null, fallback: T): T {
  if (value == null) return fallback;
  if (typeof value === "string") {
    try {
      return JSON.parse(value) as T;
    } catch {
      return fallback;
    }
  }
  return value;
}

function mapRow(row: Row): FengShuiRecord {
  return {
    propertyId: Number(row.property_id),
    northDeg: Number(row.north_deg),
    sitting: (row.sitting as SittingId | null) ?? null,
    floorplanPhotoId: row.floorplan_photo_id == null ? null : Number(row.floorplan_photo_id),
    pins: parseJson(row.pins, []),
    checklist: parseJson(row.checklist, {}),
    birthYear: row.birth_year,
    gender: row.gender,
    report: parseJson(row.report, null),
  };
}

export async function getFengShui(viewer: Viewer, propertyId: number): Promise<FengShuiRecord | null> {
  const property = await getProperty(viewer, propertyId);
  if (!property) return null;
  const rows = await sql<Row>(
    `select * from fengshui where property_id=$1 and owner_sub=$2 and stage=$3`,
    [propertyId, viewer.sub, viewer.stage],
  );
  if (rows[0]) {
    const record = mapRow(rows[0]);
    if (!record.floorplanPhotoId && property.floorplanPhotoId) record.floorplanPhotoId = property.floorplanPhotoId;
    return record;
  }
  return {
    propertyId,
    northDeg: 0,
    sitting: "坐北朝南",
    floorplanPhotoId: property.floorplanPhotoId,
    pins: [],
    checklist: {},
    birthYear: null,
    gender: null,
    report: null,
  };
}

function cleanPins(value: unknown): Pin[] {
  if (!Array.isArray(value)) return [];
  const kinds = new Set(["door", "master", "bedroom", "kitchen", "bath", "balcony", "living"]);
  return value.slice(0, 20).flatMap((item, index) => {
    if (!item || typeof item !== "object") return [];
    const kind = (item as Pin).kind;
    const x = Number((item as Pin).x);
    const y = Number((item as Pin).y);
    if (!kinds.has(kind) || !Number.isFinite(x) || !Number.isFinite(y)) return [];
    return [{
      id: typeof (item as Pin).id === "string" ? (item as Pin).id.slice(0, 40) : `p${index}`,
      kind,
      x: Math.max(0, Math.min(100, x)),
      y: Math.max(0, Math.min(100, y)),
    }];
  });
}

function cleanChecklist(value: unknown): Checklist {
  const src = value && typeof value === "object" ? (value as Checklist) : {};
  const keys: Array<keyof Checklist> = [
    "chuanTang",
    "doorBath",
    "doorKitchen",
    "doorBedroom",
    "kitchenBathNear",
    "kitchenBathCenter",
    "missingCorner",
    "westSun",
    "roadRush",
    "sharpCorner",
    "powerLine",
    "lightAir",
  ];
  const out: Checklist = {};
  for (const key of keys) out[key] = Boolean(src[key]);
  return out;
}

export async function saveFengShui(
  viewer: Viewer,
  propertyId: number,
  input: {
    northDeg?: number;
    sitting?: string | null;
    floorplanPhotoId?: number | null;
    pins?: unknown;
    checklist?: unknown;
    birthYear?: number | null;
    gender?: string | null;
  },
): Promise<FengShuiRecord | null> {
  const property = await getProperty(viewer, propertyId);
  if (!property) return null;

  const sitting = SITTINGS.some((s) => s.id === input.sitting) ? (input.sitting as SittingId) : "坐北朝南";
  const northDeg = Number.isFinite(Number(input.northDeg)) ? ((Number(input.northDeg) % 360) + 360) % 360 : 0;
  const pins = cleanPins(input.pins);
  const checklist = cleanChecklist(input.checklist);
  const birthYear =
    input.birthYear && input.birthYear >= 1920 && input.birthYear <= 2020 ? Math.trunc(input.birthYear) : null;
  const gender = input.gender === "男" || input.gender === "女" ? input.gender : null;
  let floorplanPhotoId = input.floorplanPhotoId ?? property.floorplanPhotoId;
  if (floorplanPhotoId) {
    const owned = property.photos.some((p) => p.id === floorplanPhotoId);
    if (!owned) floorplanPhotoId = property.floorplanPhotoId;
  }

  const report = analyzeFengShui({ northDeg, sitting, pins, checklist, birthYear, gender });

  await sql(
    `insert into fengshui (
      property_id, owner_sub, stage, north_deg, sitting, floorplan_photo_id, pins, checklist, birth_year, gender, report, updated_at
    ) values ($1,$2,$3,$4,$5,$6,$7::jsonb,$8::jsonb,$9,$10,$11::jsonb, now())
    on conflict (property_id) do update set
      north_deg=excluded.north_deg,
      sitting=excluded.sitting,
      floorplan_photo_id=excluded.floorplan_photo_id,
      pins=excluded.pins,
      checklist=excluded.checklist,
      birth_year=excluded.birth_year,
      gender=excluded.gender,
      report=excluded.report,
      updated_at=now()
    where fengshui.owner_sub=$2 and fengshui.stage=$3`,
    [
      propertyId,
      viewer.sub,
      viewer.stage,
      northDeg,
      sitting,
      floorplanPhotoId,
      JSON.stringify(pins),
      JSON.stringify(checklist),
      birthYear,
      gender,
      JSON.stringify(report),
    ],
  );

  await sql(
    `update properties set feng_shui_score=$4, feng_shui_headline=$5, updated_at=now()
     where id=$1 and owner_sub=$2 and stage=$3`,
    [propertyId, viewer.sub, viewer.stage, report.score, report.headline],
  );

  return getFengShui(viewer, propertyId);
}
