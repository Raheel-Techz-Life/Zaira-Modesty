update public.storefront_content
set
  content = jsonb_set(content, '{instagramUrl}', '"https://www.instagram.com/zaira_modesty_/"'::jsonb, true),
  updated_at = now()
where id = 'homepage'
  and (content->>'instagramUrl' is null or btrim(content->>'instagramUrl') = '');
