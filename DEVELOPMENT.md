# Desarrollo Local

## Scripts disponibles

```bash
npm run dev      # Servidor de desarrollo
npm run build    # Build de producción
npm run start    # Servidor de producción
npm run lint     # Linter
```

## Testing del flujo completo

### 1. Crear un evento
```sql
-- En Supabase SQL Editor
INSERT INTO events (tenant_id, title, starts_at, price_crc, min_quorum, capacity, status)
SELECT 
  id,
  'Pickup de Prueba',
  NOW() + INTERVAL '3 hours',  -- 3 horas desde ahora
  3000,
  14,
  20,
  'scheduled'
FROM tenants WHERE slug = 'volcanes'
RETURNING id;
```

Copia el ID del evento retornado.

### 2. Probar inscripción pública
1. Ir a: `http://localhost:3000/t/volcanes/p/{EVENT_ID}`
2. Llenar formulario
3. Si eliges SINPE, sube una imagen de prueba
4. Completar captcha
5. Enviar

### 3. Revisar en admin
1. Ir a: `http://localhost:3000/admin`
2. Ver el evento en calendario o lista
3. Click en "Ver inscripciones"
4. Revisar OCR (si fue SINPE)
5. Aprobar o rechazar

### 4. Probar cron de quórum
```bash
# Llamar manualmente el endpoint
curl http://localhost:3000/api/cron/check-quorum
```

O esperar a que el evento esté a 2 horas de iniciar.

## Testing de OCR

Para probar el OCR, necesitas una imagen de comprobante SINPE. Puedes:

1. Usar una captura real de SINPE Móvil
2. Crear una imagen de prueba con texto que incluya:
   - Monto: "₡3000" o "3000 colones"
   - Referencia: "ABC123456"
   - Fecha/hora: "25/12/2024 14:30"

El OCR intentará extraer estos datos automáticamente.

## Variables de entorno para desarrollo

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=http://localhost:54321  # Si usas Supabase local
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
SUPABASE_SERVICE_ROLE_KEY=...

# Turnstile (usar modo de prueba)
NEXT_PUBLIC_TURNSTILE_SITE_KEY=1x00000000000000000000AA  # Test key
TURNSTILE_SECRET_KEY=1x0000000000000000000000000000000AA  # Test key

# Google Vision
GOOGLE_VISION_API_KEY=...

# Resend
RESEND_API_KEY=...
EMAIL_FROM=onboarding@resend.dev  # Email de prueba de Resend

# App
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

## Supabase Local (Opcional)

Si quieres usar Supabase localmente:

```bash
# Instalar Supabase CLI
npm install -g supabase

# Iniciar Supabase local
supabase start

# Aplicar migraciones
supabase db reset
```

## Debugging

### Ver logs de API
Los logs aparecen en la consola donde ejecutaste `npm run dev`.

### Ver logs de Supabase
En Supabase Dashboard → Database → Logs

### Ver errores de frontend
Abrir DevTools del navegador → Console

### Testing de emails
Si usas Resend en modo desarrollo, los emails se envían a tu email de prueba.
Alternativamente, puedes usar [MailHog](https://github.com/mailhog/MailHog) para capturar emails localmente.

## Estructura de carpetas

```
pickup-manager/
├── src/
│   ├── app/                    # Next.js App Router
│   │   ├── admin/             # Área administrativa
│   │   │   ├── events/        # Detalle de eventos
│   │   │   ├── login/         # Login con Magic Link
│   │   │   ├── layout.tsx     # Layout protegido
│   │   │   └── page.tsx       # Dashboard principal
│   │   ├── api/               # API Routes
│   │   │   ├── admin/         # Endpoints admin
│   │   │   ├── auth/          # Autenticación
│   │   │   ├── cron/          # Cron jobs
│   │   │   └── register/      # Registro público
│   │   ├── t/[tenantSlug]/p/[eventId]/  # Páginas públicas
│   │   ├── globals.css        # Estilos globales
│   │   ├── layout.tsx         # Layout raíz
│   │   └── page.tsx           # Página de inicio
│   ├── components/            # Componentes React
│   │   ├── EventCalendar.tsx  # Calendario
│   │   ├── EventList.tsx      # Lista de eventos
│   │   └── RegistrationForm.tsx  # Formulario público
│   ├── lib/                   # Utilidades
│   │   ├── email.ts           # Envío de emails
│   │   ├── ocr.ts             # OCR y validación
│   │   ├── supabase-admin.ts  # Cliente admin
│   │   ├── supabase-client.ts # Cliente público
│   │   ├── turnstile.ts       # Captcha
│   │   └── types.ts           # Tipos TypeScript
│   └── middleware.ts          # Middleware de Next.js
├── supabase/
│   ├── schema.sql             # Schema de base de datos
│   └── seed.sql               # Datos de ejemplo
├── .env.local.example         # Ejemplo de variables
├── .eslintrc.json            # Config ESLint
├── .gitignore                # Git ignore
├── LICENSE                   # Licencia MIT
├── next.config.js            # Config Next.js
├── package.json              # Dependencias
├── postcss.config.js         # Config PostCSS
├── QUICKSTART.md             # Guía rápida
├── README.md                 # Documentación principal
├── tailwind.config.js        # Config Tailwind
├── tsconfig.json             # Config TypeScript
└── vercel.json               # Config Vercel + Cron
```

## Próximas mejoras sugeridas

- [ ] Agregar tests unitarios (Jest + React Testing Library)
- [ ] Agregar tests E2E (Playwright)
- [ ] Implementar webhooks para notificaciones en tiempo real
- [ ] Agregar dashboard de estadísticas
- [ ] Implementar sistema de recordatorios automáticos
- [ ] Agregar soporte para múltiples idiomas
- [ ] Implementar sistema de waitlist cuando se llena el evento
- [ ] Agregar integración con WhatsApp para notificaciones
- [ ] Implementar sistema de ratings/feedback post-evento
- [ ] Agregar exportación de datos a CSV/Excel
