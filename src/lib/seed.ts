import { sql } from "./db";
import type { Viewer } from "./auth";
import { createProperty, listProperties } from "./properties";
import type { PropertyInput } from "./types";

const SEED_VERSION = 5;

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
};

const REAL_LISTINGS: PropertyInput[] = [
  {
    name: "Leonie Condotel",
    unitNumber: "待确认（已问中介）",
    propertyType: "Condo",
    district: "D09",
    nearestMrt: "Great World",
    walkMinutes: 2,
    monthlyRent: 12700,
    sizeSqft: 2272,
    bedrooms: 4,
    bathrooms: 4,
    status: "待确认",
    agentName: "Cassie Ang (ERA)",
    agentPhone: "+65 9838 8631",
    listingUrl: "https://www.propertyguru.com.sg/l/500335472",
    coverImageUrl: "/covers/500335472.jpg",
    floorplanImageUrl: "/floorplans/500335472.jpg",
    address: "2 Leonie Hill Road (S) 239192",
    description: "D09 Condo，4房4卫，2,272 sqft。已告知有 1 只金毛 + 1 只布偶猫，目前无异议。已有中介转发的高清文件待看。",
    notes: "看房已确认。Cassie 在海外，看房后跟进。",
    viewingNotes: "周一 2026年12月21日 11:30 AM (SGT) — 大堂圣诞树旁见房东代表 Ms Betty",
    pros: [
      { id: "p1", text: "可养金毛+布偶" },
      { id: "p2", text: "步行2分钟到 Great World MRT" },
      { id: "p3", text: "4房4卫 2,272 sqft" },
      { id: "p4", text: "已约周一11:30看房" },
    ],
    cons: [
      { id: "c1", text: "略超1.2万预算" },
      { id: "c2", text: "门牌号待确认" },
      { id: "c3", text: "中介在海外（Ms Betty代看）" },
    ],
  },
  {
    name: "Caribbean at Keppel Bay (Penthouse)",
    unitNumber: "待确认",
    propertyType: "Condo",
    district: "D04",
    nearestMrt: "HarbourFront",
    monthlyRent: 13900,
    sizeSqft: 3208,
    bedrooms: 4,
    status: "待确认",
    agentName: "Martin Ng",
    agentPhone: "+65 9438 8898",
    listingUrl: "https://www.propertyguru.com.sg/l/500248996",
    coverImageUrl: "/covers/500248996.jpg",
    address: "Keppel Bay",
    description: "Condo Penthouse，私人电梯 + 屋顶露台顶层复式。房源正文原标价 S$17,000，当前谈价/挂牌 S$13,900/月。",
    notes: "私人电梯 + 屋顶露台。",
    viewingNotes: "周日 2026年12月20日 3:30 PM (SGT) 已确认",
    pros: [
      { id: "p1", text: "顶层复式 3,208 sqft" },
      { id: "p2", text: "私人电梯" },
      { id: "p3", text: "屋顶露台" },
      { id: "p4", text: "已约周日15:30看房" },
      { id: "p5", text: "低于原标价1.7万" },
    ],
    cons: [
      { id: "c1", text: "超1.2万预算" },
      { id: "c2", text: "门牌号待确认" },
    ],
  },
  {
    name: "Elizabeth Heights",
    unitNumber: "#02-08",
    propertyType: "Condo",
    district: "D09",
    nearestMrt: "Orchard",
    monthlyRent: 11000,
    sizeSqft: 2530,
    bedrooms: 4,
    bathrooms: 4,
    status: "待确认",
    agentName: "Richard Lin (林志康)",
    agentPhone: "+65 9229 2228",
    listingUrl: "https://www.propertyguru.com.sg/l/500348276",
    coverImageUrl: "/covers/500348276.jpg",
    address: "District 09",
    description: "永久地契 Freehold Condo。每间卧室带独立卫浴。挂牌 S$11,000/月（正文写 S$11,200 可议），在 S$12,000 预算内。",
    notes: "中介回复时误写成 Sat 430pm?，看房时间待二次确认。",
    viewingNotes: "拟定周日 2026年12月20日 4:30 PM (SGT)，待二次确认",
    pros: [
      { id: "p1", text: "1.1万在预算内" },
      { id: "p2", text: "永久地契 Freehold" },
      { id: "p3", text: "4房全带独立卫浴" },
      { id: "p4", text: "2,530 sqft" },
      { id: "p5", text: "近 Orchard MRT" },
      { id: "p6", text: "已确认门牌 #02-08" },
    ],
    cons: [
      { id: "c1", text: "2楼低层" },
      { id: "c2", text: "看房日期待确认（中介误写Sat）" },
    ],
  },
  {
    name: "The Sail @ Marina Bay",
    unitNumber: "#52-06",
    propertyType: "Condo",
    district: "D01",
    nearestMrt: "Marina Bay",
    monthlyRent: 14800,
    sizeSqft: 2185,
    bedrooms: 4,
    furnishing: "全配",
    status: "待确认",
    agentName: "Vevien Ong (PropNex)",
    agentPhone: "+65 9223 9930",
    listingUrl: "https://www.propertyguru.com.sg/l/500275125",
    coverImageUrl: "/covers/500275125.jpg",
    floorplanImageUrl: "/floorplans/500275125.jpg",
    address: "Marina Bay",
    description: "52楼高层全海湾景，全配，可即刻入住。房东希望接近 S$14,800，超出 S$12,000 预算；看完房可谈。",
    notes: "中介正在安排看房。",
    viewingNotes: "联系中，待安排看房",
    pros: [
      { id: "p1", text: "52楼高层全海湾景" },
      { id: "p2", text: "全配家具" },
      { id: "p3", text: "近市中心多条地铁" },
      { id: "p4", text: "已确认门牌 #52-06" },
      { id: "p5", text: "可即刻入住" },
    ],
    cons: [
      { id: "c1", text: "房东期望近1.48万（超预算）" },
      { id: "c2", text: "看房时间未定" },
    ],
  },
  {
    name: "Brentwood Villas",
    propertyType: "Landed",
    district: "D09",
    nearestMrt: "Somerset",
    monthlyRent: 13500,
    sizeSqft: 2242,
    bedrooms: 4,
    moveInDate: "2027-02-01",
    status: "待确认",
    agentName: "Belverie Tang (邓瑞霞)",
    agentPhone: "+65 9692 7132",
    address: "Lloyd Road",
    description: "2-storey Landed Cluster House。S$13,500 + GST，2027年2月可入住。原 Leonie Condotel 单层租完后中介新推荐，暂未发链接。",
    notes: "租金另计 GST。暂未发 PropertyGuru 链接。",
    pros: [
      { id: "p1", text: "两层联排别墅" },
      { id: "p2", text: "近 Somerset MRT" },
      { id: "p3", text: "2月可入住" },
      { id: "p4", text: "2,242 sqft" },
    ],
    cons: [
      { id: "c1", text: "1.35万+GST超预算" },
      { id: "c2", text: "暂无 PropertyGuru 链接" },
    ],
  },
  {
    name: "Hansville",
    propertyType: "Condo",
    district: "D10",
    nearestMrt: "Sixth Avenue",
    walkMinutes: 15,
    monthlyRent: 12000,
    bedrooms: 4,
    leaseTerm: "2年",
    status: "待确认",
    agentName: "Charmayne Yap",
    agentPhone: "+65 8800 3368",
    listingUrl: "https://www.propertyguru.com.sg/l/24003284",
    coverImageUrl: "/covers/24003284.jpg",
    address: "District 10",
    description: "挑高拱形天花板带天窗 + 佣人房。最低租期 2 年，符合 S$12,000 预算。",
    notes: "已发咨询，暂未回复。",
    viewingNotes: "已发咨询，等待回复",
    pros: [
      { id: "p1", text: "1.2万在预算内" },
      { id: "p2", text: "挑高拱形天花板+天窗" },
      { id: "p3", text: "带佣人房" },
      { id: "p4", text: "满足2年租期" },
    ],
    cons: [
      { id: "c1", text: "步行到 Sixth Ave MRT 15分钟" },
      { id: "c2", text: "中介暂未回复" },
    ],
  },
  {
    name: "Wing on Life Garden",
    propertyType: "Condo",
    district: "D10",
    nearestMrt: "Stevens / Newton",
    monthlyRent: 14800,
    sizeSqft: 3305,
    bedrooms: 4,
    status: "淘汰",
    agentName: "Celia Chong (张瑂籣)",
    agentPhone: "+65 9831 3355",
    listingUrl: "https://www.propertyguru.com.sg/l/21121140",
    coverImageUrl: "/covers/21121140.jpg",
    floorplanImageUrl: "/floorplans/21121140.jpg",
    address: "District 10",
    description: "4 间套房 + 佣人房，3,305 sqft。",
    notes: "中介明确回复 \"sorry no pets\"，因家里有金毛和布偶猫已淘汰。",
    pros: [
      { id: "p1", text: "4间套房+佣人房" },
      { id: "p2", text: "3,305 sqft大面积" },
      { id: "p3", text: "近 Stevens/Newton MRT" },
    ],
    cons: [
      { id: "c1", text: "明确不可养宠物" },
      { id: "c2", text: "1.48万超预算" },
    ],
  },
  {
    name: "Leonie Condotel (Penthouse — Belverie)",
    propertyType: "Condo",
    district: "D09",
    nearestMrt: "Great World",
    walkMinutes: 2,
    monthlyRent: 17500,
    sizeSqft: 4843,
    bedrooms: 4,
    moveInDate: "2027-02-05",
    status: "淘汰",
    agentName: "Belverie Tang (邓瑞霞)",
    agentPhone: "+65 9692 7132",
    listingUrl: "https://www.propertyguru.com.sg/l/24417920",
    coverImageUrl: "/covers/24417920.jpg",
    floorplanImageUrl: "/floorplans/24417920.jpg",
    address: "Leonie Hill",
    description: "Condo Penthouse，4房 + 佣人房。可养宠、无中介费。单层户型全部已租完，仅剩 4,843 sqft 顶层复式。",
    notes: "S$17,500 + GST，2027年2月5日起。超出预算已淘汰。",
    pros: [
      { id: "p1", text: "可养宠物" },
      { id: "p2", text: "无中介费" },
      { id: "p3", text: "4,843 sqft超大面积" },
      { id: "p4", text: "步行2分钟到 Great World MRT" },
    ],
    cons: [
      { id: "c1", text: "单层已租完" },
      { id: "c2", text: "1.75万+GST严重超预算" },
    ],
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

function listingKey(item: { name: string; listingUrl?: string | null; agentPhone?: string | null }) {
  return `${item.listingUrl || ""}|${item.name}|${item.agentPhone || ""}`;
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

async function backfillSeededListings(viewer: Viewer) {
  for (const listing of REAL_LISTINGS) {
    const matchUrl = listing.listingUrl ?? null;
    await sql(
      `update properties set
         status = case
           when status in ('待看', '联系中', '已看', '备选', '已定', '已淘汰') then $1
           else status
         end,
         pros = $2::jsonb,
         cons = $3::jsonb,
         floorplan_image_url = coalesce(nullif(floorplan_image_url, ''), $4)
       where owner_sub = $5 and stage = $6
         and (
           ($7::text is not null and listing_url = $7)
           or ($7::text is null and name = $8)
         )`,
      [
        listing.status,
        JSON.stringify(listing.pros ?? []),
        JSON.stringify(listing.cons ?? []),
        listing.floorplanImageUrl ?? null,
        viewer.sub,
        viewer.stage,
        matchUrl,
        listing.name,
      ],
    );
  }
}

async function seedRealListings(viewer: Viewer) {
  const existing = await listProperties(viewer);
  const seen = new Set(existing.map((item) => listingKey(item)));
  for (const listing of REAL_LISTINGS) {
    const key = listingKey({
      name: listing.name,
      listingUrl: listing.listingUrl ?? null,
      agentPhone: listing.agentPhone ?? null,
    });
    if (seen.has(key) || existing.some((item) => item.name === listing.name && item.listingUrl === (listing.listingUrl ?? null))) {
      continue;
    }
    await createProperty(viewer, listing, false);
  }
}

export async function ensureSamples(viewer: Viewer) {
  await sql(`delete from properties where owner_sub=$1 and stage=$2 and is_sample=true`, [viewer.sub, viewer.stage]);
  const pref = await prefs(viewer);
  if ((pref?.seed_version ?? 0) < SEED_VERSION) {
    await seedRealListings(viewer);
    await fillCoverImages(viewer);
    await fillFloorplanImages(viewer);
    await backfillSeededListings(viewer);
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
  await seedRealListings(viewer);
  await markSeeded(viewer);
}
