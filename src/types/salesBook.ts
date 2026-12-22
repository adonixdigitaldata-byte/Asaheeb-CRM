export type SalesBookTab = 'projects' | 'messages' | 'faqs' | 'procedures' | 'calculators'

export const MESSAGE_CATEGORIES = [
  'First Contact',
  'Follow-Up',
  'Brochure & Details',
  'Site Visit / Consultation',
  'Price & Payment',
  'Post-Meeting',
] as const

export const FAQ_CATEGORIES = [
  'Company & Process',
  'WAFI & Off-Plan',
  'Foreign Ownership & PR',
  'Taxes, Fees & Legal',
  'Mortgage & Financing',
  'Payment & Pricing',
  'Sales Objections',
  'Handover & Post-Purchase',
  'Project-Specific',
] as const

export const PROCEDURE_CATEGORIES = [
  'Lead Handling',
  'Site Visits & Consultations',
  'WAFI & Off-Plan Buying',
  'Ready Property & Efragh',
  'Foreign Ownership & PR',
  'Mortgage Handover',
  'Investor & Resale',
  'Closing & Commissions',
  'Post-Sale & Handover',
] as const

export interface ProjectObjection {
  objection: string
  rebuttal: string
}

export interface SalesBookProjectNote {
  project_id: string
  payment_summary?: string | null
  selling_points: string[]
  objections: ProjectObjection[]
  internal_notes?: string | null
  updated_by?: string | null
  updated_by_name?: string | null
  updated_at: string
}

export interface SalesBookMessage {
  id: string
  project_id?: string | null
  category: string
  title: string
  body_en: string
  body_ar?: string | null
  sort_order: number
  is_active: boolean
  created_by?: string | null
  updated_by?: string | null
  updated_by_name?: string | null
  created_at: string
  updated_at: string
}

export interface SalesBookFaq {
  id: string
  project_id?: string | null
  category: string
  question_en: string
  question_ar?: string | null
  answer_en: string
  answer_ar?: string | null
  tags: string[]
  sort_order: number
  is_active: boolean
  created_by?: string | null
  updated_by?: string | null
  updated_by_name?: string | null
  created_at: string
  updated_at: string
}

export interface SalesBookProcedureStep {
  id: string
  procedure_id: string
  step_number: number
  title: string
  details: string
  tip?: string | null
  crm_link?: string | null
  created_at: string
  updated_at: string
}

export interface SalesBookProcedure {
  id: string
  category: string
  title: string
  description?: string | null
  sort_order: number
  is_active: boolean
  created_by?: string | null
  updated_by?: string | null
  updated_by_name?: string | null
  created_at: string
  updated_at: string
  steps: SalesBookProcedureStep[]
}

export type SalesBookTargetType = 'message' | 'faq' | 'procedure' | 'project_note'

export interface SalesBookFlag {
  id: string
  target_type: SalesBookTargetType
  target_id: string
  target_title?: string | null
  note: string
  status: 'open' | 'resolved'
  created_by?: string | null
  created_by_name?: string | null
  resolved_by?: string | null
  resolved_at?: string | null
  created_at: string
}

export interface SalesBookPin {
  id: string
  user_id: string
  target_type: 'message' | 'faq' | 'procedure'
  target_id: string
  created_at: string
}
