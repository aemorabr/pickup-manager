# Pickup Manager

Sistema completo de gestión de pickups semanales de Ultimate Frisbee con soporte multi-tenant.

## Características

- ✅ Multi-tenant (múltiples equipos)
- ✅ Inscripción pública sin login
- ✅ Validación automática de pagos SINPE con OCR
- ✅ Verificación de quórum automática (2 horas antes)
- ✅ Dashboard admin con calendario y lista
- ✅ Protección anti-abuso (Captcha, rate limiting)
- ✅ Notificaciones por email
- ✅ Económico (tiers gratuitos)

## Stack Tecnológico

- **Frontend/Backend:** Next.js 14 (App Router) + TypeScript + Tailwind CSS
- **Base de datos:** Supabase (PostgreSQL)
- **Autenticación:** Supabase Auth (Magic Link)
- **Storage:** Supabase Storage
- **Hosting:** Vercel (con Cron Jobs)
- **Captcha:** Cloudflare Turnstile
- **OCR:** Google Cloud Vision API
- **Email:** Resend

## Configuración Inicial

### 1. Crear proyecto Supabase

1. Ve a [supabase.com](https://supabase.com) y crea una cuenta
2. Crea un nuevo proyecto
3. Anota la URL y las API keys (anon y service_role)

### 2. Configurar base de datos

Ejecuta las migraciones SQL en el SQL Editor de Supabase:

```bash
# En Supabase Dashboard > SQL Editor
# Ejecuta el contenido de: supabase/schema.sql
```

Opcionalmente, ejecuta el seed para datos de ejemplo:

```bash
# Ejecuta el contenido de: supabase/seed.sql
```

### 3. Configurar Storage

1. En Supabase Dashboard > Storage
2. Crea un bucket llamado `receipts`
3. Configúralo como **privado**

### 4. Configurar Auth

1. En Supabase Dashboard > Authentication > Providers
2. Habilita **Email** provider
3. Configura Magic Link:
   - Deshabilita "Confirm email"
   - Configura el redirect URL: `https://tu-dominio.com/admin`

### 5. Hacer admin a un usuario

Después de que un usuario se registre con Magic Link:

```sql
-- Obtén el user_id del usuario en Authentication > Users
-- Luego ejecuta:
INSERT INTO tenant_members (tenant_id, user_id, role)
SELECT id, 'USER_ID_AQUI', 'owner'
FROM tenants WHERE slug = 'volcanes';
```

### 6. Configurar Cloudflare Turnstile

1. Ve a [Cloudflare Dashboard](https://dash.cloudflare.com)
2. Turnstile > Add Site
3. Configura:
   - Domain: tu dominio o `localhost` para desarrollo
   - Widget Mode: Managed
4. Anota el Site Key y Secret Key

### 7. Configurar Google Cloud Vision API

1. Ve a [Google Cloud Console](https://console.cloud.google.com)
2. Crea un proyecto nuevo o usa uno existente
3. Habilita "Cloud Vision API"
4. Crea credenciales:
   - APIs & Services > Credentials
   - Create Credentials > API Key
5. Anota la API Key

### 8. Configurar Resend

1. Ve a [resend.com](https://resend.com) y crea una cuenta
2. Verifica tu dominio (o usa el dominio de prueba)
3. Crea una API Key
4. Anota la API Key y el email FROM

### 9. Variables de entorno

Copia `.env.local.example` a `.env.local` y completa:

```bash
cp .env.local.example .env.local
```

Edita `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=https://tu-proyecto.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=tu-anon-key
SUPABASE_SERVICE_ROLE_KEY=tu-service-role-key

NEXT_PUBLIC_TURNSTILE_SITE_KEY=tu-turnstile-site-key
TURNSTILE_SECRET_KEY=tu-turnstile-secret-key

GOOGLE_VISION_API_KEY=tu-google-vision-api-key

RESEND_API_KEY=tu-resend-api-key
EMAIL_FROM=noreply@tudominio.com

NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 10. Instalar dependencias

```bash
npm install
```

### 11. Ejecutar en desarrollo

```bash
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000)

## Deployment en Vercel

### 1. Conectar repositorio

1. Ve a [vercel.com](https://vercel.com)
2. Import Git Repository
3. Selecciona tu repositorio

### 2. Configurar variables de entorno

En Vercel Dashboard > Settings > Environment Variables, agrega todas las variables de `.env.local`

### 3. Configurar Cron Job

El archivo `vercel.json` ya está configurado para ejecutar el cron cada 30 minutos.

Opcionalmente, agrega una variable `CRON_SECRET` para mayor seguridad:

```env
CRON_SECRET=un-secreto-aleatorio
```

### 4. Deploy

```bash
npm run build
```

O simplemente haz push a tu repositorio y Vercel desplegará automáticamente.

## Uso

### URLs Públicas

Los usuarios se inscriben en:
```
https://tu-dominio.com/t/{tenantSlug}/p/{eventId}
```

Ejemplo:
```
https://tu-dominio.com/t/volcanes/p/123e4567-e89b-12d3-a456-426614174000
```

### Admin

Los administradores acceden en:
```
https://tu-dominio.com/admin
```

1. Ingresan su email
2. Reciben un Magic Link por email
3. Acceden al dashboard

### Funcionalidades Admin

- **Calendario:** Vista de eventos en calendario interactivo
- **Lista:** Vista de eventos en tabla
- **Ver inscripciones:** Click en evento para ver todos los inscritos
- **Aprobar/Rechazar:** Revisar comprobantes SINPE y aprobar/rechazar
- **OCR automático:** El sistema extrae monto, referencia y fecha del comprobante
- **Notas:** Agregar notas a cada inscripción

### Quórum Automático

El sistema verifica automáticamente 2 horas antes de cada evento:

- Cuenta todos los inscritos (excepto cancelados)
- Si hay >= min_quorum (default 14): marca como "confirmado"
- Si no: marca como "no confirmado"
- Envía email a todos los admins del tenant

## Estructura del Proyecto

```
pickup-manager/
├── src/
│   ├── app/
│   │   ├── admin/              # Dashboard admin
│   │   ├── api/                # API routes
│   │   │   ├── register/       # Registro público
│   │   │   ├── admin/          # Endpoints admin
│   │   │   └── cron/           # Cron jobs
│   │   └── t/[tenantSlug]/p/[eventId]/  # Páginas públicas
│   ├── components/             # Componentes React
│   └── lib/                    # Utilidades
│       ├── supabase-client.ts  # Cliente público
│       ├── supabase-admin.ts   # Cliente admin
│       ├── ocr.ts              # OCR y validación
│       ├── turnstile.ts        # Captcha
│       └── email.ts            # Notificaciones
├── supabase/
│   ├── schema.sql              # Schema de BD
│   └── seed.sql                # Datos de ejemplo
└── vercel.json                 # Config de Vercel Cron
```

## Seguridad

- ✅ Row Level Security (RLS) en todas las tablas
- ✅ Usuarios públicos NO tienen acceso directo a DB
- ✅ Todas las inserciones pasan por API Routes con service role
- ✅ Captcha obligatorio en formularios públicos
- ✅ Rate limiting por IP
- ✅ Dedupe por email y teléfono
- ✅ Storage privado con signed URLs

## Costos Estimados

Con ~50 personas/evento y pickups semanales:

- **Supabase:** Free tier (hasta 500MB DB, 1GB storage)
- **Vercel:** Free tier (100GB bandwidth)
- **Cloudflare Turnstile:** Free
- **Google Vision API:** ~$1.50/1000 imágenes (primeras 1000 gratis/mes)
- **Resend:** Free tier (100 emails/día)

**Total estimado:** $0-5/mes

## Soporte

Para problemas o preguntas, revisa:

1. Logs de Vercel (Runtime Logs)
2. Logs de Supabase (Database > Logs)
3. Console del navegador (errores frontend)

## Licencia

MIT
