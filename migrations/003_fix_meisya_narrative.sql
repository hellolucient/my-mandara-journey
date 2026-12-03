-- Remove mistaken photo caption prefix on Luh Meisya Pratiwi's card only (production data fix).
update stories
set
  narrative = regexp_replace(narrative, '^Before\s+After\s*', '', 'i'),
  updated_at = now()
where
  id = '211db6fe-632b-40b6-afbf-0006c3f9dc8f'
  and narrative ~* '^Before\s+After';