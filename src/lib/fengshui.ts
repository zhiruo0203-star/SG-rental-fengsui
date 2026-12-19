export type Direction = "N" | "NE" | "E" | "SE" | "S" | "SW" | "W" | "NW";
export type SittingId =
  | "坐北朝南"
  | "坐南朝北"
  | "坐东朝西"
  | "坐西朝东"
  | "坐东南朝西北"
  | "坐西北朝东南"
  | "坐东北朝西南"
  | "坐西南朝东北";

export type RoomKind = "door" | "master" | "bedroom" | "kitchen" | "bath" | "balcony" | "living";

export type Pin = {
  id: string;
  kind: RoomKind;
  x: number;
  y: number;
};

export type Checklist = {
  chuanTang?: boolean;
  doorBath?: boolean;
  doorKitchen?: boolean;
  doorBedroom?: boolean;
  kitchenBathNear?: boolean;
  kitchenBathCenter?: boolean;
  missingCorner?: boolean;
  westSun?: boolean;
  roadRush?: boolean;
  sharpCorner?: boolean;
  powerLine?: boolean;
  lightAir?: boolean;
};

export type FengShuiInput = {
  northDeg: number;
  sitting: SittingId | null;
  pins: Pin[];
  checklist: Checklist;
  birthYear: number | null;
  gender: "男" | "女" | null;
};

export type PalaceHit = {
  direction: Direction | "C";
  palace: string;
  star: string;
  auspicious: boolean | null;
};

export type FengShuiReport = {
  score: number;
  headline: string;
  houseGua: string;
  houseGroup: "东四宅" | "西四宅";
  sitting: SittingId;
  strengths: string[];
  warnings: string[];
  remedies: string[];
  rooms: Array<Pin & PalaceHit & { label: string }>;
  kua: null | {
    number: number;
    gua: string;
    group: "东四命" | "西四命";
    compatible: boolean;
    note: string;
  };
};

export const DIRECTIONS: Direction[] = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];

export const DIRECTION_LABEL: Record<Direction | "C", string> = {
  N: "北",
  NE: "东北",
  E: "东",
  SE: "东南",
  S: "南",
  SW: "西南",
  W: "西",
  NW: "西北",
  C: "中宫",
};

export const PALACE_NAME: Record<Direction | "C", string> = {
  N: "坎",
  NE: "艮",
  E: "震",
  SE: "巽",
  S: "离",
  SW: "坤",
  W: "兑",
  NW: "乾",
  C: "中宫",
};

export const SITTINGS: Array<{
  id: SittingId;
  gua: string;
  group: "东四宅" | "西四宅";
  sitting: Direction;
  facing: Direction;
  defaultNorthDeg: number;
}> = [
  { id: "坐北朝南", gua: "坎", group: "东四宅", sitting: "N", facing: "S", defaultNorthDeg: 0 },
  { id: "坐南朝北", gua: "离", group: "东四宅", sitting: "S", facing: "N", defaultNorthDeg: 180 },
  { id: "坐东朝西", gua: "震", group: "东四宅", sitting: "E", facing: "W", defaultNorthDeg: 270 },
  { id: "坐西朝东", gua: "兑", group: "西四宅", sitting: "W", facing: "E", defaultNorthDeg: 90 },
  { id: "坐东南朝西北", gua: "巽", group: "东四宅", sitting: "SE", facing: "NW", defaultNorthDeg: 315 },
  { id: "坐西北朝东南", gua: "乾", group: "西四宅", sitting: "NW", facing: "SE", defaultNorthDeg: 135 },
  { id: "坐东北朝西南", gua: "艮", group: "西四宅", sitting: "NE", facing: "SW", defaultNorthDeg: 225 },
  { id: "坐西南朝东北", gua: "坤", group: "西四宅", sitting: "SW", facing: "NE", defaultNorthDeg: 45 },
];

const STARS: Record<string, Record<Direction, string>> = {
  坎: { N: "伏位", NE: "五鬼", E: "天医", SE: "生气", S: "延年", SW: "绝命", W: "祸害", NW: "六煞" },
  离: { N: "延年", NE: "祸害", E: "生气", SE: "天医", S: "伏位", SW: "六煞", W: "五鬼", NW: "绝命" },
  震: { N: "天医", NE: "六煞", E: "伏位", SE: "延年", S: "生气", SW: "祸害", W: "绝命", NW: "五鬼" },
  巽: { N: "生气", NE: "绝命", E: "延年", SE: "伏位", S: "天医", SW: "五鬼", W: "六煞", NW: "祸害" },
  乾: { N: "六煞", NE: "天医", E: "五鬼", SE: "祸害", S: "绝命", SW: "延年", W: "生气", NW: "伏位" },
  坤: { N: "绝命", NE: "生气", E: "祸害", SE: "五鬼", S: "六煞", SW: "伏位", W: "天医", NW: "延年" },
  艮: { N: "五鬼", NE: "伏位", E: "六煞", SE: "绝命", S: "祸害", SW: "生气", W: "延年", NW: "天医" },
  兑: { N: "祸害", NE: "延年", E: "绝命", SE: "六煞", S: "五鬼", SW: "天医", W: "伏位", NW: "生气" },
};

const AUSPICIOUS = new Set(["生气", "天医", "延年", "伏位"]);

export const ROOM_LABEL: Record<RoomKind, string> = {
  door: "入户门",
  master: "主卧",
  bedroom: "次卧",
  kitchen: "厨房",
  bath: "卫生间",
  balcony: "阳台/采光",
  living: "客厅",
};

export const CHECKLIST_ITEMS: Array<{ key: keyof Checklist; label: string; kind: "warn" | "good" }> = [
  { key: "chuanTang", label: "穿堂煞（门窗对穿）", kind: "warn" },
  { key: "doorBath", label: "大门正冲卫生间", kind: "warn" },
  { key: "doorKitchen", label: "大门正冲厨房", kind: "warn" },
  { key: "doorBedroom", label: "大门正冲卧室", kind: "warn" },
  { key: "kitchenBathNear", label: "厨厕相邻", kind: "warn" },
  { key: "kitchenBathCenter", label: "厨或厕位于中宫", kind: "warn" },
  { key: "missingCorner", label: "户型明显缺角", kind: "warn" },
  { key: "westSun", label: "严重西晒", kind: "warn" },
  { key: "roadRush", label: "室外路冲", kind: "warn" },
  { key: "sharpCorner", label: "室外尖角煞", kind: "warn" },
  { key: "powerLine", label: "附近高压线", kind: "warn" },
  { key: "lightAir", label: "采光通风良好", kind: "good" },
];

export function sittingMeta(id: SittingId | null | undefined) {
  return SITTINGS.find((item) => item.id === id) ?? SITTINGS[0];
}

export function normalizeDeg(deg: number): number {
  if (!Number.isFinite(deg)) return 0;
  return ((deg % 360) + 360) % 360;
}

export function directionFromPoint(x: number, y: number, northDeg: number): Direction | "C" {
  const dx = x - 50;
  const dy = y - 50;
  const dist = Math.hypot(dx, dy);
  if (dist < 9) return "C";
  const angleFromUp = (Math.atan2(dx, -dy) * 180) / Math.PI;
  const rel = normalizeDeg(angleFromUp - northDeg);
  const index = Math.round(rel / 45) % 8;
  return DIRECTIONS[index];
}

export function starFor(gua: string, direction: Direction | "C"): PalaceHit {
  if (direction === "C") {
    return { direction, palace: "中宫", star: "中宫", auspicious: null };
  }
  const star = STARS[gua]?.[direction] ?? "伏位";
  return {
    direction,
    palace: PALACE_NAME[direction],
    star,
    auspicious: AUSPICIOUS.has(star),
  };
}

export function sectorStars(sitting: SittingId, northDeg: number) {
  const meta = sittingMeta(sitting);
  return DIRECTIONS.map((direction) => {
    const hit = starFor(meta.gua, direction);
    const centerAngle = normalizeDeg(DIRECTIONS.indexOf(direction) * 45 + northDeg);
    return { ...hit, label: DIRECTION_LABEL[direction], centerAngle };
  });
}

function digitRoot(year: number): number {
  let n = Math.abs(Math.trunc(year));
  while (n > 9) {
    n = String(n)
      .split("")
      .reduce((sum, d) => sum + Number(d), 0);
  }
  return n === 0 ? 9 : n;
}

export function kuaNumber(birthYear: number, gender: "男" | "女"): number {
  const root = digitRoot(birthYear);
  const modern = birthYear >= 2000;
  let kua: number;
  if (gender === "男") {
    kua = modern ? 9 - root : 10 - root;
    if (kua <= 0) kua += 9;
    if (kua === 5) kua = 2;
  } else {
    kua = modern ? 6 + root : 5 + root;
    while (kua > 9) kua -= 9;
    if (kua === 5) kua = 8;
  }
  return kua;
}

const KUA_GUA: Record<number, { gua: string; group: "东四命" | "西四命" }> = {
  1: { gua: "坎", group: "东四命" },
  2: { gua: "坤", group: "西四命" },
  3: { gua: "震", group: "东四命" },
  4: { gua: "巽", group: "东四命" },
  6: { gua: "乾", group: "西四命" },
  7: { gua: "兑", group: "西四命" },
  8: { gua: "艮", group: "西四命" },
  9: { gua: "离", group: "东四命" },
};

function clamp(n: number) {
  return Math.max(0, Math.min(100, Math.round(n)));
}

function starScore(star: string, role: "door" | "sleep" | "kitchen" | "bath" | "living" | "light"): number {
  const table: Record<string, number> = {
    生气: 8,
    延年: 6,
    天医: 6,
    伏位: 3,
    祸害: -3,
    六煞: -5,
    五鬼: -7,
    绝命: -9,
    中宫: -2,
  };
  const base = table[star] ?? 0;
  if (role === "kitchen") {
    if (AUSPICIOUS.has(star)) return -2;
    if (star === "中宫") return -4;
    return 3;
  }
  if (role === "bath") {
    if (star === "绝命" || star === "五鬼") return 2;
    if (AUSPICIOUS.has(star)) return -3;
    return 0;
  }
  if (role === "sleep") return Math.round(base * 0.8);
  if (role === "door") return base;
  return Math.round(base * 0.45);
}

export function analyzeFengShui(input: FengShuiInput): FengShuiReport {
  const sitting = input.sitting ?? "坐北朝南";
  const meta = sittingMeta(sitting);
  const strengths: string[] = [];
  const warnings: string[] = [];
  const remedies: string[] = [];
  let score = 72;

  const rooms = input.pins.map((pin) => {
    const direction = directionFromPoint(pin.x, pin.y, input.northDeg);
    const hit = starFor(meta.gua, direction);
    return { ...pin, ...hit, label: ROOM_LABEL[pin.kind] };
  });

  const doors = rooms.filter((r) => r.kind === "door");
  const masters = rooms.filter((r) => r.kind === "master");
  const bedrooms = rooms.filter((r) => r.kind === "bedroom" || r.kind === "master");
  const kitchens = rooms.filter((r) => r.kind === "kitchen");
  const baths = rooms.filter((r) => r.kind === "bath");
  const livings = rooms.filter((r) => r.kind === "living");
  const balconies = rooms.filter((r) => r.kind === "balcony");

  if (doors.length === 0) {
    warnings.push("尚未标记入户门。大门方位决定纳气，建议先点出门口再看分数。");
    remedies.push("看房时站在门外，确认门开向哪一方，回到户型图上补上入户门标记。");
    score -= 4;
  }

  for (const room of rooms) {
    const place = room.direction === "C" ? "中宫" : `${DIRECTION_LABEL[room.direction]}方${room.palace}宫`;
    if (room.kind === "door") {
      score += starScore(room.star, "door");
      if (room.auspicious) strengths.push(`入户门落在${place}，八宅为${room.star}，纳气较顺。`);
      else if (room.direction === "C") warnings.push("入户门靠近中宫，开门见厅，私密性与气流都偏冲。");
      else warnings.push(`入户门落在${place}，八宅为${room.star}，属于需要留意的方位。`);
    } else if (room.kind === "master" || room.kind === "bedroom") {
      score += starScore(room.star, "sleep");
      if (room.auspicious) strengths.push(`${room.label}在${place}，${room.star}，适合安床久卧。`);
      else warnings.push(`${room.label}在${place}，${room.star}，长期睡眠宜再调整床位。`);
    } else if (room.kind === "kitchen") {
      score += starScore(room.star, "kitchen");
      if (room.direction === "C") warnings.push("厨房落在中宫，传统上称为火烧中庭，油烟与燥气容易散到全屋。");
      else if (room.auspicious) warnings.push(`厨房在${place}吉方，灶位占了${room.star}，日常宜保持清洁、少堆杂物。`);
      else strengths.push(`厨房在${place}，${room.star}，传统上可用灶位压住该方，但要保持干爽。`);
    } else if (room.kind === "bath") {
      score += starScore(room.star, "bath");
      if (room.direction === "C") warnings.push("卫生间落在中宫，湿气容易停在屋子中央。");
      else if (!room.auspicious) strengths.push(`卫生间在${place}，${room.star}，凶方作厕较能压住该方，仍需保持干燥。`);
      else warnings.push(`卫生间在${place}吉方，${room.star}被湿气占用，宜常关门、保持干爽。`);
    } else if (room.kind === "living") {
      score += starScore(room.star, "living");
      if (room.auspicious) strengths.push(`客厅在${place}，${room.star}，适合作为日常活动中心。`);
    } else if (room.kind === "balcony") {
      score += starScore(room.star, "light");
      if (room.direction === "W" || room.direction === "SW") {
        warnings.push("主采光面偏西或西南，下午西晒会比较明显。");
      } else if (room.auspicious) {
        strengths.push(`主采光面在${place}，${room.star}，光线与气口相对理想。`);
      }
    }
  }

  if (masters.some((r) => r.auspicious)) {
    remedies.push("主卧若已在吉方，床头可靠实墙，避免正对房门，睡眠会更稳。");
  } else if (masters.length > 0) {
    remedies.push("主卧若暂不能换房，可把床头调整到本宅吉方一侧，并用暖光床头灯，不必改动墙体。");
  }

  if (doors.some((d) => d.star === "绝命" || d.star === "五鬼")) {
    remedies.push("大门若在大凶方，可在门内放一座不挡路的屏风或挂门帘，减缓直冲，租房无需打孔改门。");
  }

  const checklist = input.checklist ?? {};
  const checklistScore: Array<[keyof Checklist, number, string, string]> = [
    ["chuanTang", -8, "存在穿堂煞，门与窗或阳台对穿，气流过急。", "在门与对窗之间放绿植或轻便屏风，让气流绕行，不必改窗。"],
    ["doorBath", -7, "大门正冲卫生间，开门见厕，湿气与秽气容易迎面而来。", "卫生间保持关门，门口放耐阴绿植，马桶盖常闭。"],
    ["doorKitchen", -6, "大门正冲厨房，开门见灶，火气外露。", "厨房门常关，或挂半帘，灶台保持干净。"],
    ["doorBedroom", -6, "大门正冲卧室，私密性不足，也容易被来气直冲。", "卧室门与大门之间用帘或高柜遮挡视线，床不要正对门口。"],
    ["kitchenBathNear", -4, "厨房与卫生间相邻，水火相贴，气味容易串。", "两处都保持排气，厨厕门不要同时敞开。"],
    ["kitchenBathCenter", -6, "厨房或卫生间位于屋子中央，中宫被火或水占据。", "中央厨厕务必保持干燥通风，客厅用暖光与绿植平衡。"],
    ["missingCorner", -7, "户型有明显缺角，对应方位的气场不完整。", "缺角处放一盏暖光灯或一盆圆叶绿植，补足明亮感，无需装修。"],
    ["westSun", -6, "严重西晒，下午燥热，休息区容易烦躁。", "西向窗加装可拆卸遮光帘或贴膜，傍晚再开窗通风。"],
    ["roadRush", -6, "窗外或楼下有路冲，车流直对住宅。", "临路一侧用厚窗帘与绿植缓冲，床尽量远离该窗。"],
    ["sharpCorner", -5, "室外有尖角对着窗户或大门。", "受冲的窗口挂浅色窗帘，室内避免镜子正对来角。"],
    ["powerLine", -5, "附近有高压线或大型电箱，环境气场较躁。", "该侧少作卧室，多用遮光帘，夜间保持安静。"],
    ["lightAir", 6, "采光通风良好，这是租房里很实际的加分项。", "保持对流通风，白天拉开窗帘即可。"],
  ];

  for (const [key, delta, warn, remedy] of checklistScore) {
    if (!checklist[key]) continue;
    score += delta;
    if (key === "lightAir") strengths.push(warn);
    else warnings.push(warn);
    remedies.push(remedy);
  }

  if (balconies.some((b) => b.direction === "W") && !checklist.westSun) {
    warnings.push("阳台或主采光面在西方，即使尚未勾选西晒，下午也建议实测温度。");
  }

  let kua: FengShuiReport["kua"] = null;
  if (input.birthYear && input.gender) {
    const number = kuaNumber(input.birthYear, input.gender);
    const info = KUA_GUA[number];
    const compatible = info.group === (meta.group === "东四宅" ? "东四命" : "西四命");
    kua = {
      number,
      gua: info.gua,
      group: info.group,
      compatible,
      note: compatible
        ? `命卦为${info.gua}，属${info.group}，与${meta.gua}宅同组，宅命相合。`
        : `命卦为${info.gua}，属${info.group}，与${meta.gua}宅不同组。租房可优先把床位移到个人吉方，不必强求换屋。`,
    };
    score += compatible ? 4 : -6;
    if (compatible) strengths.push(kua.note);
    else {
      warnings.push(kua.note);
      remedies.push("宅命不同组时，床头与书桌尽量朝向自己的生气或天医方，用软装调整即可。");
    }
  }

  if (bedrooms.length === 0) {
    warnings.push("尚未标记卧室。睡眠位置对租房舒适度影响很大，建议补上主卧。");
  }
  if (kitchens.length === 0 && baths.length === 0) {
    remedies.push("有空时把厨房和卫生间也标上，报告会更完整。");
  } else if (kitchens.length === 0) {
    remedies.push("有空时把厨房标上，报告会更完整。");
  } else if (baths.length === 0) {
    remedies.push("有空时把卫生间标上，报告会更完整。");
  }
  if (livings.length === 0 && rooms.length > 0) {
    strengths.push("已完成部分房间定位，可继续补上客厅与阳台。");
  }

  score = clamp(score);
  let headline = "格局大致可用，建议结合租金与通勤再决定。";
  if (score >= 82) headline = "吉位较清楚，适合列入优先对比。";
  else if (score >= 68) headline = "整体可住，几处隐患用软装就能缓一缓。";
  else if (score >= 52) headline = "隐患偏多，签约前最好再核对朝向与厨卫。";
  else headline = "风水隐患较集中，除非租金与地段特别合适，否则建议谨慎。";

  const unique = (items: string[]) => [...new Set(items)].slice(0, 8);

  return {
    score,
    headline,
    houseGua: meta.gua,
    houseGroup: meta.group,
    sitting,
    strengths: unique(strengths.length ? strengths : ["目前标记还少，先校准朝向并标出大门与主卧，亮点会更清楚。"]),
    warnings: unique(warnings.length ? warnings : ["暂未看到突出隐患。仍建议实地感受噪音、西晒与潮湿。"]),
    remedies: unique(remedies.length ? remedies : ["保持门口整洁、卧室暖光、厨厕干燥，就是租房里最省事的调整。"]),
    rooms,
    kua,
  };
}
