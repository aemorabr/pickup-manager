import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase-admin'
import { sendQuorumNotification } from '@/lib/email'

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    }

    const now = new Date()
    const twoHoursLater = new Date(now.getTime() + 2 * 60 * 60 * 1000)
    const twoHoursFifteenLater = new Date(now.getTime() + 2.25 * 60 * 60 * 1000)

    const { data: events, error: eventsError } = await supabaseAdmin
      .from('events')
      .select('*, tenant:tenants(*)')
      .gte('starts_at', twoHoursLater.toISOString())
      .lte('starts_at', twoHoursFifteenLater.toISOString())
      .eq('status', 'scheduled')

    if (eventsError || !events || events.length === 0) {
      return NextResponse.json({ message: 'No hay eventos para verificar' })
    }

    const results = []

    for (const event of events) {
      const { count } = await supabaseAdmin
        .from('registrations')
        .select('*', { count: 'exact', head: true })
        .eq('event_id', event.id)
        .neq('status', 'canceled')

      const currentCount = count || 0
      const isConfirmed = currentCount >= event.min_quorum
      const newStatus = isConfirmed ? 'confirmed' : 'not_confirmed'

      await supabaseAdmin
        .from('events')
        .update({ status: newStatus })
        .eq('id', event.id)

      const { data: members } = await supabaseAdmin
        .from('tenant_members')
        .select('user_id, users:auth.users(email)')
        .eq('tenant_id', event.tenant_id)

      const adminEmails = members
        ?.map((m: any) => m.users?.email)
        .filter(Boolean) || []

      if (adminEmails.length > 0) {
        try {
          await sendQuorumNotification(adminEmails, {
            eventTitle: event.title,
            startsAt: new Date(event.starts_at).toLocaleString('es-CR', {
              timeZone: 'America/Costa_Rica',
            }),
            currentCount,
            minQuorum: event.min_quorum,
            status: isConfirmed ? 'confirmed' : 'not_confirmed',
            missing: isConfirmed ? undefined : event.min_quorum - currentCount,
          })
        } catch (emailError) {
          console.error('Email error:', emailError)
        }
      }

      results.push({
        eventId: event.id,
        title: event.title,
        currentCount,
        minQuorum: event.min_quorum,
        status: newStatus,
      })
    }

    return NextResponse.json({
      success: true,
      checked: results.length,
      results,
    })
  } catch (error) {
    console.error('Cron error:', error)
    return NextResponse.json(
      { error: 'Error interno del servidor' },
      { status: 500 }
    )
  }
}
