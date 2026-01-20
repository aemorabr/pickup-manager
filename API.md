# API Reference

## Endpoints Públicos

### POST /api/register

Registrar un usuario en un evento.

**Request:**
```http
POST /api/register
Content-Type: multipart/form-data

eventId: uuid
fullName: string
email: string
phone: string
paymentMethod: "sinpe" | "efectivo"
turnstileToken: string
receipt: File (opcional, requerido si paymentMethod = "sinpe")
```

**Response Success (200):**
```json
{
  "success": true,
  "message": "Inscripción exitosa",
  "registration": {
    "id": "uuid",
    "event_id": "uuid",
    "full_name": "Juan Pérez",
    "email": "juan@example.com",
    "phone": "88888888",
    "payment_method": "sinpe",
    "status": "pending",
    "receipt_path": "event-id/timestamp-filename.jpg",
    "ocr_text": "...",
    "ocr_amount": 3000,
    "ocr_reference": "ABC123",
    "validation_score": 0.85,
    "validation_flags": [],
    "created_at": "2024-01-01T12:00:00Z"
  }
}
```

**Response Error (400):**
```json
{
  "error": "Ya estás inscrito en este evento"
}
```

**Response Error (429):**
```json
{
  "error": "Demasiadas solicitudes. Intenta de nuevo en un minuto."
}
```

## Endpoints Admin (requieren autenticación)

### PATCH /api/admin/registrations/:id

Actualizar estado de una inscripción.

**Headers:**
```
Cookie: sb-access-token=...
```

**Request:**
```json
{
  "status": "approved" | "rejected" | "pending" | "canceled",
  "admin_notes": "string (opcional)"
}
```

**Response Success (200):**
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "status": "approved",
    "reviewed_by": "admin-user-id",
    "reviewed_at": "2024-01-01T12:00:00Z",
    "admin_notes": "Comprobante verificado"
  }
}
```

### GET /api/admin/receipt/:path

Obtener URL firmada de un comprobante.

**Headers:**
```
Cookie: sb-access-token=...
```

**Response Success (200):**
```json
{
  "url": "https://supabase-storage-url/signed-url"
}
```

## Endpoints Cron

### GET /api/cron/check-quorum

Verificar quórum de eventos próximos (2 horas antes).

**Headers (opcional):**
```
Authorization: Bearer CRON_SECRET
```

**Response Success (200):**
```json
{
  "success": true,
  "checked": 2,
  "results": [
    {
      "eventId": "uuid",
      "title": "Pickup Semanal",
      "currentCount": 16,
      "minQuorum": 14,
      "status": "confirmed"
    },
    {
      "eventId": "uuid",
      "title": "Pickup Extraordinario",
      "currentCount": 10,
      "minQuorum": 14,
      "status": "not_confirmed"
    }
  ]
}
```

## Ejemplos de uso

### Registro con JavaScript

```javascript
const formData = new FormData()
formData.append('eventId', 'event-uuid')
formData.append('fullName', 'Juan Pérez')
formData.append('email', 'juan@example.com')
formData.append('phone', '88888888')
formData.append('paymentMethod', 'sinpe')
formData.append('turnstileToken', 'turnstile-token')
formData.append('receipt', fileInput.files[0])

const response = await fetch('/api/register', {
  method: 'POST',
  body: formData
})

const data = await response.json()
console.log(data)
```

### Aprobar inscripción con JavaScript

```javascript
const response = await fetch('/api/admin/registrations/registration-uuid', {
  method: 'PATCH',
  headers: {
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    status: 'approved',
    admin_notes: 'Comprobante verificado manualmente'
  })
})

const data = await response.json()
console.log(data)
```

### Obtener comprobante con JavaScript

```javascript
const response = await fetch('/api/admin/receipt/event-id/timestamp-filename.jpg')
const data = await response.json()

// Mostrar imagen
const img = document.createElement('img')
img.src = data.url
document.body.appendChild(img)
```

### Trigger cron manualmente con curl

```bash
curl http://localhost:3000/api/cron/check-quorum
```

## Rate Limiting

El endpoint `/api/register` tiene rate limiting de **5 solicitudes por minuto por IP**.

## Validación de OCR

Cuando se sube un comprobante SINPE, el sistema:

1. Sube la imagen a Supabase Storage
2. Ejecuta OCR con Google Vision API
3. Extrae:
   - Monto (busca patrones como "₡3000", "3000 colones")
   - Referencia (busca códigos alfanuméricos)
   - Fecha/hora (busca patrones de fecha)
4. Valida:
   - Monto coincide con precio del evento
   - Fecha/hora dentro de ventana válida (12h antes a 1h después del evento)
5. Genera:
   - `validation_score`: 0-1 (confianza)
   - `validation_flags`: array de alertas

### Flags de validación

- `amount_not_found`: No se pudo extraer el monto
- `amount_mismatch`: El monto no coincide con el precio del evento
- `timestamp_not_found`: No se pudo extraer la fecha/hora
- `timestamp_out_of_range`: La fecha/hora está fuera de la ventana válida

## Autenticación

El sistema usa **Supabase Auth** con **Magic Link**.

### Flujo de login:

1. Usuario ingresa email en `/admin/login`
2. Sistema envía Magic Link por email
3. Usuario hace click en el link
4. Supabase valida y crea sesión
5. Redirect a `/admin`

### Verificar sesión:

```javascript
import { supabase } from '@/lib/supabase-client'

const { data: { session } } = await supabase.auth.getSession()
if (session) {
  console.log('Usuario autenticado:', session.user)
}
```

## Webhooks (futuro)

Actualmente no implementado, pero se puede agregar:

- Webhook al aprobar/rechazar inscripción
- Webhook al confirmar/cancelar evento
- Webhook al alcanzar quórum

## Errores comunes

### 401 Unauthorized
- No hay sesión activa
- Token expirado
- Usuario no tiene permisos

### 400 Bad Request
- Faltan campos requeridos
- Formato de datos inválido
- Validación fallida

### 404 Not Found
- Evento no existe
- Inscripción no existe
- Recurso no encontrado

### 429 Too Many Requests
- Rate limit excedido
- Esperar 1 minuto

### 500 Internal Server Error
- Error en el servidor
- Revisar logs
