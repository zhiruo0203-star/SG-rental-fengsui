alter table properties add column if not exists viewing_at text;
alter table properties add column if not exists viewing_location_note text;

create index if not exists properties_viewing_at_idx
  on properties (owner_sub, stage, viewing_at);
