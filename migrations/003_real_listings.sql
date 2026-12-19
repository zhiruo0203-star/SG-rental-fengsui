alter table properties drop constraint if exists properties_status_chk;
alter table properties add constraint properties_status_chk
  check (status in ('待看', '联系中', '已看', '备选', '已淘汰', '已定'));

alter table viewer_prefs add column if not exists seed_version integer not null default 0;
