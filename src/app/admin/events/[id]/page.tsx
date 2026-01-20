'use client'

import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase-client'
import type { Registration, Event } from '@/lib/types'

export default function EventDetailPage({ params }: { params: { id: string } }) {
  const [event, setEvent] = useState<Event | null>(null)
  const [registrations, setRegistrations] = useState<Registration[]>([])
  const [filter, setFilter] = useState<string>('all')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      const { data: eventData } = await supabase
        .from('events')
        .select('*')
        .eq('id', params.id)
        .single()

      setEvent(eventData)

      const { data: regsData } = await supabase
        .from('registrations')
        .select('*')
        .eq('event_id', params.id)
        .order('created_at', { ascending: false })

      setRegistrations(regsData || [])
    } catch (error) {
      console.error('Error loading data:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleUpdateStatus = async (regId: string, status: string) => {
    try {
      const response = await fetch(`/api/admin/registrations/${regId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      })

      if (response.ok) {
        loadData()
      }
    } catch (error) {
      console.error('Error updating status:', error)
    }
  }

  const handleAddNote = async (regId: string, note: string) => {
    try {
      const response = await fetch(`/api/admin/registrations/${regId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ admin_notes: note }),
      })

      if (response.ok) {
        loadData()
      }
    } catch (error) {
      console.error('Error adding note:', error)
    }
  }

  if (loading) {
    return <div className="text-center py-12">Cargando...</div>
  }

  if (!event) {
    return <div className="text-center py-12">Evento no encontrado</div>
  }

  const filteredRegs = filter === 'all' 
    ? registrations 
    : registrations.filter(r => r.status === filter || r.payment_method === filter)

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-bold mb-2">{event.title}</h2>
        <p className="text-gray-600">
          {new Date(event.starts_at).toLocaleString('es-CR', {
            timeZone: 'America/Costa_Rica',
            dateStyle: 'full',
            timeStyle: 'short',
          })}
        </p>
        <p className="text-gray-600">Total inscritos: {registrations.length}</p>
      </div>

      <div className="mb-4 flex gap-2">
        <button
          onClick={() => setFilter('all')}
          className={`px-4 py-2 rounded ${filter === 'all' ? 'bg-blue-600 text-white' : 'bg-gray-200'}`}
        >
          Todos
        </button>
        <button
          onClick={() => setFilter('pending')}
          className={`px-4 py-2 rounded ${filter === 'pending' ? 'bg-blue-600 text-white' : 'bg-gray-200'}`}
        >
          Pendientes
        </button>
        <button
          onClick={() => setFilter('approved')}
          className={`px-4 py-2 rounded ${filter === 'approved' ? 'bg-blue-600 text-white' : 'bg-gray-200'}`}
        >
          Aprobados
        </button>
        <button
          onClick={() => setFilter('sinpe')}
          className={`px-4 py-2 rounded ${filter === 'sinpe' ? 'bg-blue-600 text-white' : 'bg-gray-200'}`}
        >
          SINPE
        </button>
      </div>

      <div className="space-y-4">
        {filteredRegs.map((reg) => (
          <RegistrationCard
            key={reg.id}
            registration={reg}
            onUpdateStatus={handleUpdateStatus}
            onAddNote={handleAddNote}
          />
        ))}
      </div>
    </div>
  )
}

function RegistrationCard({
  registration,
  onUpdateStatus,
  onAddNote,
}: {
  registration: Registration
  onUpdateStatus: (id: string, status: string) => void
  onAddNote: (id: string, note: string) => void
}) {
  const [showDetails, setShowDetails] = useState(false)
  const [receiptUrl, setReceiptUrl] = useState<string | null>(null)
  const [note, setNote] = useState(registration.admin_notes || '')

  const loadReceipt = async () => {
    if (registration.receipt_path && !receiptUrl) {
      try {
        const response = await fetch(`/api/admin/receipt/${registration.receipt_path}`)
        const data = await response.json()
        setReceiptUrl(data.url)
      } catch (error) {
        console.error('Error loading receipt:', error)
      }
    }
  }

  useEffect(() => {
    if (showDetails && registration.receipt_path) {
      loadReceipt()
    }
  }, [showDetails])

  return (
    <div className="bg-white p-4 rounded-lg shadow">
      <div className="flex justify-between items-start">
        <div>
          <h3 className="font-semibold">{registration.full_name}</h3>
          <p className="text-sm text-gray-600">{registration.email}</p>
          <p className="text-sm text-gray-600">{registration.phone}</p>
          <p className="text-sm">
            <span className="font-medium">Pago:</span> {registration.payment_method.toUpperCase()}
          </p>
          <p className="text-sm">
            <span className="font-medium">Estado:</span>{' '}
            <span className={`px-2 py-1 rounded text-xs ${
              registration.status === 'approved' ? 'bg-green-100 text-green-800' :
              registration.status === 'rejected' ? 'bg-red-100 text-red-800' :
              'bg-yellow-100 text-yellow-800'
            }`}>
              {registration.status}
            </span>
          </p>
          {registration.payment_method === 'sinpe' && registration.validation_score !== null && (
            <p className="text-sm">
              <span className="font-medium">Score OCR:</span> {(registration.validation_score * 100).toFixed(0)}%
              {registration.validation_flags.length > 0 && (
                <span className="ml-2 text-red-600">
                  ⚠️ {registration.validation_flags.join(', ')}
                </span>
              )}
            </p>
          )}
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => onUpdateStatus(registration.id, 'approved')}
            className="px-3 py-1 bg-green-600 text-white rounded text-sm hover:bg-green-700"
          >
            Aprobar
          </button>
          <button
            onClick={() => onUpdateStatus(registration.id, 'rejected')}
            className="px-3 py-1 bg-red-600 text-white rounded text-sm hover:bg-red-700"
          >
            Rechazar
          </button>
          <button
            onClick={() => setShowDetails(!showDetails)}
            className="px-3 py-1 bg-blue-600 text-white rounded text-sm hover:bg-blue-700"
          >
            {showDetails ? 'Ocultar' : 'Detalles'}
          </button>
        </div>
      </div>

      {showDetails && (
        <div className="mt-4 pt-4 border-t">
          {registration.payment_method === 'sinpe' && (
            <div className="grid grid-cols-2 gap-4 mb-4">
              <div>
                <h4 className="font-semibold mb-2">Comprobante</h4>
                {receiptUrl ? (
                  <img src={receiptUrl} alt="Comprobante" className="max-w-full h-auto rounded" />
                ) : (
                  <p className="text-gray-500">Cargando...</p>
                )}
              </div>
              <div>
                <h4 className="font-semibold mb-2">Texto OCR</h4>
                <pre className="text-xs bg-gray-50 p-2 rounded overflow-auto max-h-64">
                  {registration.ocr_text || 'No disponible'}
                </pre>
                <div className="mt-2 space-y-1 text-sm">
                  <p><span className="font-medium">Monto detectado:</span> {registration.ocr_amount ? `₡${registration.ocr_amount}` : 'N/A'}</p>
                  <p><span className="font-medium">Referencia:</span> {registration.ocr_reference || 'N/A'}</p>
                  <p><span className="font-medium">Fecha/hora:</span> {registration.ocr_timestamp ? new Date(registration.ocr_timestamp).toLocaleString('es-CR') : 'N/A'}</p>
                </div>
              </div>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium mb-1">Notas del admin</label>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full px-3 py-2 border rounded"
              rows={3}
            />
            <button
              onClick={() => onAddNote(registration.id, note)}
              className="mt-2 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
            >
              Guardar nota
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
