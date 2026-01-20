'use client'

import { useState, useEffect, useRef } from 'react'

interface RegistrationFormProps {
  eventId: string
  eventTitle: string
  priceCrc: number
  sinpeNumber: string | null
}

declare global {
  interface Window {
    turnstile: any
  }
}

export default function RegistrationForm({
  eventId,
  eventTitle,
  priceCrc,
  sinpeNumber,
}: RegistrationFormProps) {
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phone: '',
    paymentMethod: 'efectivo' as 'sinpe' | 'efectivo',
  })
  const [receipt, setReceipt] = useState<File | null>(null)
  const [turnstileToken, setTurnstileToken] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const turnstileRef = useRef<HTMLDivElement>(null)
  const widgetId = useRef<string | null>(null)

  useEffect(() => {
    const loadTurnstile = () => {
      if (window.turnstile && turnstileRef.current && !widgetId.current) {
        widgetId.current = window.turnstile.render(turnstileRef.current, {
          sitekey: process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY,
          callback: (token: string) => {
            setTurnstileToken(token)
          },
        })
      }
    }

    if (window.turnstile) {
      loadTurnstile()
    } else {
      const interval = setInterval(() => {
        if (window.turnstile) {
          loadTurnstile()
          clearInterval(interval)
        }
      }, 100)

      return () => clearInterval(interval)
    }
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!turnstileToken) {
      setMessage({ type: 'error', text: 'Por favor completa la verificación' })
      return
    }

    setLoading(true)
    setMessage(null)

    try {
      const formDataToSend = new FormData()
      formDataToSend.append('eventId', eventId)
      formDataToSend.append('fullName', formData.fullName)
      formDataToSend.append('email', formData.email)
      formDataToSend.append('phone', formData.phone)
      formDataToSend.append('paymentMethod', formData.paymentMethod)
      formDataToSend.append('turnstileToken', turnstileToken)

      if (receipt) {
        formDataToSend.append('receipt', receipt)
      }

      const response = await fetch('/api/register', {
        method: 'POST',
        body: formDataToSend,
      })

      const data = await response.json()

      if (response.ok) {
        setMessage({ type: 'success', text: 'Inscripción exitosa' })
        setFormData({
          fullName: '',
          email: '',
          phone: '',
          paymentMethod: 'efectivo',
        })
        setReceipt(null)
        if (window.turnstile && widgetId.current) {
          window.turnstile.reset(widgetId.current)
        }
      } else {
        setMessage({ type: 'error', text: data.error || 'Error al inscribirse' })
        if (window.turnstile && widgetId.current) {
          window.turnstile.reset(widgetId.current)
        }
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Error al enviar el formulario' })
      if (window.turnstile && widgetId.current) {
        window.turnstile.reset(widgetId.current)
      }
    } finally {
      setLoading(false)
      setTurnstileToken('')
    }
  }

  return (
    <div className="max-w-2xl mx-auto p-6 bg-white rounded-lg shadow-lg">
      <h1 className="text-3xl font-bold mb-2">{eventTitle}</h1>
      <p className="text-gray-600 mb-6">Costo: ₡{priceCrc.toLocaleString()}</p>

      {sinpeNumber && (
        <div className="mb-6 p-4 bg-blue-50 rounded-lg">
          <p className="font-semibold">Número SINPE:</p>
          <p className="text-2xl font-mono">{sinpeNumber}</p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium mb-1">Nombre completo</label>
          <input
            type="text"
            required
            value={formData.fullName}
            onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
            className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Email</label>
          <input
            type="email"
            required
            value={formData.email}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Teléfono</label>
          <input
            type="tel"
            required
            value={formData.phone}
            onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
            className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Método de pago</label>
          <select
            value={formData.paymentMethod}
            onChange={(e) => setFormData({ ...formData, paymentMethod: e.target.value as 'sinpe' | 'efectivo' })}
            className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
          >
            <option value="efectivo">Efectivo</option>
            <option value="sinpe">SINPE</option>
          </select>
        </div>

        {formData.paymentMethod === 'sinpe' && (
          <div>
            <label className="block text-sm font-medium mb-1">Comprobante de pago</label>
            <input
              type="file"
              required
              accept="image/*"
              onChange={(e) => setReceipt(e.target.files?.[0] || null)}
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
            />
          </div>
        )}

        <div ref={turnstileRef}></div>

        <button
          type="submit"
          disabled={loading || !turnstileToken}
          className="w-full bg-blue-600 text-white py-3 rounded-lg font-semibold hover:bg-blue-700 disabled:bg-gray-400"
        >
          {loading ? 'Enviando...' : 'Inscribirse'}
        </button>

        {message && (
          <div className={`p-4 rounded-lg ${message.type === 'success' ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'}`}>
            {message.text}
          </div>
        )}
      </form>
    </div>
  )
}