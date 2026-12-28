-- Two-user RLS integration test. Run with: supabase test db
-- Every inserted auth user and row is rolled back; no persistent test accounts remain.
begin;
do $$
declare
  a uuid := '11111111-1111-4111-8111-111111111111';
  b uuid := '22222222-2222-4222-8222-222222222222';
  n integer;
begin
  insert into auth.users(id,email)
  values(a,'joker-rls-a@test.invalid'),(b,'joker-rls-b@test.invalid')
  on conflict(id) do nothing;

  perform set_config('request.jwt.claim.sub',a::text,true);
  perform set_config('role','authenticated',true);

  insert into public.products(owner_id,name,price,stock)
    values(a,'rls-product-do',1,2);
  insert into public.app_records(owner_id,app_key,record_key,data)
    values(a,'rls-do','a','{}');
  insert into public.digital_apps(owner_id,name,kind)
    values(a,'rls-app-do','تطبيق');

  perform set_config('request.jwt.claim.sub',b::text,true);
  select count(*) into n from public.products where name='rls-product-do';
  if n<>0 then raise exception 'FAIL: user B can read user A product'; end if;
  select count(*) into n from public.app_records where app_key='rls-do';
  if n<>0 then raise exception 'FAIL: user B can read user A app record'; end if;
  select count(*) into n from public.digital_apps where name='rls-app-do';
  if n<>0 then raise exception 'FAIL: user B can read user A digital app'; end if;

  delete from public.products where name='rls-product-do';
  get diagnostics n = row_count;
  if n<>0 then raise exception 'FAIL: user B deleted user A product'; end if;
  delete from public.app_records where app_key='rls-do';
  get diagnostics n = row_count;
  if n<>0 then raise exception 'FAIL: user B deleted user A app record'; end if;
  delete from public.digital_apps where name='rls-app-do';
  get diagnostics n = row_count;
  if n<>0 then raise exception 'FAIL: user B deleted user A digital app'; end if;

  perform set_config('request.jwt.claim.sub',a::text,true);
  select count(*) into n from public.products where name='rls-product-do';
  if n<>1 then raise exception 'FAIL: user A cannot read own product'; end if;
  select count(*) into n from public.app_records where app_key='rls-do';
  if n<>1 then raise exception 'FAIL: user A cannot read own app record'; end if;
  select count(*) into n from public.digital_apps where name='rls-app-do';
  if n<>1 then raise exception 'FAIL: user A cannot read own digital app'; end if;

  delete from public.products where name='rls-product-do';
  get diagnostics n = row_count;
  if n<>1 then raise exception 'FAIL: user A cannot delete own product'; end if;
  delete from public.app_records where app_key='rls-do';
  get diagnostics n = row_count;
  if n<>1 then raise exception 'FAIL: user A cannot delete own app record'; end if;
  delete from public.digital_apps where name='rls-app-do';
  get diagnostics n = row_count;
  if n<>1 then raise exception 'FAIL: user A cannot delete own digital app'; end if;

  perform set_config('role','none',true);
  delete from auth.users where id in (a,b);
  raise notice 'PASS: two-user RLS insert/read/isolation/delete checks';
end $$;
rollback;
