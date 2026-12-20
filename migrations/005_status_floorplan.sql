alter table properties drop constraint if exists properties_status_chk;

update properties set status = '淘汰' where status = '已淘汰';
update properties set status = '待确认' where status in ('待看', '联系中', '已看', '备选', '已定');

alter table properties add constraint properties_status_chk
  check (status in ('满意', '待确认', '淘汰'));

alter table properties add column if not exists floorplan_image_url text;
