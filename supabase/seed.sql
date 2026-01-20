INSERT INTO tenants (slug, name, sinpe_number, default_price_crc)
VALUES ('volcanes', 'Volcanes Ultimate', '88888888', 3000);

INSERT INTO events (tenant_id, title, starts_at, price_crc, min_quorum, capacity, status)
SELECT 
  id,
  'Pickup Semanal - Martes',
  (CURRENT_DATE + INTERVAL '5 days' + TIME '20:00:00') AT TIME ZONE 'America/Costa_Rica',
  3000,
  14,
  20,
  'scheduled'
FROM tenants WHERE slug = 'volcanes';
