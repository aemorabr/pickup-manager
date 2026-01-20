# Guía Rápida de Inicio

## Setup en 10 minutos

### 1. Clonar e instalar
```bash
git clone <tu-repo>
cd pickup-manager
npm install
```

### 2. Supabase (5 min)
1. Crear proyecto en [supabase.com](https://supabase.com)
2. SQL Editor → Pegar contenido de `supabase/schema.sql` → Run
3. SQL Editor → Pegar contenido de `supabase/seed.sql` → Run
4. Storage → Create bucket `receipts` (privado)
5. Authentication → Email → Enable Magic Link
6. Settings → API → Copiar URL y keys

### 3. Turnstile (2 min)
1. [Cloudflare Dashboard](https://dash.cloudflare.com) → Turnstile
2. Add Site → Domain: `localhost` → Managed
3. Copiar Site Key y Secret Key

### 4. Google Vision (2 min)
1. [Google Cloud Console](https://console.cloud.google.com)
2. Enable "Cloud Vision API"
3. Create API Key
4. Copiar API Key

### 5. Resend (1 min)
1. [resend.com](https://resend.com) → Sign up
2. Create API Key
3. Copiar API Key

### 6. Variables de entorno
```bash
cp .env.local.example .env.local
```

Editar `.env.local` con tus keys.

### 7. Ejecutar
```bash
npm run dev
```

Abrir http://localhost:3000

### 8. Crear admin
1. Ir a http://localhost:3000/admin/login
2. Ingresar tu email
3. Revisar email y hacer click en Magic Link
4. En Supabase Dashboard → Authentication → Users → Copiar tu User ID
5. SQL Editor → Ejecutar:
```sql
INSERT INTO tenant_members (tenant_id, user_id, role)
SELECT id, 'TU_USER_ID_AQUI', 'owner'
FROM tenants WHERE slug = 'volcanes';
```

### 9. Probar
- Admin: http://localhost:3000/admin
- Público: http://localhost:3000/t/volcanes/p/[EVENT_ID]
  - Obtener EVENT_ID desde el admin

### 10. Deploy a Vercel
```bash
vercel
```

Configurar las mismas variables de entorno en Vercel Dashboard.

## URLs importantes

- **Admin login:** `/admin/login`
- **Admin dashboard:** `/admin`
- **Evento público:** `/t/{tenantSlug}/p/{eventId}`
- **API registro:** `/api/register`
- **Cron quórum:** `/api/cron/check-quorum`

## Troubleshooting

### Error: No autorizado en admin
- Verificar que el usuario esté en `tenant_members`
- Verificar que la sesión esté activa

### Error: Captcha fallido
- Verificar TURNSTILE_SECRET_KEY
- Verificar que el dominio esté configurado en Cloudflare

### Error: OCR no funciona
- Verificar GOOGLE_VISION_API_KEY
- Verificar que la API esté habilitada en Google Cloud

### Error: Emails no se envían
- Verificar RESEND_API_KEY
- Verificar EMAIL_FROM (debe ser dominio verificado)

### Cron no ejecuta
- En Vercel, el cron solo funciona en producción
- Para testing local, llamar manualmente: `curl http://localhost:3000/api/cron/check-quorum`

## Estructura de datos

### Tenant (Equipo)
- slug: identificador único (ej: "volcanes")
- name: nombre del equipo
- sinpe_number: número para pagos
- default_price_crc: precio por defecto

### Event (Pickup)
- title: nombre del evento
- starts_at: fecha/hora (timezone Costa Rica)
- price_crc: costo
- min_quorum: mínimo de personas (default 14)
- capacity: máximo de personas (opcional)
- status: scheduled | confirmed | not_confirmed | canceled

### Registration (Inscripción)
- full_name, email, phone
- payment_method: sinpe | efectivo
- status: pending | approved | rejected | canceled
- receipt_path: ruta del comprobante (si SINPE)
- ocr_*: datos extraídos del OCR
- validation_score: 0-1 (confianza del OCR)
- validation_flags: alertas (amount_mismatch, etc.)

## Costos mensuales estimados

- Supabase: $0 (free tier)
- Vercel: $0 (free tier)
- Turnstile: $0 (gratis)
- Google Vision: $0-2 (~50 imágenes/mes)
- Resend: $0 (free tier 100 emails/día)

**Total: $0-2/mes**
