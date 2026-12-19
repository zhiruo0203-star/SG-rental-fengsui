import { readFile } from "node:fs/promises";
import path from "node:path";
import { sql } from "./db";
import type { Viewer } from "./auth";
import { createProperty, insertPhoto, listProperties } from "./properties";
import { saveFengShui } from "./fengshui-store";
import type { Checklist, Pin, SittingId } from "./fengshui";

async function sampleFile(name: string): Promise<Buffer> {
  return readFile(path.join(process.cwd(), "public", "samples", name));
}

async function prefs(viewer: Viewer) {
  const rows = await sql<{ samples_cleared: boolean }>(
    `select samples_cleared from viewer_prefs where owner_sub=$1 and stage=$2`,
    [viewer.sub, viewer.stage],
  );
  return rows[0] ?? null;
}

const SAMPLE_UNITS: Record<string, string> = {
  "The Sail @ Marina Bay": "Tower 1 #32-08",
  "Tampines GreenRidges": "Blk 861 #09-12",
  "Holland Residences": "Blk 8 #12-03",
};

async function fillSampleUnits(viewer: Viewer) {
  for (const [name, unitNumber] of Object.entries(SAMPLE_UNITS)) {
    await sql(
      `update properties
       set unit_number = $1
       where owner_sub = $2 and stage = $3 and is_sample = true and name = $4
         and (unit_number is null or unit_number = '')`,
      [unitNumber, viewer.sub, viewer.stage, name],
    );
  }
}

export async function ensureSamples(viewer: Viewer) {
  const existing = await listProperties(viewer);
  if (existing.length > 0) {
    await fillSampleUnits(viewer);
    return listProperties(viewer);
  }
  const pref = await prefs(viewer);
  if (pref?.samples_cleared) return existing;
  await seedSamples(viewer);
  return listProperties(viewer);
}

export async function clearSamples(viewer: Viewer) {
  await sql(`delete from properties where owner_sub=$1 and stage=$2 and is_sample=true`, [viewer.sub, viewer.stage]);
  await sql(
    `insert into viewer_prefs (owner_sub, stage, samples_cleared) values ($1,$2,true)
     on conflict (owner_sub, stage) do update set samples_cleared=true`,
    [viewer.sub, viewer.stage],
  );
}

export async function restoreSamples(viewer: Viewer) {
  await sql(`delete from properties where owner_sub=$1 and stage=$2 and is_sample=true`, [viewer.sub, viewer.stage]);
  await sql(
    `insert into viewer_prefs (owner_sub, stage, samples_cleared) values ($1,$2,false)
     on conflict (owner_sub, stage) do update set samples_cleared=false`,
    [viewer.sub, viewer.stage],
  );
  await seedSamples(viewer);
}

async function attachSampleImages(viewer: Viewer, propertyId: number, cover: string, floor: string) {
  const coverBytes = await sampleFile(cover);
  const floorBytes = await sampleFile(floor);
  await insertPhoto(viewer, propertyId, "cover", "image/svg+xml", cover, coverBytes);
  const plan = await insertPhoto(viewer, propertyId, "floorplan", "image/svg+xml", floor, floorBytes);
  return plan?.id ?? null;
}

async function seedSamples(viewer: Viewer) {
  const sail = await createProperty(
    viewer,
    {
      name: "The Sail @ Marina Bay",
      unitNumber: "Tower 1 #32-08",
      propertyType: "Condo",
      district: "D01",
      nearestMrt: "Raffles Place",
      walkMinutes: 6,
      monthlyRent: 5200,
      sizeSqft: 936,
      bedrooms: 2,
      bathrooms: 2,
      leaseTerm: "2年",
      moveInDate: "2027-02-01",
      furnishing: "全配",
      status: "备选",
      rating: 4,
      agentName: "示例中介 林小姐",
      agentPhone: "81230001",
      address: "2 Marina Boulevard",
      description: "示例房源。高楼两房，步行到莱佛士坊地铁站约 6 分钟，家具齐全。",
      notes: "晚上看过一次，客厅夜景很好，但管理费要再问清楚。",
      pros: [
        { id: "p1", text: "近地铁" },
        { id: "p2", text: "视野开阔" },
        { id: "p3", text: "家具齐全" },
      ],
      cons: [
        { id: "c1", text: "租金偏高" },
        { id: "c2", text: "面积偏小" },
      ],
      viewingNotes: "周六下午已看，采光不错。",
    },
    true,
  );
  const sailPlan = await attachSampleImages(viewer, sail.id, "sail-cover.svg", "sail-floorplan.svg");
  await saveFengShui(viewer, sail.id, {
    northDeg: 0,
    sitting: "坐北朝南" satisfies SittingId,
    floorplanPhotoId: sailPlan,
      pins: [
      { id: "d1", kind: "door", x: 52, y: 94 },
      { id: "m1", kind: "master", x: 21, y: 25 },
      { id: "b1", kind: "bedroom", x: 81, y: 25 },
      { id: "k1", kind: "kitchen", x: 58, y: 59 },
      { id: "t1", kind: "bath", x: 52, y: 25 },
      { id: "l1", kind: "living", x: 32, y: 62 },
      { id: "a1", kind: "balcony", x: 70, y: 84 },
    ] satisfies Pin[],
    checklist: { lightAir: true } satisfies Checklist,
    birthYear: null,
    gender: null,
  });

  const hdb = await createProperty(
    viewer,
    {
      name: "Tampines GreenRidges",
      unitNumber: "Blk 861 #09-12",
      propertyType: "HDB",
      district: "D18",
      nearestMrt: "Tampines",
      walkMinutes: 9,
      monthlyRent: 3200,
      sizeSqft: 990,
      bedrooms: 3,
      bathrooms: 2,
      leaseTerm: "1年",
      moveInDate: "2027-01-15",
      furnishing: "半配",
      status: "已看",
      rating: 3,
      agentName: "示例中介 黄先生",
      agentPhone: "91230002",
      address: "Tampines Street 86",
      description: "示例房源。三房式组屋，空间比市中心公寓宽，到淡滨尼地铁约 9 分钟。",
      notes: "厨房偏旧，房东愿意补一套炉具。",
      pros: [
        { id: "p1", text: "租金合适" },
        { id: "p2", text: "通风好" },
      ],
      cons: [
        { id: "c1", text: "装修旧" },
        { id: "c2", text: "走路偏远" },
      ],
      viewingNotes: "周日上午看房，走廊有一点味道。",
    },
    true,
  );
  const hdbPlan = await attachSampleImages(viewer, hdb.id, "tampines-cover.svg", "tampines-floorplan.svg");
  await saveFengShui(viewer, hdb.id, {
    northDeg: 0,
    sitting: "坐北朝南",
    floorplanPhotoId: hdbPlan,
    pins: [
      { id: "d1", kind: "door", x: 14, y: 90 },
      { id: "m1", kind: "master", x: 22, y: 28 },
      { id: "b1", kind: "bedroom", x: 48, y: 28 },
      { id: "b2", kind: "bedroom", x: 76, y: 28 },
      { id: "k1", kind: "kitchen", x: 60, y: 56 },
      { id: "t1", kind: "bath", x: 82, y: 56 },
      { id: "l1", kind: "living", x: 28, y: 68 },
      { id: "a1", kind: "balcony", x: 72, y: 84 },
    ],
    checklist: { kitchenBathNear: true, lightAir: true },
    birthYear: null,
    gender: null,
  });

  const holland = await createProperty(
    viewer,
    {
      name: "Holland Residences",
      unitNumber: "Blk 8 #12-03",
      propertyType: "Condo",
      district: "D10",
      nearestMrt: "Holland Village",
      walkMinutes: 8,
      monthlyRent: 4500,
      sizeSqft: 710,
      bedrooms: 1,
      bathrooms: 1,
      leaseTerm: "1年",
      moveInDate: "2027-03-01",
      furnishing: "全配",
      status: "待看",
      rating: null,
      agentName: "示例中介 陈先生",
      agentPhone: "81230003",
      address: "Holland Avenue",
      description: "示例房源。荷兰村一房，户型有缺角，主窗偏西，适合对比西晒和通勤。",
      notes: "还没约看，先放进清单。",
      pros: [{ id: "p1", text: "楼下便利" }],
      cons: [
        { id: "c1", text: "西晒" },
        { id: "c2", text: "面积偏小" },
      ],
      viewingNotes: "中介说下周可以看。",
    },
    true,
  );
  const hollandPlan = await attachSampleImages(viewer, holland.id, "holland-cover.svg", "holland-floorplan.svg");
  await saveFengShui(viewer, holland.id, {
    northDeg: 90,
    sitting: "坐西朝东",
    floorplanPhotoId: hollandPlan,
    pins: [
      { id: "d1", kind: "door", x: 30, y: 88 },
      { id: "m1", kind: "master", x: 38, y: 30 },
      { id: "k1", kind: "kitchen", x: 60, y: 58 },
      { id: "t1", kind: "bath", x: 80, y: 58 },
      { id: "l1", kind: "living", x: 72, y: 30 },
      { id: "a1", kind: "balcony", x: 72, y: 82 },
    ],
    checklist: { missingCorner: true, westSun: true, doorKitchen: false },
    birthYear: null,
    gender: null,
  });
}
