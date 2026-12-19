export const PROPERTY_TYPES = ["Condo", "HDB", "Landed", "Serviced Apt"] as const;
export const STATUSES = ["满意", "待确认", "淘汰"] as const;
export const DECISION_STATUSES = STATUSES;
export const FURNISHINGS = ["全配", "半配", "空房"] as const;
export const LEASE_TERMS = ["1年", "2年"] as const;
export const DISTRICTS = Array.from({ length: 28 }, (_, i) => `D${String(i + 1).padStart(2, "0")}`);

export type PropertyType = (typeof PROPERTY_TYPES)[number];
export type Status = (typeof STATUSES)[number];
export type Furnishing = (typeof FURNISHINGS)[number];
export type LeaseTerm = (typeof LEASE_TERMS)[number];

export type NoteItem = { id: string; text: string };

export type PhotoMeta = {
  id: number;
  kind: "photo" | "floorplan" | "cover";
  mime: string;
  filename: string;
};

export type Property = {
  id: number;
  isSample: boolean;
  name: string;
  unitNumber: string | null;
  propertyType: PropertyType;
  district: string | null;
  nearestMrt: string | null;
  walkMinutes: number | null;
  monthlyRent: number | null;
  sizeSqft: number | null;
  pricePerSqft: number | null;
  bedrooms: number | null;
  bathrooms: number | null;
  leaseTerm: string | null;
  moveInDate: string | null;
  furnishing: string | null;
  status: Status;
  rating: number | null;
  agentName: string | null;
  agentPhone: string | null;
  listingUrl: string | null;
  coverImageUrl: string | null;
  floorplanImageUrl: string | null;
  address: string | null;
  description: string | null;
  notes: string | null;
  pros: NoteItem[];
  cons: NoteItem[];
  viewingNotes: string | null;
  viewingAt: string | null;
  viewingLocationNote: string | null;
  fengShuiScore: number | null;
  fengShuiHeadline: string | null;
  coverPhotoId: number | null;
  floorplanPhotoId: number | null;
  photos: PhotoMeta[];
  createdAt: string;
  updatedAt: string;
};

export type PropertyInput = {
  name: string;
  unitNumber?: string | null;
  propertyType?: string;
  district?: string | null;
  nearestMrt?: string | null;
  walkMinutes?: number | null;
  monthlyRent?: number | null;
  sizeSqft?: number | null;
  bedrooms?: number | null;
  bathrooms?: number | null;
  leaseTerm?: string | null;
  moveInDate?: string | null;
  furnishing?: string | null;
  status?: string;
  rating?: number | null;
  agentName?: string | null;
  agentPhone?: string | null;
  listingUrl?: string | null;
  coverImageUrl?: string | null;
  floorplanImageUrl?: string | null;
  address?: string | null;
  description?: string | null;
  notes?: string | null;
  pros?: NoteItem[];
  cons?: NoteItem[];
  viewingNotes?: string | null;
  viewingAt?: string | null;
  viewingLocationNote?: string | null;
};

export const PRO_TAGS = [
  "近地铁",
  "采光好",
  "安静",
  "全新装修",
  "家具齐全",
  "通风好",
  "视野开阔",
  "管理完善",
  "楼下便利",
  "租金合适",
  "有泳池健身房",
  "可养宠物",
];

export const CON_TAGS = [
  "西晒",
  "临街吵",
  "装修旧",
  "面积偏小",
  "租金偏高",
  "走路偏远",
  "潮湿",
  "厨房偏小",
  "家具旧",
  "无电梯",
  "停车不便",
  "邻居嘈杂",
];
