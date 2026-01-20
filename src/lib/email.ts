import { Resend } from 'resend'

const resend = new Resend(process.env.RESEND_API_KEY!)

interface QuorumEmailData {
  eventTitle: string
  startsAt: string
  currentCount: number
  minQuorum: number
  status: 'confirmed' | 'not_confirmed'
  missing?: number
}

export async function sendQuorumNotification(
  to: string[],
  data: QuorumEmailData
): Promise<void> {
  const subject = data.status === 'confirmed' 
    ? `✅ Pickup confirmado: ${data.eventTitle}`
    : `❌ Pickup no confirmado: ${data.eventTitle}`

  const html = `
    <h2>${data.status === 'confirmed' ? 'Pickup Confirmado' : 'Pickup No Confirmado'}</h2>
    <p><strong>Evento:</strong> ${data.eventTitle}</p>
    <p><strong>Fecha y hora:</strong> ${data.startsAt}</p>
    <p><strong>Inscritos actuales:</strong> ${data.currentCount}</p>
    <p><strong>Quórum mínimo:</strong> ${data.minQuorum}</p>
    ${data.missing ? `<p><strong>Faltan:</strong> ${data.missing} personas</p>` : ''}
    <p>${data.status === 'confirmed' 
      ? 'El evento ha alcanzado el quórum mínimo y está confirmado.' 
      : 'El evento no ha alcanzado el quórum mínimo y no está confirmado.'
    }</p>
  `

  await resend.emails.send({
    from: process.env.EMAIL_FROM!,
    to,
    subject,
    html,
  })
}
