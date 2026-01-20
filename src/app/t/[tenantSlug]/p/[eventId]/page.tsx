import { supabaseAdmin } from '@/lib/supabase-admin'
import RegistrationForm from '@/components/RegistrationForm'

export default async function EventPage({
  params,
}: {
  params: { tenantSlug: string; eventId: string }
}) {
  const { data: tenant } = await supabaseAdmin
    .from('tenants')
    .select('*')
    .eq('slug', params.tenantSlug)
    .single()

  if (!tenant) {
    return <div className="min-h-screen flex items-center justify-center">Equipo no encontrado</div>
  }

  const { data: event } = await supabaseAdmin
    .from('events')
    .select('*')
    .eq('id', params.eventId)
    .eq('tenant_id', tenant.id)
    .single()

  if (!event) {
    return <div className="min-h-screen flex items-center justify-center">Evento no encontrado</div>
  }

  const { count } = await supabaseAdmin
    .from('registrations')
    .select('*', { count: 'exact', head: true })
    .eq('event_id', event.id)
    .neq('status', 'canceled')

  const startsAt = new Date(event.starts_at).toLocaleString('es-CR', {
    timeZone: 'America/Costa_Rica',
    dateStyle: 'full',
    timeStyle: 'short',
  })

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4">
      <div className="max-w-2xl mx-auto mb-6 p-4 bg-white rounded-lg shadow">
        <h2 className="text-xl font-semibold mb-2">{tenant.name}</h2>
        <p className="text-gray-600">📅 {startsAt}</p>
        <p className="text-gray-600">👥 Inscritos: {count || 0} / {event.min_quorum} (mínimo)</p>
        {event.capacity && <p className="text-gray-600">🎯 Capacidad máxima: {event.capacity}</p>}
        <p className="text-gray-600">
          Estado: <span className={`font-semibold ${
            event.status === 'confirmed' ? 'text-green-600' :
            event.status === 'not_confirmed' ? 'text-red-600' :
            event.status === 'canceled' ? 'text-gray-600' :
            'text-blue-600'
          }`}>
            {event.status === 'confirmed' ? 'Confirmado' :
             event.status === 'not_confirmed' ? 'No confirmado' :
             event.status === 'canceled' ? 'Cancelado' :
             'Programado'}
          </span>
        </p>
      </div>

      <RegistrationForm
        eventId={event.id}
        eventTitle={event.title}
        priceCrc={event.price_crc}
        sinpeNumber={tenant.sinpe_number}
      />
    </div>
  )
}
