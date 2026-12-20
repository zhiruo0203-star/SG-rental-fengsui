import { sql } from "./db";
import type { Viewer } from "./auth";
import { createProperty, listProperties } from "./properties";
import type { PropertyInput } from "./types";

const SEED_VERSION = 9;
const PRIVACY_SEED_VERSION = 6;
const CARIBBEAN_SEED_VERSION = 7;
const ELIZABETH_SEED_VERSION = 9;
const ELIZABETH_LISTING_URL = "https://www.propertyguru.com.sg/l/500348276";
const ELIZABETH_NAME = "Elizabeth Heights";
const ELIZABETH_PREVIOUS_PROS = [
  { id: "p1", text: "永久地契 Freehold" },
  { id: "p2", text: "4房全带独立卫浴" },
  { id: "p3", text: "2,530 sqft" },
  { id: "p4", text: "近 Orchard MRT" },
];
const CARIBBEAN_LISTING_URL = "https://www.propertyguru.com.sg/l/500248996";
const CARIBBEAN_NAME = "Caribbean at Keppel Bay (Penthouse)";
const CARIBBEAN_PREVIOUS_PROS = [
  { id: "p1", text: "顶层复式 3,208 sqft" },
  { id: "p2", text: "私人电梯" },
  { id: "p3", text: "屋顶露台" },
];

const FLOORPLAN_BY_LISTING: Record<string, string> = {
  "https://www.propertyguru.com.sg/l/500335472": "/floorplans/500335472.jpg",
  "https://www.propertyguru.com.sg/l/500275125": "/floorplans/500275125.jpg",
  "https://www.propertyguru.com.sg/l/21121140": "/floorplans/21121140.jpg",
  "https://www.propertyguru.com.sg/l/24417920": "/floorplans/24417920.jpg",
};

const COVER_BY_LISTING: Record<string, string> = {
  "https://www.propertyguru.com.sg/l/500335472": "/covers/500335472.jpg",
  "https://www.propertyguru.com.sg/l/500248996": "/covers/500248996.jpg",
  "https://www.propertyguru.com.sg/l/500348276": "/covers/500348276.jpg",
  "https://www.propertyguru.com.sg/l/500275125": "/covers/500275125.jpg",
  "https://www.propertyguru.com.sg/l/24003284": "/covers/24003284.jpg",
  "https://www.propertyguru.com.sg/l/21121140": "/covers/21121140.jpg",
  "https://www.propertyguru.com.sg/l/24417920": "/covers/24417920.jpg",
  "https://www.propertyguru.com.sg/listing/for-rent-elizabeth-heights-23312840": "/covers/23312840.jpg",
  "https://www.propertyguru.com.sg/listing/for-rent-elizabeth-heights-23863505": "/covers/23863505.jpg",
  "https://www.propertyguru.com.sg/listing/for-rent-elizabeth-heights-500346803": "/covers/500346803.jpg",
};

const STARTER_LISTINGS: PropertyInput[] = [
  {
    name: "Leonie Condotel",
    unitNumber: null,
    propertyType: "Condo",
    district: "D09",
    nearestMrt: "Great World",
    walkMinutes: 2,
    monthlyRent: 12700,
    sizeSqft: 2272,
    bedrooms: 4,
    bathrooms: 4,
    status: "待确认",
    agentName: null,
    agentPhone: null,
    listingUrl: "https://www.propertyguru.com.sg/l/500335472",
    coverImageUrl: "/covers/500335472.jpg",
    floorplanImageUrl: "/floorplans/500335472.jpg",
    address: "D09 · Great World",
    description: "D09 Condo，4房4卫，2,272 sqft，步行约2分钟到 Great World MRT。",
    notes: null,
    viewingNotes: null,
    viewingAt: null,
    viewingLocationNote: null,
    pros: [
      { id: "p1", text: "4房4卫 2,272 sqft" },
      { id: "p2", text: "步行2分钟到 Great World MRT" },
    ],
    cons: [],
  },
  {
    name: "Caribbean at Keppel Bay (Penthouse)",
    unitNumber: null,
    propertyType: "Condo",
    district: "D04",
    nearestMrt: "HarbourFront",
    monthlyRent: 13900,
    sizeSqft: 3208,
    bedrooms: 4,
    status: "淘汰",
    agentName: null,
    agentPhone: null,
    listingUrl: "https://www.propertyguru.com.sg/l/500248996",
    coverImageUrl: "/covers/500248996.jpg",
    address: "D04 · HarbourFront",
    description: "Condo Penthouse，顶层复式 3,208 sqft，私人电梯，屋顶露台。",
    notes: null,
    viewingNotes: null,
    viewingAt: null,
    viewingLocationNote: null,
    pros: [
      { id: "p1", text: "顶层复式 3,208 sqft" },
      { id: "p2", text: "私人电梯" },
      { id: "p3", text: "屋顶露台" },
      { id: "p4", text: "天台视野很好" },
    ],
    cons: [
      { id: "c1", text: "套内仅约1700+ sqft" },
      { id: "c2", text: "天台占了一大半" },
      { id: "c3", text: "房间偏小" },
    ],
  },
  {
    name: "Elizabeth Heights",
    unitNumber: null,
    propertyType: "Condo",
    district: "D09",
    nearestMrt: "Orchard",
    monthlyRent: 11000,
    sizeSqft: 2530,
    bedrooms: 4,
    bathrooms: 4,
    status: "待确认",
    agentName: null,
    agentPhone: null,
    listingUrl: "https://www.propertyguru.com.sg/l/500348276",
    coverImageUrl: "/covers/500348276.jpg",
    address: "D09 · Orchard",
    description: "永久地契 Freehold Condo，4房全带独立卫浴，2,530 sqft，近 Orchard MRT。",
    notes: "目标议价 ≤ S$10,000/月（待共同确认）",
    viewingNotes: null,
    viewingAt: null,
    viewingLocationNote: null,
    pros: [
      { id: "p1", text: "新装修" },
      { id: "p2", text: "极简风格" },
      { id: "p3", text: "室内很新体感舒适" },
    ],
    cons: [
      { id: "c1", text: "小区极老像HDB" },
      { id: "c2", text: "房间偏小" },
      { id: "c3", text: "价格高于同小区S$1k-2k" },
      { id: "c4", text: "双业主可能出售风险" },
    ],
  },
  {
    name: "Elizabeth Heights (High-Floor Corner Duplex · S$9,500)",
    unitNumber: null,
    propertyType: "Condo",
    district: "D09",
    nearestMrt: "Orchard",
    monthlyRent: 9500,
    sizeSqft: 2572,
    bedrooms: 4,
    bathrooms: 4,
    furnishing: "半配",
    leaseTerm: "2年",
    status: "待确认",
    agentName: null,
    agentPhone: null,
    listingUrl: "https://www.propertyguru.com.sg/listing/for-rent-elizabeth-heights-23312840",
    coverImageUrl: "/covers/23312840.jpg",
    address: "D09 · Cairnhill Road",
    description: "永久地契 Freehold。2,572 sqft，4房4卫，家庭厅加佣人房。高层边户复式，城市景。半装修，仅含冰箱、洗衣机、烘干机和烤箱。2年租约，可即刻入住。",
    notes: null,
    viewingNotes: null,
    viewingAt: null,
    viewingLocationNote: null,
    pros: [
      { id: "p1", text: "高层边户复式" },
      { id: "p2", text: "Partial Furnished" },
      { id: "p3", text: "城市景" },
      { id: "p4", text: "价格低于S$11k" },
      { id: "p5", text: "2年租约即刻入住" },
    ],
    cons: [],
  },
  {
    name: "Elizabeth Heights (Renovated High-Floor Duplex · S$10,000)",
    unitNumber: null,
    propertyType: "Condo",
    district: "D09",
    nearestMrt: "Orchard",
    monthlyRent: 10000,
    sizeSqft: 2530,
    bedrooms: 5,
    bathrooms: 3,
    furnishing: "半配",
    status: "待确认",
    agentName: null,
    agentPhone: null,
    listingUrl: "https://www.propertyguru.com.sg/listing/for-rent-elizabeth-heights-23863505",
    coverImageUrl: "/covers/23863505.jpg",
    address: "D09 · Cairnhill Road",
    description: "永久地契 Freehold。2,530 sqft 高层边户复式，5房3卫。约2年前翻新，大理石与木地板，新空调并重新刷墙。半装修。租金可议。",
    notes: null,
    viewingNotes: null,
    viewingAt: null,
    viewingLocationNote: null,
    pros: [
      { id: "p1", text: "高层边户复式" },
      { id: "p2", text: "Partial Furnished" },
      { id: "p3", text: "2年前翻新" },
      { id: "p4", text: "新空调新刷墙" },
      { id: "p5", text: "价格低于S$11k" },
    ],
    cons: [],
  },
  {
    name: "Elizabeth Heights (Renovated Greenery Duplex · S$11,000)",
    unitNumber: null,
    propertyType: "Condo",
    district: "D09",
    nearestMrt: "Orchard",
    monthlyRent: 11000,
    sizeSqft: 2530,
    bedrooms: 4,
    bathrooms: 4,
    furnishing: "半配",
    status: "待确认",
    agentName: null,
    agentPhone: null,
    listingUrl: "https://www.propertyguru.com.sg/listing/for-rent-elizabeth-heights-500346803",
    coverImageUrl: "/covers/500346803.jpg",
    address: "D09 · Cairnhill Road",
    description: "永久地契 Freehold。2,530 sqft，4房4卫加佣人房。已翻新复式，阳台朝绿景。半装修。租金可议。",
    notes: null,
    viewingNotes: null,
    viewingAt: null,
    viewingLocationNote: null,
    pros: [
      { id: "p1", text: "已翻新" },
      { id: "p2", text: "阳台朝绿景" },
      { id: "p3", text: "Partial Furnished" },
      { id: "p4", text: "含佣人房" },
    ],
    cons: [],
  },
  {
    name: "The Sail @ Marina Bay",
    unitNumber: null,
    propertyType: "Condo",
    district: "D01",
    nearestMrt: "Marina Bay",
    monthlyRent: 14800,
    sizeSqft: 2185,
    bedrooms: 4,
    furnishing: "全配",
    status: "待确认",
    agentName: null,
    agentPhone: null,
    listingUrl: "https://www.propertyguru.com.sg/l/500275125",
    coverImageUrl: "/covers/500275125.jpg",
    floorplanImageUrl: "/floorplans/500275125.jpg",
    address: "D01 · Marina Bay",
    description: "高层海湾景 Condo，2,185 sqft，全配家具，近 Marina Bay MRT。",
    notes: null,
    viewingNotes: null,
    viewingAt: null,
    viewingLocationNote: null,
    pros: [
      { id: "p1", text: "高层海湾景" },
      { id: "p2", text: "全配家具" },
      { id: "p3", text: "2,185 sqft" },
      { id: "p4", text: "近 Marina Bay MRT" },
    ],
    cons: [],
  },
  {
    name: "Brentwood Villas",
    unitNumber: null,
    propertyType: "Landed",
    district: "D09",
    nearestMrt: "Somerset",
    monthlyRent: 13500,
    sizeSqft: 2242,
    bedrooms: 4,
    status: "待确认",
    agentName: null,
    agentPhone: null,
    address: "D09 · Somerset",
    description: "两层联排别墅，2,242 sqft，近 Somerset MRT。",
    notes: null,
    viewingNotes: null,
    viewingAt: null,
    viewingLocationNote: null,
    pros: [
      { id: "p1", text: "两层联排别墅" },
      { id: "p2", text: "近 Somerset MRT" },
      { id: "p3", text: "2,242 sqft" },
    ],
    cons: [],
  },
  {
    name: "Hansville",
    unitNumber: null,
    propertyType: "Condo",
    district: "D10",
    nearestMrt: "Sixth Avenue",
    walkMinutes: 15,
    monthlyRent: 12000,
    bedrooms: 4,
    leaseTerm: "2年",
    status: "待确认",
    agentName: null,
    agentPhone: null,
    listingUrl: "https://www.propertyguru.com.sg/l/24003284",
    coverImageUrl: "/covers/24003284.jpg",
    address: "D10 · Sixth Avenue",
    description: "挑高拱形天花板带天窗，带佣人房，最低租期 2 年。",
    notes: null,
    viewingNotes: null,
    viewingAt: null,
    viewingLocationNote: null,
    pros: [
      { id: "p1", text: "挑高拱形天花板+天窗" },
      { id: "p2", text: "带佣人房" },
      { id: "p3", text: "满足2年租期" },
    ],
    cons: [{ id: "c1", text: "步行到 Sixth Ave MRT 15分钟" }],
  },
  {
    name: "Wing on Life Garden",
    unitNumber: null,
    propertyType: "Condo",
    district: "D10",
    nearestMrt: "Stevens / Newton",
    monthlyRent: 14800,
    sizeSqft: 3305,
    bedrooms: 4,
    status: "待确认",
    agentName: null,
    agentPhone: null,
    listingUrl: "https://www.propertyguru.com.sg/l/21121140",
    coverImageUrl: "/covers/21121140.jpg",
    floorplanImageUrl: "/floorplans/21121140.jpg",
    address: "D10 · Stevens / Newton",
    description: "4 间套房，带佣人房，3,305 sqft，近 Stevens / Newton MRT。",
    notes: null,
    viewingNotes: null,
    viewingAt: null,
    viewingLocationNote: null,
    pros: [
      { id: "p1", text: "4间套房" },
      { id: "p2", text: "带佣人房" },
      { id: "p3", text: "3,305 sqft大面积" },
      { id: "p4", text: "近 Stevens/Newton MRT" },
    ],
    cons: [],
  },
  {
    name: "Leonie Condotel Penthouse",
    unitNumber: null,
    propertyType: "Condo",
    district: "D09",
    nearestMrt: "Great World",
    walkMinutes: 2,
    monthlyRent: 17500,
    sizeSqft: 4843,
    bedrooms: 4,
    status: "待确认",
    agentName: null,
    agentPhone: null,
    listingUrl: "https://www.propertyguru.com.sg/l/24417920",
    coverImageUrl: "/covers/24417920.jpg",
    floorplanImageUrl: "/floorplans/24417920.jpg",
    address: "D09 · Great World",
    description: "Condo Penthouse，4房，4,843 sqft，步行约2分钟到 Great World MRT。",
    notes: null,
    viewingNotes: null,
    viewingAt: null,
    viewingLocationNote: null,
    pros: [
      { id: "p1", text: "4,843 sqft超大面积" },
      { id: "p2", text: "步行2分钟到 Great World MRT" },
    ],
    cons: [],
  },
];

async function prefs(viewer: Viewer) {
  const rows = await sql<{ samples_cleared: boolean; seed_version: number | null }>(
    `select samples_cleared, seed_version from viewer_prefs where owner_sub=$1 and stage=$2`,
    [viewer.sub, viewer.stage],
  );
  return rows[0] ?? null;
}

async function markSeeded(viewer: Viewer) {
  await sql(
    `insert into viewer_prefs (owner_sub, stage, samples_cleared, seed_version)
     values ($1,$2,false,$3)
     on conflict (owner_sub, stage) do update set seed_version=$3, samples_cleared=false`,
    [viewer.sub, viewer.stage, SEED_VERSION],
  );
}

function alreadySeeded(
  existing: { name: string; listingUrl: string | null }[],
  listing: PropertyInput,
) {
  const listingUrl = listing.listingUrl ?? null;
  if (listingUrl) return existing.some((item) => item.listingUrl === listingUrl);
  return existing.some((item) => item.name === listing.name && !item.listingUrl);
}

async function fillCoverImages(viewer: Viewer) {
  for (const [listingUrl, coverImageUrl] of Object.entries(COVER_BY_LISTING)) {
    await sql(
      `update properties
       set cover_image_url = $1
       where owner_sub = $2 and stage = $3 and listing_url = $4
         and (cover_image_url is null or cover_image_url = '')`,
      [coverImageUrl, viewer.sub, viewer.stage, listingUrl],
    );
  }
}

async function fillFloorplanImages(viewer: Viewer) {
  for (const [listingUrl, floorplanImageUrl] of Object.entries(FLOORPLAN_BY_LISTING)) {
    await sql(
      `update properties
       set floorplan_image_url = $1
       where owner_sub = $2 and stage = $3 and listing_url = $4
         and (floorplan_image_url is null or floorplan_image_url = '')`,
      [floorplanImageUrl, viewer.sub, viewer.stage, listingUrl],
    );
  }
  await sql(
    `update properties
     set size_sqft = 2185
     where owner_sub = $1 and stage = $2
       and listing_url = $3
       and size_sqft is null`,
    [viewer.sub, viewer.stage, "https://www.propertyguru.com.sg/l/500275125"],
  );
}

async function scrubSeededListings(viewer: Viewer) {
  for (const listing of STARTER_LISTINGS) {
    const matchUrl = listing.listingUrl ?? null;
    await sql(
      `update properties set
         name = $1,
         unit_number = null,
         agent_name = null,
         agent_phone = null,
         viewing_notes = null,
         viewing_at = null,
         viewing_location_note = null,
         notes = null,
         move_in_date = null,
         address = $2,
         description = $3,
         pros = $4::jsonb,
         cons = $5::jsonb,
         status = case
           when status in ('待看', '联系中', '已看', '备选', '已定', '已淘汰') then '待确认'
           else status
         end,
         cover_image_url = coalesce(nullif(cover_image_url, ''), $6),
         floorplan_image_url = coalesce(nullif(floorplan_image_url, ''), $7)
       where owner_sub = $8 and stage = $9
         and (
           ($10::text is not null and listing_url = $10)
           or ($10::text is null and name = $11 and (listing_url is null or listing_url = ''))
         )`,
      [
        listing.name,
        listing.address ?? null,
        listing.description ?? null,
        JSON.stringify(listing.pros ?? []),
        JSON.stringify(listing.cons ?? []),
        listing.coverImageUrl ?? null,
        listing.floorplanImageUrl ?? null,
        viewer.sub,
        viewer.stage,
        matchUrl,
        listing.name,
      ],
    );
  }
}

async function backfillCaribbeanDecision(viewer: Viewer) {
  const listing = STARTER_LISTINGS.find((item) => item.listingUrl === CARIBBEAN_LISTING_URL);
  if (!listing) return;
  await sql(
    `update properties set
       status = '淘汰',
       pros = $1::jsonb,
       cons = $2::jsonb,
       updated_at = now()
     where owner_sub = $3 and stage = $4
       and listing_url = $5
       and name = $6
       and status = '待确认'
       and coalesce(unit_number, '') = ''
       and coalesce(agent_name, '') = ''
       and coalesce(agent_phone, '') = ''
       and coalesce(notes, '') = ''
       and coalesce(viewing_notes, '') = ''
       and viewing_at is null
       and coalesce(viewing_location_note, '') = ''
       and (
         pros = $7::jsonb
         or pros = $1::jsonb
       )
       and (
         cons = '[]'::jsonb
         or cons = $2::jsonb
       )`,
    [
      JSON.stringify(listing.pros ?? []),
      JSON.stringify(listing.cons ?? []),
      viewer.sub,
      viewer.stage,
      CARIBBEAN_LISTING_URL,
      CARIBBEAN_NAME,
      JSON.stringify(CARIBBEAN_PREVIOUS_PROS),
    ],
  );
}

async function backfillElizabethTags(viewer: Viewer) {
  const listing = STARTER_LISTINGS.find((item) => item.listingUrl === ELIZABETH_LISTING_URL);
  if (!listing) return;
  await sql(
    `update properties set
       pros = $1::jsonb,
       cons = $2::jsonb,
       notes = case
         when coalesce(notes, '') = '' or notes = $8 then $8
         else notes
       end,
       updated_at = now()
     where owner_sub = $3 and stage = $4
       and listing_url = $5
       and name = $6
       and (
         pros = $7::jsonb
         or pros = $1::jsonb
       )
       and (
         cons = '[]'::jsonb
         or cons = $2::jsonb
       )`,
    [
      JSON.stringify(listing.pros ?? []),
      JSON.stringify(listing.cons ?? []),
      viewer.sub,
      viewer.stage,
      ELIZABETH_LISTING_URL,
      ELIZABETH_NAME,
      JSON.stringify(ELIZABETH_PREVIOUS_PROS),
      listing.notes ?? null,
    ],
  );
}

async function seedStarterListings(viewer: Viewer) {
  const existing = (await listProperties(viewer)).map((item) => ({ name: item.name, listingUrl: item.listingUrl }));
  for (const listing of STARTER_LISTINGS) {
    if (alreadySeeded(existing, listing)) continue;
    await createProperty(viewer, listing, false);
    existing.push({ name: listing.name, listingUrl: listing.listingUrl ?? null });
  }
}

export async function ensureSamples(viewer: Viewer) {
  await sql(`delete from properties where owner_sub=$1 and stage=$2 and is_sample=true`, [viewer.sub, viewer.stage]);
  const pref = await prefs(viewer);
  const version = pref?.seed_version ?? 0;
  if (version < SEED_VERSION) {
    await seedStarterListings(viewer);
    await fillCoverImages(viewer);
    await fillFloorplanImages(viewer);
    if (version < PRIVACY_SEED_VERSION) {
      await scrubSeededListings(viewer);
    }
    if (version < CARIBBEAN_SEED_VERSION) {
      await backfillCaribbeanDecision(viewer);
    }
    if (version < ELIZABETH_SEED_VERSION) {
      await backfillElizabethTags(viewer);
    }
    await markSeeded(viewer);
  } else {
    await fillCoverImages(viewer);
    await fillFloorplanImages(viewer);
  }
  return listProperties(viewer);
}

export async function clearSamples(viewer: Viewer) {
  await sql(`delete from properties where owner_sub=$1 and stage=$2 and is_sample=true`, [viewer.sub, viewer.stage]);
}

export async function restoreSamples(viewer: Viewer) {
  await seedStarterListings(viewer);
  await fillCoverImages(viewer);
  await fillFloorplanImages(viewer);
  await scrubSeededListings(viewer);
  await backfillCaribbeanDecision(viewer);
  await backfillElizabethTags(viewer);
  await markSeeded(viewer);
}
