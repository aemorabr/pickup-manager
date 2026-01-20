'use client'

import { Calendar, dateFnsLocalizer } from 'react-big-calendar'
import { format, parse, startOfWeek, getDay } from 'date-fns'
import { es } from 'date-fns/locale'
import type { Event } from '@/lib/types'

const locales = {
  es: es,
}

const localizer = dateFnsLocalizer({
  format,
  parse,
  startOfWeek,
  getDay,
  locales,
})

interface EventCalendarProps {
  events: Event[]
}

export default function EventCalendar({ events }: EventCalendarProps) {
  const calendarEvents = events.map(event => ({
    id: event.id,
    title: event.title,
    start: new Date(event.starts_at),
    end: new Date(new Date(event.starts_at).getTime() + 2 * 60 * 60 * 1000),
    resource: event,
  }))

  return (
    <div className="bg-white p-4 rounded-lg shadow" style={{ height: 600 }}>
      <Calendar
        localizer={localizer}
        events={calendarEvents}
        startAccessor="start"
        endAccessor="end"
        culture="es"
        onSelectEvent={(event) => {
          window.location.href = `/admin/events/${event.id}`
        }}
      />
    </div>
  )
}