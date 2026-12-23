-- Local development seed for `supabase db reset`
-- Note: Auth users are created via Supabase Studio or /login; this seeds public newsletter sample.

insert into public.newsletter_subscribers (email, locale, source)
values
  ('founder@shipzero.dev', 'en', 'seed'),
  ('builder@shipzero.dev', 'zh', 'seed')
on conflict (email) do nothing;
