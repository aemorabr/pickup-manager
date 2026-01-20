import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase-admin'
import { verifyTurnstile } from '@/lib/turnstile'
import { performOCR, validateOCR } from '@/lib/ocr'

const rateLimitMap = new Map<string, { count: number; resetAt: number }>()

function checkRateLimit(ip: string): boolean {
  const now = Date.now()
  const limit = rateLimitMap.get(ip)
  
  if (!limit || now > limit.resetAt) {
    rateLimitMap.set(ip, { count: 1, resetAt: now + 60000 })
    return true
  }
  
  if (limit.count >= 5) {
    return false
  }
  
  limit.count++
  return true
}

export async function POST(request: NextRequest) {
  try {
    const ip = request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown'
    
    if (!checkRateLimit(ip)) {
      return NextResponse.json(
        { error: 'Demasiadas solicitudes. Intenta de nuevo en un minuto.' },
        { status: 429 }
      )
    }

    const formData = await request.formData()
    
    const eventId = formData.get('eventId') as string
    const fullName = formData.get('fullName') as string
    const email = formData.get('email') as string
    const phone = formData.get('phone') as string
    const paymentMethod = formData.get('paymentMethod') as string
    const turnstileToken = formData.get('turnstileToken') as string
    const receipt = formData.get('receipt') as File | null

    if (!eventId || !fullName || !email || !phone || !paymentMethod || !turnstileToken) {
      return NextResponse.json(
        { error: 'Faltan campos requeridos' },
        { status: 400 }
      )
    }

    const isTurnstileValid = await verifyTurnstile(turnstileToken)
    if (!isTurnstileValid) {
      return NextResponse.json(
        { error: 'Verificación de captcha fallida' },
        { status: 400 }
      )
    }

    const { data: event, error: eventError } = await supabaseAdmin
      .from('events')
      .select('*, tenant:tenants(*)')
      .eq('id', eventId)
      .single()

    if (eventError || !event) {
      return NextResponse.json(
        { error: 'Evento no encontrado' },
        { status: 404 }
      )
    }

    const { data: existing } = await supabaseAdmin
      .from('registrations')
      .select('id')
      .eq('event_id', eventId)
      .eq('email', email)
      .single()

    if (existing) {
      return NextResponse.json(
        { error: 'Ya estás inscrito en este evento' },
        { status: 400 }
      )
    }

    if (event.capacity) {
      const { count } = await supabaseAdmin
        .from('registrations')
        .select('*', { count: 'exact', head: true })
        .eq('event_id', eventId)
        .neq('status', 'canceled')

      if (count && count >= event.capacity) {
        return NextResponse.json(
          { error: 'El evento está lleno' },
          { status: 400 }
        )
      }
    }

    let receiptPath: string | null = null
    let ocrText: string | null = null
    let ocrAmount: number | null = null
    let ocrReference: string | null = null
    let ocrTimestamp: string | null = null
    let validationScore: number | null = null
    let validationFlags: string[] = []

    if (paymentMethod === 'sinpe' && receipt) {
      const fileName = `${eventId}/${Date.now()}-${receipt.name}`
      const buffer = Buffer.from(await receipt.arrayBuffer())

      const { error: uploadError } = await supabaseAdmin.storage
        .from('receipts')
        .upload(fileName, buffer, {
          contentType: receipt.type,
        })

      if (uploadError) {
        return NextResponse.json(
          { error: 'Error al subir el comprobante' },
          { status: 500 }
        )
      }

      receiptPath = fileName

      try {
        const ocrResult = await performOCR(buffer)
        ocrText = ocrResult.text
        ocrAmount = ocrResult.amount
        ocrReference = ocrResult.reference
        ocrTimestamp = ocrResult.timestamp?.toISOString() || null

        const validation = validateOCR(
          ocrResult.amount,
          ocrResult.timestamp,
          event.price_crc,
          new Date(event.starts_at)
        )
        validationScore = validation.score
        validationFlags = validation.flags
      } catch (ocrError) {
        console.error('OCR error:', ocrError)
      }
    }

    const { data: registration, error: insertError } = await supabaseAdmin
      .from('registrations')
      .insert({
        event_id: eventId,
        full_name: fullName,
        email,
        phone,
        payment_method: paymentMethod,
        receipt_path: receiptPath,
        ocr_text: ocrText,
        ocr_amount: ocrAmount,
        ocr_reference: ocrReference,
        ocr_timestamp: ocrTimestamp,
        validation_score: validationScore,
        validation_flags: validationFlags,
      })
      .select()
      .single()

    if (insertError) {
      return NextResponse.json(
        { error: 'Error al crear la inscripción' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      message: 'Inscripción exitosa',
      registration,
    })
  } catch (error) {
    console.error('Registration error:', error)
    return NextResponse.json(
      { error: 'Error interno del servidor' },
      { status: 500 }
    )
  }
}
