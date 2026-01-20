# Queries SQL Útiles

## Gestión de Tenants

### Crear un nuevo tenant
```sql
INSERT INTO tenants (slug, name, sinpe_number, default_price_crc)
VALUES ('mi-equipo', 'Mi Equipo Ultimate', '88888888', 3000);
```

### Listar todos los tenants
```sql
SELECT * FROM tenants ORDER BY created_at DESC;
```

### Actualizar número SINPE
```sql
UPDATE tenants 
SET sinpe_number = '99999999'
WHERE slug = 'volcanes';
```

## Gestión de Usuarios Admin

### Hacer admin a un usuario
```sql
-- Primero obtén el user_id del usuario en Authentication > Users
-- Luego obtén el tenant_id del tenant

INSERT INTO tenant_members (tenant_id, user_id, role)
VALUES (
  (SELECT id FROM tenants WHERE slug = 'volcanes'),
  'user-uuid-aqui',
  'owner'
);
```

### Listar admins de un tenant
```sql
SELECT 
  tm.role,
  u.email,
  tm.created_at
FROM tenant_members tm
JOIN auth.users u ON tm.user_id = u.id
WHERE tm.tenant_id = (SELECT id FROM tenants WHERE slug = 'volcanes')
ORDER BY tm.created_at;
```

### Cambiar rol de un admin
```sql
UPDATE tenant_members
SET role = 'admin'
WHERE user_id = 'user-uuid-aqui'
  AND tenant_id = (SELECT id FROM tenants WHERE slug = 'volcanes');
```

### Remover admin
```sql
DELETE FROM tenant_members
WHERE user_id = 'user-uuid-aqui'
  AND tenant_id = (SELECT id FROM tenants WHERE slug = 'volcanes');
```

## Gestión de Eventos

### Crear evento semanal recurrente
```sql
-- Crear pickup para los próximos 4 martes a las 8pm
INSERT INTO events (tenant_id, title, starts_at, price_crc, min_quorum, capacity, status)
SELECT 
  id,
  'Pickup Semanal - Martes',
  (CURRENT_DATE + (INTERVAL '1 week' * generate_series(1, 4)) + INTERVAL '2 days' + TIME '20:00:00') AT TIME ZONE 'America/Costa_Rica',
  3000,
  14,
  20,
  'scheduled'
FROM tenants WHERE slug = 'volcanes';
```

### Listar eventos próximos
```sql
SELECT 
  e.title,
  e.starts_at AT TIME ZONE 'America/Costa_Rica' as starts_at_cr,
  e.status,
  COUNT(r.id) as inscripciones,
  e.min_quorum,
  e.capacity
FROM events e
LEFT JOIN registrations r ON e.id = r.event_id AND r.status != 'canceled'
WHERE e.tenant_id = (SELECT id FROM tenants WHERE slug = 'volcanes')
  AND e.starts_at > NOW()
GROUP BY e.id
ORDER BY e.starts_at;
```

### Cancelar un evento
```sql
UPDATE events
SET status = 'canceled'
WHERE id = 'event-uuid-aqui';
```

### Eventos sin quórum
```sql
SELECT 
  e.title,
  e.starts_at,
  COUNT(r.id) as inscripciones,
  e.min_quorum,
  e.min_quorum - COUNT(r.id) as faltan
FROM events e
LEFT JOIN registrations r ON e.id = r.event_id AND r.status != 'canceled'
WHERE e.tenant_id = (SELECT id FROM tenants WHERE slug = 'volcanes')
  AND e.starts_at > NOW()
  AND e.status = 'scheduled'
GROUP BY e.id
HAVING COUNT(r.id) < e.min_quorum
ORDER BY e.starts_at;
```

## Gestión de Inscripciones

### Listar inscripciones de un evento
```sql
SELECT 
  r.full_name,
  r.email,
  r.phone,
  r.payment_method,
  r.status,
  r.validation_score,
  r.validation_flags,
  r.created_at
FROM registrations r
WHERE r.event_id = 'event-uuid-aqui'
ORDER BY r.created_at DESC;
```

### Inscripciones pendientes de revisión (SINPE)
```sql
SELECT 
  e.title as evento,
  r.full_name,
  r.email,
  r.payment_method,
  r.ocr_amount,
  r.validation_score,
  r.validation_flags,
  r.created_at
FROM registrations r
JOIN events e ON r.event_id = e.id
WHERE r.payment_method = 'sinpe'
  AND r.status = 'pending'
  AND e.tenant_id = (SELECT id FROM tenants WHERE slug = 'volcanes')
ORDER BY r.created_at DESC;
```

### Aprobar todas las inscripciones en efectivo
```sql
UPDATE registrations
SET status = 'approved'
WHERE payment_method = 'efectivo'
  AND status = 'pending'
  AND event_id IN (
    SELECT id FROM events 
    WHERE tenant_id = (SELECT id FROM tenants WHERE slug = 'volcanes')
  );
```

### Inscripciones con alertas de OCR
```sql
SELECT 
  e.title,
  r.full_name,
  r.email,
  r.validation_flags,
  r.ocr_amount,
  e.price_crc as precio_esperado,
  r.created_at
FROM registrations r
JOIN events e ON r.event_id = e.id
WHERE r.validation_flags != '[]'::jsonb
  AND e.tenant_id = (SELECT id FROM tenants WHERE slug = 'volcanes')
ORDER BY r.created_at DESC;
```

## Estadísticas

### Resumen por evento
```sql
SELECT 
  e.title,
  e.starts_at AT TIME ZONE 'America/Costa_Rica' as fecha,
  e.status,
  COUNT(r.id) FILTER (WHERE r.status != 'canceled') as total_inscritos,
  COUNT(r.id) FILTER (WHERE r.status = 'approved') as aprobados,
  COUNT(r.id) FILTER (WHERE r.status = 'pending') as pendientes,
  COUNT(r.id) FILTER (WHERE r.payment_method = 'sinpe') as sinpe,
  COUNT(r.id) FILTER (WHERE r.payment_method = 'efectivo') as efectivo,
  SUM(CASE WHEN r.status = 'approved' THEN e.price_crc ELSE 0 END) as ingresos_confirmados
FROM events e
LEFT JOIN registrations r ON e.id = r.event_id
WHERE e.tenant_id = (SELECT id FROM tenants WHERE slug = 'volcanes')
GROUP BY e.id
ORDER BY e.starts_at DESC;
```

### Top jugadores por asistencia
```sql
SELECT 
  r.full_name,
  r.email,
  COUNT(*) as eventos_inscritos,
  COUNT(*) FILTER (WHERE r.status = 'approved') as eventos_aprobados
FROM registrations r
JOIN events e ON r.event_id = e.id
WHERE e.tenant_id = (SELECT id FROM tenants WHERE slug = 'volcanes')
  AND e.starts_at < NOW()
GROUP BY r.email, r.full_name
ORDER BY eventos_aprobados DESC
LIMIT 20;
```

### Ingresos por mes
```sql
SELECT 
  DATE_TRUNC('month', e.starts_at) as mes,
  COUNT(DISTINCT e.id) as eventos,
  COUNT(r.id) FILTER (WHERE r.status = 'approved') as inscripciones_aprobadas,
  SUM(CASE WHEN r.status = 'approved' THEN e.price_crc ELSE 0 END) as ingresos
FROM events e
LEFT JOIN registrations r ON e.id = r.event_id
WHERE e.tenant_id = (SELECT id FROM tenants WHERE slug = 'volcanes')
  AND e.starts_at >= NOW() - INTERVAL '6 months'
GROUP BY DATE_TRUNC('month', e.starts_at)
ORDER BY mes DESC;
```

## Mantenimiento

### Limpiar eventos antiguos (más de 6 meses)
```sql
DELETE FROM events
WHERE starts_at < NOW() - INTERVAL '6 months'
  AND tenant_id = (SELECT id FROM tenants WHERE slug = 'volcanes');
```

### Limpiar inscripciones canceladas antiguas
```sql
DELETE FROM registrations
WHERE status = 'canceled'
  AND created_at < NOW() - INTERVAL '3 months';
```

### Ver tamaño de tablas
```sql
SELECT 
  schemaname,
  tablename,
  pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) AS size
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC;
```

## Debugging

### Ver últimas inscripciones con detalles
```sql
SELECT 
  r.*,
  e.title as evento,
  e.price_crc,
  t.name as tenant
FROM registrations r
JOIN events e ON r.event_id = e.id
JOIN tenants t ON e.tenant_id = t.id
ORDER BY r.created_at DESC
LIMIT 10;
```

### Ver eventos que deberían verificarse por quórum
```sql
SELECT 
  e.id,
  e.title,
  e.starts_at,
  e.status,
  NOW() + INTERVAL '2 hours' as dos_horas_desde_ahora,
  COUNT(r.id) FILTER (WHERE r.status != 'canceled') as inscritos,
  e.min_quorum
FROM events e
LEFT JOIN registrations r ON e.id = r.event_id
WHERE e.starts_at BETWEEN NOW() + INTERVAL '2 hours' AND NOW() + INTERVAL '2.25 hours'
  AND e.status = 'scheduled'
GROUP BY e.id;
```

### Ver comprobantes con bajo score de validación
```sql
SELECT 
  e.title,
  r.full_name,
  r.email,
  r.validation_score,
  r.validation_flags,
  r.receipt_path
FROM registrations r
JOIN events e ON r.event_id = e.id
WHERE r.validation_score < 0.7
  AND r.payment_method = 'sinpe'
ORDER BY r.validation_score ASC;
```

## Backups

### Exportar datos de un tenant
```sql
-- Copiar el resultado y guardarlo
COPY (
  SELECT * FROM events 
  WHERE tenant_id = (SELECT id FROM tenants WHERE slug = 'volcanes')
) TO '/tmp/events_backup.csv' WITH CSV HEADER;

COPY (
  SELECT r.* FROM registrations r
  JOIN events e ON r.event_id = e.id
  WHERE e.tenant_id = (SELECT id FROM tenants WHERE slug = 'volcanes')
) TO '/tmp/registrations_backup.csv' WITH CSV HEADER;
```

## Triggers útiles

### Notificar cuando se alcanza el quórum
```sql
CREATE OR REPLACE FUNCTION notify_quorum_reached()
RETURNS TRIGGER AS $$
DECLARE
  event_record RECORD;
  registration_count INTEGER;
BEGIN
  SELECT * INTO event_record FROM events WHERE id = NEW.event_id;
  
  SELECT COUNT(*) INTO registration_count
  FROM registrations
  WHERE event_id = NEW.event_id AND status != 'canceled';
  
  IF registration_count = event_record.min_quorum THEN
    -- Aquí podrías enviar una notificación
    RAISE NOTICE 'Evento % alcanzó el quórum con % inscritos', event_record.title, registration_count;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER check_quorum_on_registration
AFTER INSERT OR UPDATE ON registrations
FOR EACH ROW
EXECUTE FUNCTION notify_quorum_reached();
```
