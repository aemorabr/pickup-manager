'use client'

import type { Event } from '@/lib/types'

interface EventListProps {
  events: Event[]
  tenantSlug: string
}

export default function EventList({ events, tenantSlug }: EventListProps) {
  return (
    <div className="bg-white rounded-lg shadow overflow-hidden">
      <table className="min-w-full divide-y divide-gray-200">
        <thead className="bg-gray-50">
          <tr>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Título</th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Fecha</th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Precio</th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Estado</th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Acciones</th>
          </tr>
        </thead>
        <tbody className="bg-white divide-y divide-gray-200">
          {events.map((event) => (
            <tr key={event.id}>
              <td className="px-6 py-4 whitespace-nowrap">{event.title}</td>
              <td className="px-6 py-4 whitespace-nowrap">
                {new Date(event.starts_at).toLocaleString('es-CR', {
                  timeZone: 'America/Costa_Rica',
                  dateStyle: 'short',
                  timeStyle: 'short',
                })}
              </td>
              <td className="px-6 py-4 whitespace-nowrap">₡{event.price_crc.toLocaleString()}</td>
              <td className="px-6 py-4 whitespace-nowrap">
                <span className={`px-2 py-1 text-xs rounded-full ${
                  event.status === 'confirmed' ? 'bg-green-100 text-green-800' :
                  event.status === 'not_confirmed' ? 'bg-red-100 text-red-800' :
                  event.status === 'canceled' ? 'bg-gray-100 text-gray-800' :
                  'bg-blue-100 text-blue-800'
                }`}>
                  {event.status === 'confirmed' ? 'Confirmado' :
                   event.status === 'not_confirmed' ? 'No confirmado' :
                   event.status === 'canceled' ? 'Cancelado' :
                   'Programado'}
                </span>
              </td>
              <td className="px-6 py-4 whitespace-nowrap">
                <a
                  href={`/admin/events/${event.id}`}
                  className="text-blue-600 hover:text-blue-800"
                >
                  Ver inscripciones
                </a>
                <span className="mx-2 text-gray-300">|</span>
                <a
                  href={`/t/${tenantSlug}/p/${event.id}`}
                  target="_blank"
                  className="text-blue-600 hover:text-blue-800"
                >
                  Link público
                </a>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
