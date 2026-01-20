export type UserRole = 'owner' | 'admin' | 'manager'
export type EventStatus = 'scheduled' | 'confirmed' | 'not_confirmed' | 'canceled'
export type PaymentMethod = 'sinpe' | 'efectivo'
export type RegistrationStatus = 'pending' | 'approved' | 'rejected' | 'canceled'

export interface Tenant {
  id: string
  slug: string
  name: string
  sinpe_number: string | null
  default_price_crc: number
  created_at: string
  updated_at: string
}

export interface TenantMember {
  id: string
  tenant_id: string
  user_id: string
  role: UserRole
  created_at: string
  updated_at: string
}

export interface Event {
  id: string
  tenant_id: string
  title: string
  starts_at: string
  price_crc: number
  min_quorum: number
  capacity: number | null
  status: EventStatus
  created_at: string
  updated_at: string
}

export interface Registration {
  id: string
  event_id: string
  full_name: string
  email: string
  phone: string
  payment_method: PaymentMethod
  status: RegistrationStatus
  receipt_path: string | null
  ocr_text: string | null
  ocr_amount: number | null
  ocr_reference: string | null
  ocr_timestamp: string | null
  validation_score: number | null
  validation_flags: string[]
  reviewed_by: string | null
  reviewed_at: string | null
  admin_notes: string | null
  created_at: string
  updated_at: string
}

export interface EventWithTenant extends Event {
  tenant: Tenant
}

export interface RegistrationWithEvent extends Registration {
  event: EventWithTenant
}
