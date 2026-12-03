-- Preview test manager for Cinnamon Hakuraa Huraa Maldives.
-- Initial password is rotated on first login; see scripts/write-test-manager-login.mjs after deploy.
insert into managers (
  id,
  username,
  password_hash,
  display_name,
  property_name,
  disabled,
  must_change_password,
  recovery_codes_hashes
)
values (
  '11111111-1111-1111-1111-111111111101',
  'hakuraa.huraa',
  'scrypt$6682ba708648263ed8680d3e743f7830$4481526cbc75a76497439262d7669403455bbbb4dfc22036f06b794f4eb21761',
  'Hakuraa Huraa manager (test)',
  'Cinnamon Hakuraa Huraa Maldives',
  false,
  true,
  '[]'::jsonb
)
on conflict (id) do update set
  username = excluded.username,
  display_name = excluded.display_name,
  property_name = excluded.property_name,
  disabled = excluded.disabled,
  must_change_password = excluded.must_change_password;