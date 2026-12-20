import { sql } from "./db";
import type { Viewer } from "./auth";
import {
  DISTRICTS,
  FURNISHINGS,
  LEASE_TERMS,
  PROPERTY_TYPES,
  STATUSES,
  type NoteItem,
  type PhotoMeta,
  type Property,
  type PropertyInput,
  type PropertyType,
  type Status,
} from "./types";
import { normalizeAgentContact, normalizeSgPhone } from "./phone";
import { cleanViewingAt } from "./viewing";
import { extractListingUrl } from "./extract";
import { safeCoverImageUrl } from "./covers";
import { sniffImage } from "./images";

type PropertyRow = {
  id: string | number;
  is_sample: boolean;
  name: string;
  unit_number: string | null;
  property_type: string;
  district: string | null;
  nearest_mrt: string | null;
  walk_minutes: number | null;
  monthly_rent: string | number | null;
  size_sqft: string | number | null;
  bedrooms: string | number | null;
  bathrooms: string | number | null;
  lease_term: string | null;
  move_in_date: string | Date | null;
  furnishing: string | null;
  status: string;
  rating: number | null;
  agent_name: string | null;
  agent_phone: string | null;
  listing_url: string | null;
  cover_image_url: string | null;
  floorplan_image_url: string | null;
  address: string | null;
  description: string | null;
  notes: string | null;
  pros: NoteItem[] | string;
  cons: NoteItem[] | string;
  viewing_notes: string | null;
  viewing_at: string | null;
  viewing_location_note: string | null;
  feng_shui_score: number | null;
  feng_shui_headline: string | null;
  created_at: string | Date;
  updated_at: string | Date;
};

function num(value: string | number | null | undefined): number | null {
  if (value === null || value === undefined || value === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function asNotes(value: NoteItem[] | string | null): NoteItem[] {
  if (!value) return [];
  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value) as NoteItem[];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return Array.isArray(value) ? value : [];
}

function isoDate(value: string | Date | null): string | null {
  if (!value) return null;
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value).slice(0, 10);
}

function isoTime(value: string | Date): string {
  if (value instanceof Date) return value.toISOString();
  return String(value);
}

export function pricePerSqft(rent: number | null, sqft: number | null): number | null {
  if (!rent || !sqft || sqft <= 0) return null;
  return Math.round((rent / sqft) * 100) / 100;
}

function mapProperty(row: PropertyRow, photos: PhotoMeta[]): Property {
  const monthlyRent = num(row.monthly_rent);
  const sizeSqft = num(row.size_sqft);
  const cover = photos.find((p) => p.kind === "cover") ?? photos.find((p) => p.kind === "photo") ?? photos[0] ?? null;
  const floor = photos.find((p) => p.kind === "floorplan") ?? null;
  return {
    id: Number(row.id),
    isSample: Boolean(row.is_sample),
    name: row.name,
    unitNumber: row.unit_number,
    propertyType: row.property_type as PropertyType,
    district: row.district,
    nearestMrt: row.nearest_mrt,
    walkMinutes: row.walk_minutes,
    monthlyRent,
    sizeSqft,
    pricePerSqft: pricePerSqft(monthlyRent, sizeSqft),
    bedrooms: num(row.bedrooms),
    bathrooms: num(row.bathrooms),
    leaseTerm: row.lease_term,
    moveInDate: isoDate(row.move_in_date),
    furnishing: row.furnishing,
    status: row.status as Status,
    rating: row.rating,
    agentName: row.agent_name,
    agentPhone: row.agent_phone,
    listingUrl: row.listing_url,
    coverImageUrl: row.cover_image_url,
    floorplanImageUrl: row.floorplan_image_url,
    address: row.address,
    description: row.description,
    notes: row.notes,
    pros: asNotes(row.pros),
    cons: asNotes(row.cons),
    viewingNotes: row.viewing_notes,
    viewingAt: cleanViewingAt(row.viewing_at),
    viewingLocationNote: row.viewing_location_note,
    fengShuiScore: row.feng_shui_score,
    fengShuiHeadline: row.feng_shui_headline,
    coverPhotoId: cover?.id ?? null,
    floorplanPhotoId: floor?.id ?? null,
    photos,
    createdAt: isoTime(row.created_at),
    updatedAt: isoTime(row.updated_at),
  };
}

async function photosFor(viewer: Viewer, propertyIds: number[]): Promise<Map<number, PhotoMeta[]>> {
  const map = new Map<number, PhotoMeta[]>();
  if (propertyIds.length === 0) return map;
  const rows = await sql<{ id: string | number; property_id: string | number; kind: PhotoMeta["kind"]; mime: string; filename: string }>(
    `select id, property_id, kind, mime, filename
     from photos
     where owner_sub = $1 and stage = $2
     order by id`,
    [viewer.sub, viewer.stage],
  );
  const wanted = new Set(propertyIds);
  for (const row of rows) {
    const pid = Number(row.property_id);
    if (!wanted.has(pid)) continue;
    const list = map.get(pid) ?? [];
    list.push({ id: Number(row.id), kind: row.kind, mime: row.mime, filename: row.filename });
    map.set(pid, list);
  }
  return map;
}

export async function listProperties(viewer: Viewer): Promise<Property[]> {
  const rows = await sql<PropertyRow>(
    `select * from properties where owner_sub = $1 and stage = $2 order by updated_at desc, id desc`,
    [viewer.sub, viewer.stage],
  );
  const photos = await photosFor(
    viewer,
    rows.map((r) => Number(r.id)),
  );
  return rows.map((row) => mapProperty(row, photos.get(Number(row.id)) ?? []));
}

export async function getProperty(viewer: Viewer, id: number): Promise<Property | null> {
  const rows = await sql<PropertyRow>(
    `select * from properties where id = $1 and owner_sub = $2 and stage = $3`,
    [id, viewer.sub, viewer.stage],
  );
  if (!rows[0]) return null;
  const photos = await photosFor(viewer, [id]);
  return mapProperty(rows[0], photos.get(id) ?? []);
}

function cleanText(value: unknown, max: number): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  return trimmed.slice(0, max);
}

function cleanNotes(value: unknown): NoteItem[] {
  if (!Array.isArray(value)) return [];
  return value
    .slice(0, 30)
    .map((item, index) => {
      const text = typeof item === "string" ? item : typeof item?.text === "string" ? item.text : "";
      const id = typeof item?.id === "string" && item.id ? item.id.slice(0, 40) : `n${index}`;
      return { id, text: text.trim().slice(0, 80) };
    })
    .filter((item) => item.text);
}

export function validatePropertyInput(input: PropertyInput, partial = false): { ok: true; value: Required<Pick<PropertyInput, "name">> & PropertyInput } | { ok: false; error: string } {
  const name = cleanText(input.name, 120);
  if (!partial && !name) return { ok: false, error: "请填写楼盘或房屋名称。" };
  if (input.propertyType && !PROPERTY_TYPES.includes(input.propertyType as PropertyType)) {
    return { ok: false, error: "房屋类型无效。" };
  }
  if (input.status && !STATUSES.includes(input.status as Status)) return { ok: false, error: "看房状态无效。" };
  if (input.district && !DISTRICTS.includes(input.district)) return { ok: false, error: "邮区须为 D01 至 D28。" };
  if (input.furnishing && !FURNISHINGS.includes(input.furnishing as (typeof FURNISHINGS)[number])) {
    return { ok: false, error: "家具配置无效。" };
  }
  if (input.leaseTerm && !LEASE_TERMS.includes(input.leaseTerm as (typeof LEASE_TERMS)[number])) {
    return { ok: false, error: "租期须为 1年 或 2年。" };
  }
  if (input.rating != null && (input.rating < 1 || input.rating > 5 || !Number.isInteger(input.rating))) {
    return { ok: false, error: "评分须为 1 到 5 星。" };
  }
  if (input.listingUrl && !extractListingUrl(input.listingUrl) && !/^https:\/\/example\.invalid\//.test(input.listingUrl)) {
    // allow empty; non-allowlisted URLs are dropped rather than stored as open links
  }
  return {
    ok: true,
    value: {
      ...input,
      name: name ?? input.name,
      agentPhone: input.agentPhone ? normalizeAgentContact(input.agentPhone) : null,
      listingUrl: input.listingUrl ? extractListingUrl(input.listingUrl) : null,
      coverImageUrl: input.coverImageUrl ? safeCoverImageUrl(input.coverImageUrl) : null,
      floorplanImageUrl: input.floorplanImageUrl ? safeCoverImageUrl(input.floorplanImageUrl) : null,
    },
  };
}

export async function countProperties(viewer: Viewer): Promise<number> {
  const rows = await sql<{ n: string | number }>(
    `select count(*)::int as n from properties where owner_sub = $1 and stage = $2`,
    [viewer.sub, viewer.stage],
  );
  return Number(rows[0]?.n ?? 0);
}

export async function createProperty(viewer: Viewer, input: PropertyInput, isSample = false): Promise<Property> {
  const checked = validatePropertyInput(input);
  if (!checked.ok) throw new Error(checked.error);
  const v = checked.value;
  const rows = await sql<PropertyRow>(
    `insert into properties (
      owner_sub, stage, is_sample, name, unit_number, property_type, district, nearest_mrt, walk_minutes,
      monthly_rent, size_sqft, bedrooms, bathrooms, lease_term, move_in_date, furnishing, status,
      rating, agent_name, agent_phone, listing_url, cover_image_url, floorplan_image_url, address, description, notes, pros, cons, viewing_notes,
      viewing_at, viewing_location_note
    ) values (
      $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,$25,$26,$27::jsonb,$28::jsonb,$29,$30,$31
    ) returning *`,
    [
      viewer.sub,
      viewer.stage,
      isSample,
      v.name,
      cleanText(v.unitNumber, 40),
      v.propertyType && PROPERTY_TYPES.includes(v.propertyType as PropertyType) ? v.propertyType : "Condo",
      v.district || null,
      cleanText(v.nearestMrt, 60),
      v.walkMinutes ?? null,
      v.monthlyRent ?? null,
      v.sizeSqft ?? null,
      v.bedrooms ?? null,
      v.bathrooms ?? null,
      v.leaseTerm || null,
      v.moveInDate || null,
      v.furnishing || null,
      v.status && STATUSES.includes(v.status as Status) ? v.status : "待确认",
      v.rating ?? null,
      cleanText(v.agentName, 60),
      v.agentPhone || null,
      v.listingUrl || null,
      v.coverImageUrl || null,
      v.floorplanImageUrl || null,
      cleanText(v.address, 200),
      cleanText(v.description, 4000),
      cleanText(v.notes, 2000),
      JSON.stringify(cleanNotes(v.pros)),
      JSON.stringify(cleanNotes(v.cons)),
      cleanText(v.viewingNotes, 500),
      cleanViewingAt(v.viewingAt),
      cleanText(v.viewingLocationNote, 200),
    ],
  );
  return mapProperty(rows[0], []);
}

export async function updateProperty(viewer: Viewer, id: number, input: PropertyInput): Promise<Property | null> {
  const existing = await getProperty(viewer, id);
  if (!existing) return null;
  const merged: PropertyInput = {
    name: input.name ?? existing.name,
    unitNumber: input.unitNumber === undefined ? existing.unitNumber : input.unitNumber,
    propertyType: input.propertyType ?? existing.propertyType,
    district: input.district === undefined ? existing.district : input.district,
    nearestMrt: input.nearestMrt === undefined ? existing.nearestMrt : input.nearestMrt,
    walkMinutes: input.walkMinutes === undefined ? existing.walkMinutes : input.walkMinutes,
    monthlyRent: input.monthlyRent === undefined ? existing.monthlyRent : input.monthlyRent,
    sizeSqft: input.sizeSqft === undefined ? existing.sizeSqft : input.sizeSqft,
    bedrooms: input.bedrooms === undefined ? existing.bedrooms : input.bedrooms,
    bathrooms: input.bathrooms === undefined ? existing.bathrooms : input.bathrooms,
    leaseTerm: input.leaseTerm === undefined ? existing.leaseTerm : input.leaseTerm,
    moveInDate: input.moveInDate === undefined ? existing.moveInDate : input.moveInDate,
    furnishing: input.furnishing === undefined ? existing.furnishing : input.furnishing,
    status: input.status ?? existing.status,
    rating: input.rating === undefined ? existing.rating : input.rating,
    agentName: input.agentName === undefined ? existing.agentName : input.agentName,
    agentPhone: input.agentPhone === undefined ? existing.agentPhone : input.agentPhone,
    listingUrl: input.listingUrl === undefined ? existing.listingUrl : input.listingUrl,
    coverImageUrl: input.coverImageUrl === undefined ? existing.coverImageUrl : input.coverImageUrl,
    floorplanImageUrl: input.floorplanImageUrl === undefined ? existing.floorplanImageUrl : input.floorplanImageUrl,
    address: input.address === undefined ? existing.address : input.address,
    description: input.description === undefined ? existing.description : input.description,
    notes: input.notes === undefined ? existing.notes : input.notes,
    pros: input.pros ?? existing.pros,
    cons: input.cons ?? existing.cons,
    viewingNotes: input.viewingNotes === undefined ? existing.viewingNotes : input.viewingNotes,
    viewingAt: input.viewingAt === undefined ? existing.viewingAt : input.viewingAt,
    viewingLocationNote: input.viewingLocationNote === undefined ? existing.viewingLocationNote : input.viewingLocationNote,
  };
  const checked = validatePropertyInput(merged);
  if (!checked.ok) throw new Error(checked.error);
  const v = checked.value;
  await sql(
    `update properties set
      name=$4, unit_number=$5, property_type=$6, district=$7, nearest_mrt=$8, walk_minutes=$9,
      monthly_rent=$10, size_sqft=$11, bedrooms=$12, bathrooms=$13, lease_term=$14, move_in_date=$15,
      furnishing=$16, status=$17, rating=$18, agent_name=$19, agent_phone=$20, listing_url=$21,
      cover_image_url=$22, floorplan_image_url=$23, address=$24, description=$25, notes=$26, pros=$27::jsonb, cons=$28::jsonb, viewing_notes=$29,
      viewing_at=$30, viewing_location_note=$31,
      updated_at=now()
     where id=$1 and owner_sub=$2 and stage=$3`,
    [
      id,
      viewer.sub,
      viewer.stage,
      v.name,
      cleanText(v.unitNumber, 40),
      v.propertyType,
      v.district || null,
      cleanText(v.nearestMrt, 60),
      v.walkMinutes ?? null,
      v.monthlyRent ?? null,
      v.sizeSqft ?? null,
      v.bedrooms ?? null,
      v.bathrooms ?? null,
      v.leaseTerm || null,
      v.moveInDate || null,
      v.furnishing || null,
      v.status,
      v.rating ?? null,
      cleanText(v.agentName, 60),
      v.agentPhone ? normalizeAgentContact(v.agentPhone) : null,
      v.listingUrl ? extractListingUrl(v.listingUrl) : null,
      v.coverImageUrl ? safeCoverImageUrl(v.coverImageUrl) : null,
      v.floorplanImageUrl ? safeCoverImageUrl(v.floorplanImageUrl) : null,
      cleanText(v.address, 200),
      cleanText(v.description, 4000),
      cleanText(v.notes, 2000),
      JSON.stringify(cleanNotes(v.pros)),
      JSON.stringify(cleanNotes(v.cons)),
      cleanText(v.viewingNotes, 500),
      cleanViewingAt(v.viewingAt),
      cleanText(v.viewingLocationNote, 200),
    ],
  );
  return getProperty(viewer, id);
}

export async function deleteProperty(viewer: Viewer, id: number): Promise<boolean> {
  const rows = await sql<{ id: string | number }>(
    `delete from properties where id=$1 and owner_sub=$2 and stage=$3 returning id`,
    [id, viewer.sub, viewer.stage],
  );
  return rows.length > 0;
}

export async function insertPhoto(
  viewer: Viewer,
  propertyId: number,
  kind: PhotoMeta["kind"],
  mime: string,
  filename: string,
  bytes: Buffer,
): Promise<PhotoMeta | null> {
  const property = await getProperty(viewer, propertyId);
  if (!property) return null;
  if (property.photos.length >= 16) throw new Error("每套房源最多保存 16 张图片。");
  if (kind === "floorplan" || kind === "cover") {
    await sql(
      `update photos set kind='photo' where property_id=$1 and owner_sub=$2 and stage=$3 and kind=$4`,
      [propertyId, viewer.sub, viewer.stage, kind],
    );
  }
  const rows = await sql<{ id: string | number; kind: PhotoMeta["kind"]; mime: string; filename: string }>(
    `insert into photos (property_id, owner_sub, stage, kind, mime, filename, bytes)
     values ($1,$2,$3,$4,$5,$6,$7)
     returning id, kind, mime, filename`,
    [propertyId, viewer.sub, viewer.stage, kind, mime, filename, bytes],
  );
  await sql(`update properties set updated_at=now() where id=$1 and owner_sub=$2 and stage=$3`, [
    propertyId,
    viewer.sub,
    viewer.stage,
  ]);
  const row = rows[0];
  return { id: Number(row.id), kind: row.kind, mime: row.mime, filename: row.filename };
}

export async function getPhotoBytes(viewer: Viewer, photoId: number) {
  const rows = await sql<{ mime: string; bytes: Buffer | Uint8Array; filename: string }>(
    `select mime, bytes, filename from photos where id=$1 and owner_sub=$2 and stage=$3`,
    [photoId, viewer.sub, viewer.stage],
  );
  return rows[0] ?? null;
}

export async function attachRemoteCover(viewer: Viewer, propertyId: number, rawUrl: string | null | undefined) {
  const url = safeCoverImageUrl(rawUrl);
  if (!url || url.startsWith("/")) return;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetch(url, {
      method: "GET",
      redirect: "manual",
      signal: controller.signal,
      headers: {
        "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
        referer: "https://www.propertyguru.com.sg/",
        accept: "image/jpeg,image/png,image/webp",
      },
    });
    if (!response.ok) return;
    const bytes = Buffer.from(await response.arrayBuffer());
    const sniffed = sniffImage(bytes);
    if (!sniffed) return;
    await insertPhoto(viewer, propertyId, "cover", sniffed.mime, `cover.${sniffed.ext}`, bytes);
  } catch {
    // Keep the cover URL even if the remote image cannot be copied.
  } finally {
    clearTimeout(timer);
  }
}

export async function deletePhoto(viewer: Viewer, photoId: number): Promise<boolean> {
  const rows = await sql<{ id: string | number }>(
    `delete from photos where id=$1 and owner_sub=$2 and stage=$3 returning id`,
    [photoId, viewer.sub, viewer.stage],
  );
  return rows.length > 0;
}
