-- Joker offline-first versioned app-record synchronization. Run after schema.sql.
alter table public.app_records add column if not exists sync_mutation_id uuid;
create or replace function public.sync_app_record(p_app_key text,p_record_key text,p_data jsonb,p_base_updated_at timestamptz default null,p_mutation_id uuid default null)
returns jsonb language plpgsql security definer set search_path=pg_catalog,public,auth as $$
declare v_owner uuid:=auth.uid();v_row public.app_records%rowtype;
begin
 if v_owner is null then raise exception 'AUTH_REQUIRED';end if;
 if p_app_key is null or length(trim(p_app_key)) not between 1 and 100 or p_record_key is null or length(trim(p_record_key)) not between 1 and 120 or p_data is null or jsonb_typeof(p_data) is distinct from 'object' or p_mutation_id is null then raise exception 'INVALID_SYNC_PAYLOAD';end if;
 select * into v_row from public.app_records where owner_id=v_owner and app_key=trim(p_app_key) and record_key=trim(p_record_key) for update;
 if found then
  if v_row.sync_mutation_id=p_mutation_id then return jsonb_build_object('ok',true,'conflict',false,'idempotent',true,'data',v_row.data,'updatedAt',v_row.updated_at,'mutationId',v_row.sync_mutation_id);end if;
  if p_base_updated_at is null or p_base_updated_at is distinct from v_row.updated_at then return jsonb_build_object('ok',false,'conflict',true,'serverMissing',false,'serverData',v_row.data,'serverUpdatedAt',v_row.updated_at);end if;
  update public.app_records set data=p_data,updated_at=clock_timestamp(),sync_mutation_id=p_mutation_id where id=v_row.id returning * into v_row;
 else
  if p_base_updated_at is not null then return jsonb_build_object('ok',false,'conflict',true,'serverMissing',true,'serverData',null,'serverUpdatedAt',null);end if;
  begin insert into public.app_records(owner_id,app_key,record_key,data,updated_at,sync_mutation_id) values(v_owner,trim(p_app_key),trim(p_record_key),p_data,clock_timestamp(),p_mutation_id) returning * into v_row;
  exception when unique_violation then select * into v_row from public.app_records where owner_id=v_owner and app_key=trim(p_app_key) and record_key=trim(p_record_key) for update;return jsonb_build_object('ok',false,'conflict',true,'serverMissing',false,'serverData',v_row.data,'serverUpdatedAt',v_row.updated_at);end;
 end if;
 return jsonb_build_object('ok',true,'conflict',false,'idempotent',false,'data',v_row.data,'updatedAt',v_row.updated_at,'mutationId',v_row.sync_mutation_id);
end;
$$;
revoke all on function public.sync_app_record(text,text,jsonb,timestamptz,uuid) from public,anon;
grant execute on function public.sync_app_record(text,text,jsonb,timestamptz,uuid) to authenticated;
