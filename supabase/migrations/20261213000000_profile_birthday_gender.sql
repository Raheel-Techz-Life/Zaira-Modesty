-- Birthday and gender on customer profiles. Safe to run more than once.
alter table public.profiles add column if not exists date_of_birth date;
alter table public.profiles add column if not exists gender text;
alter table public.profiles drop constraint if exists profiles_gender_check;
alter table public.profiles add constraint profiles_gender_check check (gender is null or gender in ('female', 'male', 'other'));

-- Customers may edit only their own personal fields — never role.
revoke update on public.profiles from authenticated;
grant update (full_name, phone, avatar_url, date_of_birth, gender, updated_at) on public.profiles to authenticated;
