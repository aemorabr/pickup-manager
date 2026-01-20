# Primera Configuración - Checklist

## ✅ Antes de empezar

- [ ] Node.js 18+ instalado
- [ ] Cuenta de GitHub (para deployment)
- [ ] Tarjeta de crédito (solo para Google Cloud, no se cobra en tier gratuito)

## 📋 Checklist de Setup

### 1. Supabase (10 min)

- [ ] Crear cuenta en [supabase.com](https://supabase.com)
- [ ] Crear nuevo proyecto
  - Nombre: `pickup-manager`
  - Región: `South America (São Paulo)` (más cercana a Costa Rica)
  - Password: guardar en lugar seguro
- [ ] Esperar a que el proyecto esté listo (~2 min)
- [ ] Ir a SQL Editor
- [ ] Crear nueva query
- [ ] Copiar y pegar contenido de `supabase/schema.sql`
- [ ] Ejecutar (Run)
- [ ] Verificar que no hay errores
- [ ] Crear nueva query
- [ ] Copiar y pegar contenido de `supabase/seed.sql`
- [ ] Ejecutar (Run)
- [ ] Ir a Storage
- [ ] Create bucket
  - Name: `receipts`
  - Public: NO (dejar privado)
- [ ] Ir a Authentication > Providers
- [ ] Email provider: Enable
- [ ] Confirm email: Disable
- [ ] Ir a Settings > API
- [ ] Copiar:
  - Project URL
  - anon public key
  - service_role key (¡mantener secreto!)

### 2. Cloudflare Turnstile (3 min)

- [ ] Crear cuenta en [Cloudflare](https://dash.cloudflare.com)
- [ ] Ir a Turnstile
- [ ] Add Site
  - Site name: `pickup-manager`
  - Domain: `localhost` (para desarrollo)
  - Widget Mode: Managed
- [ ] Create
- [ ] Copiar:
  - Site Key
  - Secret Key

### 3. Google Cloud Vision (5 min)

- [ ] Ir a [Google Cloud Console](https://console.cloud.google.com)
- [ ] Crear nuevo proyecto
  - Nombre: `pickup-manager`
- [ ] Seleccionar el proyecto
- [ ] Ir a APIs & Services > Library
- [ ] Buscar "Cloud Vision API"
- [ ] Enable
- [ ] Ir a APIs & Services > Credentials
- [ ] Create Credentials > API Key
- [ ] Copiar API Key
- [ ] (Opcional) Restrict Key:
  - API restrictions: Cloud Vision API
  - Application restrictions: None (o tu dominio)

### 4. Resend (2 min)

- [ ] Crear cuenta en [resend.com](https://resend.com)
- [ ] Verificar email
- [ ] Ir a API Keys
- [ ] Create API Key
  - Name: `pickup-manager`
- [ ] Copiar API Key
- [ ] (Opcional) Agregar dominio:
  - Ir a Domains
  - Add Domain
  - Seguir instrucciones DNS
  - Usar `noreply@tudominio.com` como EMAIL_FROM

### 5. Configurar Proyecto Local (5 min)

- [ ] Clonar repositorio
```bash
git clone <tu-repo>
cd pickup-manager
```

- [ ] Instalar dependencias
```bash
npm install
```

- [ ] Copiar variables de entorno
```bash
cp .env.local.example .env.local
```

- [ ] Editar `.env.local` con tus keys:
```env
NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJxxx...
SUPABASE_SERVICE_ROLE_KEY=eyJxxx...

NEXT_PUBLIC_TURNSTILE_SITE_KEY=0x4xxx...
TURNSTILE_SECRET_KEY=0x4xxx...

GOOGLE_VISION_API_KEY=AIzxxx...

RESEND_API_KEY=re_xxx...
EMAIL_FROM=noreply@resend.dev

NEXT_PUBLIC_APP_URL=http://localhost:3000
```

- [ ] Ejecutar en desarrollo
```bash
npm run dev
```

- [ ] Abrir http://localhost:3000
- [ ] Verificar que carga sin errores

### 6. Crear Primer Admin (3 min)

- [ ] Ir a http://localhost:3000/admin/login
- [ ] Ingresar tu email
- [ ] Revisar tu email
- [ ] Click en Magic Link
- [ ] Deberías ver error "No tienes acceso a ningún equipo"
- [ ] Ir a Supabase Dashboard > Authentication > Users
- [ ] Copiar tu User ID (uuid)
- [ ] Ir a SQL Editor
- [ ] Ejecutar:
```sql
INSERT INTO tenant_members (tenant_id, user_id, role)
SELECT id, 'TU_USER_ID_AQUI', 'owner'
FROM tenants WHERE slug = 'volcanes';
```
- [ ] Recargar http://localhost:3000/admin
- [ ] Deberías ver el dashboard de "Volcanes"

### 7. Probar Flujo Completo (10 min)

- [ ] En admin, ver el evento de ejemplo
- [ ] Copiar el Event ID de la URL o tabla
- [ ] Abrir en nueva pestaña: http://localhost:3000/t/volcanes/p/{EVENT_ID}
- [ ] Llenar formulario de inscripción
  - Nombre: Tu nombre
  - Email: Otro email (no el de admin)
  - Teléfono: 88888888
  - Método: Efectivo
- [ ] Completar captcha
- [ ] Enviar
- [ ] Verificar mensaje "Inscripción exitosa"
- [ ] Volver al admin
- [ ] Click en "Ver inscripciones"
- [ ] Deberías ver tu inscripción
- [ ] Click en "Aprobar"
- [ ] Verificar que el estado cambió a "approved"

### 8. Probar OCR (Opcional, 5 min)

- [ ] Crear una imagen de prueba con texto:
  - "SINPE Móvil"
  - "₡3000"
  - "Referencia: ABC123456"
  - "25/12/2024 14:30"
- [ ] Hacer otra inscripción con método SINPE
- [ ] Subir la imagen
- [ ] Enviar
- [ ] En admin, ver la inscripción
- [ ] Click en "Detalles"
- [ ] Verificar que se muestra:
  - La imagen
  - El texto OCR extraído
  - Monto detectado: ₡3000
  - Referencia: ABC123456
  - Score de validación

### 9. Deploy a Vercel (10 min)

- [ ] Crear cuenta en [vercel.com](https://vercel.com)
- [ ] Conectar con GitHub
- [ ] Import Git Repository
- [ ] Seleccionar tu repositorio
- [ ] Configure Project:
  - Framework Preset: Next.js
  - Root Directory: ./
- [ ] Environment Variables:
  - Agregar todas las variables de `.env.local`
  - Cambiar `NEXT_PUBLIC_APP_URL` a tu dominio de Vercel
- [ ] Deploy
- [ ] Esperar a que termine (~2 min)
- [ ] Abrir la URL de producción
- [ ] Verificar que funciona

### 10. Configurar Turnstile para Producción

- [ ] Ir a Cloudflare Turnstile
- [ ] Editar tu site
- [ ] Agregar tu dominio de Vercel a Domains
- [ ] Save

### 11. Configurar Supabase Auth para Producción

- [ ] Ir a Supabase Dashboard > Authentication > URL Configuration
- [ ] Site URL: `https://tu-dominio.vercel.app`
- [ ] Redirect URLs: Agregar `https://tu-dominio.vercel.app/admin`
- [ ] Save

### 12. Probar en Producción

- [ ] Ir a tu URL de Vercel
- [ ] Probar login en `/admin/login`
- [ ] Probar inscripción pública
- [ ] Verificar que todo funciona

## 🎉 ¡Listo!

Tu sistema está funcionando en producción. Ahora puedes:

1. **Personalizar tu tenant:**
```sql
UPDATE tenants 
SET name = 'Tu Equipo', 
    sinpe_number = 'tu-numero',
    default_price_crc = tu-precio
WHERE slug = 'volcanes';
```

2. **Crear eventos reales:**
```sql
INSERT INTO events (tenant_id, title, starts_at, price_crc, min_quorum, capacity, status)
SELECT 
  id,
  'Pickup Semanal - Martes',
  '2024-12-31 20:00:00-06'::timestamptz,  -- Ajustar fecha
  3000,
  14,
  20,
  'scheduled'
FROM tenants WHERE slug = 'volcanes';
```

3. **Compartir URL pública:**
```
https://tu-dominio.vercel.app/t/volcanes/p/{event-id}
```

4. **Agregar más admins:**
```sql
-- Primero que se registren con Magic Link
-- Luego ejecutar:
INSERT INTO tenant_members (tenant_id, user_id, role)
SELECT id, 'user-id-del-nuevo-admin', 'admin'
FROM tenants WHERE slug = 'volcanes';
```

## 🆘 Problemas Comunes

### "No autorizado" en admin
- Verificar que ejecutaste el INSERT en tenant_members
- Verificar que el user_id es correcto
- Cerrar sesión y volver a hacer login

### Captcha no funciona
- Verificar que las keys de Turnstile son correctas
- Verificar que el dominio está configurado en Cloudflare
- En desarrollo, usar las test keys

### OCR no extrae datos
- Verificar que la API Key de Google Vision es correcta
- Verificar que la API está habilitada
- La imagen debe tener texto claro y legible

### Emails no se envían
- Verificar API Key de Resend
- En plan gratuito, solo puedes enviar a emails verificados
- Verificar que EMAIL_FROM es válido

### Cron no ejecuta
- El cron solo funciona en producción (Vercel)
- Para testing local, llamar manualmente el endpoint
- Verificar que el evento está a 2 horas de iniciar

## 📚 Siguiente Lectura

- [README.md](README.md) - Documentación completa
- [API.md](API.md) - Referencia de API
- [SQL_QUERIES.md](SQL_QUERIES.md) - Queries útiles
- [DEVELOPMENT.md](DEVELOPMENT.md) - Guía de desarrollo

## 💡 Tips

1. **Backup regular:** Exporta tus datos periódicamente
2. **Monitoreo:** Revisa los logs de Vercel y Supabase
3. **Seguridad:** Nunca compartas tu service_role key
4. **Testing:** Prueba el flujo completo antes de cada evento
5. **Comunicación:** Comparte la URL pública con anticipación

---

**¿Necesitas ayuda?** Revisa la documentación o abre un issue en GitHub.
