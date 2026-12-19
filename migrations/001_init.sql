create table if not exists viewer_prefs (
  owner_sub text not null,
  stage text not null,
  samples_cleared boolean not null default false,
  primary key (owner_sub, stage)
);

create table if not exists properties (
  id bigint generated always as identity primary key,
  owner_sub text not null,
  stage text not null,
  is_sample boolean not null default false,
  name text not null,
  property_type text not null default 'Condo',
  district text,
  nearest_mrt text,
  walk_minutes integer,
  monthly_rent numeric(10, 2),
  size_sqft numeric(10, 2),
  bedrooms numeric(4, 1),
  bathrooms numeric(4, 1),
  lease_term text,
  move_in_date date,
  furnishing text,
  status text not null default '待看',
  rating integer,
  agent_name text,
  agent_phone text,
  listing_url text,
  address text,
  description text,
  notes text,
  pros jsonb not null default '[]'::jsonb,
  cons jsonb not null default '[]'::jsonb,
  viewing_notes text,
  feng_shui_score integer,
  feng_shui_headline text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint properties_status_chk check (status in ('待看', '已看', '备选', '已淘汰', '已定')),
  constraint properties_type_chk check (property_type in ('Condo', 'HDB', 'Landed', 'Serviced Apt')),
  constraint properties_rating_chk check (rating is null or (rating between 1 and 5)),
  constraint properties_score_chk check (feng_shui_score is null or (feng_shui_score between 0 and 100)),
  constraint properties_walk_chk check (walk_minutes is null or (walk_minutes between 0 and 90)),
  constraint properties_stage_chk check (stage in ('production', 'preview'))
);

create index if not exists properties_owner_idx on properties (owner_sub, stage, updated_at desc);

create table if not exists photos (
  id bigint generated always as identity primary key,
  property_id bigint not null references properties (id) on delete cascade,
  owner_sub text not null,
  stage text not null,
  kind text not null,
  mime text not null,
  filename text not null,
  bytes bytea not null,
  created_at timestamptz not null default now(),
  constraint photos_kind_chk check (kind in ('photo', 'floorplan', 'cover')),
  constraint photos_stage_chk check (stage in ('production', 'preview'))
);

create index if not exists photos_property_idx on photos (property_id);
create index if not exists photos_owner_idx on photos (owner_sub, stage);

create table if not exists fengshui (
  property_id bigint primary key references properties (id) on delete cascade,
  owner_sub text not null,
  stage text not null,
  north_deg numeric(6, 2) not null default 0,
  sitting text,
  floorplan_photo_id bigint references photos (id) on delete set null,
  pins jsonb not null default '[]'::jsonb,
  checklist jsonb not null default '{}'::jsonb,
  birth_year integer,
  gender text,
  report jsonb,
  updated_at timestamptz not null default now(),
  constraint fengshui_stage_chk check (stage in ('production', 'preview')),
  constraint fengshui_gender_chk check (gender is null or gender in ('男', '女')),
  constraint fengshui_year_chk check (birth_year is null or (birth_year between 1920 and 2020))
);

create index if not exists fengshui_owner_idx on fengshui (owner_sub, stage);
create index if not exists fengshui_floorplan_idx on fengshui (floorplan_photo_id);
