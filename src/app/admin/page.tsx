'use client'

import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase-client'
import EventCalendar from '@/components/EventCalendar'
import EventList from '@/components/EventList'
import type { Event, Tenant } from '@/lib/types'

export default function AdminPage() {
  const [view, setView] = useState<'calendar' | 'list'>('calendar')
  const [events, setEvents] = useState<Event[]>([])
  const [tenant, setTenant] = useState<Tenant | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      const { data: memberData } = await supabase
        .from('tenant_members')
        .select('tenant_id, tenants(*)')
        .eq('user_id', user.id)
        .single()

      if (memberData) {
        setTenant(memberData.tenants as any)

        const { data: eventsData } = await supabase
          .from('events')
          .select('*')
          .eq('tenant_id', memberData.tenant_id)
          .order('starts_at', { ascending: true })

        setEvents(eventsData || [])
      }
    } catch (error) {
      console.error('Error loading data:', error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return <div className="text-center py-12">Cargando...</div>
  }

  if (!tenant) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-600 mb-4">No tienes acceso a ningún equipo</p>
        <p className="text-sm text-gray-500">Contacta al administrador para obtener acceso</p>
      </div>
    )
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold">{tenant.name}</h2>
        <div className="flex gap-2">
          <button
            onClick={() => setView('calendar')}
            className={`px-4 py-2 rounded-lg ${view === 'calendar' ? 'bg-blue-600 text-white' : 'bg-gray-200'}`}
          >
            Calendario
          </button>
          <button
            onClick={() => setView('list')}
            className={`px-4 py-2 rounded-lg ${view === 'list' ? 'bg-blue-600 text-white' : 'bg-gray-200'}`}
          >
            Lista
          </button>
        </div>
      </div>

      {view === 'calendar' ? (
        <EventCalendar events={events} />
      ) : (
        <EventList events={events} tenantSlug={tenant.slug} />
      )}
    </div>
  )
}
