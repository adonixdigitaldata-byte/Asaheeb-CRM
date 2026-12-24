export type UserRole = 'ADMIN' | 'SALES_MANAGER' | 'AGENT' | 'CHANNEL_PARTNER' | 'EMPLOYEE'
export type WorkStatus = 'AVAILABLE' | 'BUSY' | 'ON_LEAVE'

export type LeadSource =
  | 'META_ADS'
  | 'TIKTOK'
  | 'SNAPCHAT'
  | 'WHATSAPP'
  | 'MANUAL'
  | 'XLSX_IMPORT'
  | 'WEBSITE_FORM'
  | 'PROPERTY_INQUIRY'
  | 'BROCHURE_DOWNLOAD'
  | 'EOI_FORM'
  | 'PROPERTY_AI_AGENT'
  | 'MORTGAGE_CALCULATOR'
  | 'mortgage_calculator_page'
  | 'REFERRAL'
  | 'SOCIAL_MEDIA'
  | 'OTHER'
  | 'AI_AGENT'

export interface Profile {
  id: string
  name: string
  email: string
  role: UserRole
  specialization?: string | null
  work_status?: WorkStatus
  phone?: string | null
  is_active: boolean
  avatar_url?: string | null
  total_leads_assigned: number
  open_leads_count: number
  last_seen_at: string
  created_at: string
  updated_at: string
  payroll_pin?: string | null
  expenses_pin?: string | null
  attendance_pin?: string | null
  commissions_pin?: string | null
  sales_admin_password?: string | null
  commission_threshold_sar?: number | null
  commission_rate_pct?: number | null
  iqama_no?: string | null
  iqama_expiry_date?: string | null
  can_view_sales_admin?: boolean
  can_manage_expenses?: boolean
  can_edit_sales_book?: boolean
  can_view_sales_tv?: boolean
  face_descriptor?: number[] | null
  face_enrolled_at?: string | null
  face_enrollment_snapshot_url?: string | null
}

export interface LeadStage {
  id: string
  key: string
  label: string
  sort_order: number
  color_hex: string
}

export const STAGE_ORDER_MAP: Record<string, number> = {
  new: 1,
  contacted: 2,
  no_reply: 3,
  followup: 4,
  qualified: 5,
  proposal: 6,
  meeting_scheduled: 7,
  meeting_done: 8,
  site_visit_scheduled: 9,
  negotiation: 10,
  token_paid: 11,
  won: 12,
  lost: 13,
}

export function sortLeadStages(stages: LeadStage[]): LeadStage[] {
  return [...stages].sort((a, b) => {
    const orderA = STAGE_ORDER_MAP[a.key] ?? a.sort_order ?? 99
    const orderB = STAGE_ORDER_MAP[b.key] ?? b.sort_order ?? 99
    return orderA - orderB
  })
}

export interface ProjectCommission {
  id: string
  project_id: string
  unit_name: string
  buyer_name: string
  commission_amount: number
  area_sqm?: number | null
  deal_value_sar?: number | null
  sale_date: string
  notes?: string | null
  agent_id?: string | null
  agent_name?: string | null
  expected_payout_date?: string | null
  developer_received_amount?: number
  developer_payment_status?: 'PENDING' | 'PARTIAL' | 'RECEIVED'
  agent_commission_amount?: number
  agent_paid_amount?: number
  agent_payout_status?: 'UNPAID' | 'PARTIAL' | 'PAID'
  claim_sent_at?: string | null
  created_by?: string | null
  created_at: string
  updated_at: string
}

export interface CommissionPayment {
  id: string
  commission_id?: string | null
  direction: 'INFLOW' | 'OUTFLOW'
  recipient_id?: string | null
  payout_month?: string | null
  amount: number
  payment_date: string
  payment_method: 'BANK_TRANSFER' | 'CHEQUE' | 'CASH' | 'PAYROLL' | 'OTHER'
  reference_no?: string | null
  notes?: string | null
  recorded_by?: string | null
  created_at: string
}

export interface AdCampaign {
  id: string
  meta_campaign_id?: string | null
  name: string
  objective?: string | null
  status?: string | null
  spend?: number | null
  impressions?: number | null
  clicks?: number | null
  synced_at?: string | null
  created_at: string
}

export interface AdSet {
  id: string
  campaign_id: string
  meta_adset_id?: string | null
  name: string
  status?: string | null
  created_at: string
}

export interface Ad {
  id: string
  ad_set_id: string
  meta_ad_id?: string | null
  name: string
  creative_thumbnail_url?: string | null
  status?: string | null
  created_at: string
}

export interface ProjectImage {
  url: string
  captionEn?: string
  captionAr?: string
}

export interface FloorPlanLayout {
  url: string
  model_en?: string
  model_ar?: string
  category?: 'studio' | '1_bed' | '2_bed' | '3_bed' | '4_bed' | 'duplex' | 'penthouse' | 'villa' | 'floor_plan' | 'plot_plan' | string
  category_en?: string
  category_ar?: string
  area_sqm?: number | null
  bedrooms?: number | null
  bathrooms?: number | null
  features_en?: string[] | null
  features_ar?: string[] | null
  starting_price?: string | null
  payment_plan_en?: string | null
  payment_plan_ar?: string | null
  sort_order?: number
  // Backward compatibility with legacy format and detailed descriptions
  captionEn?: string
  captionAr?: string
  description_en?: string
  description_ar?: string
}

export interface PaymentPlanItem {
  url: string
  title_en: string
  title_ar: string
  caption_en?: string
  caption_ar?: string
  sort_order?: number
}

export interface PaymentMilestone {
  stage_en: string
  stage_ar?: string
  percentage: number
  milestone_en: string
  milestone_ar?: string
}

export interface ProjectVideo {
  url: string
  titleEn?: string
  titleAr?: string
}

export interface Landmark {
  nameEn: string
  nameAr: string
  distEn: string
  distAr: string
}

export interface Amenity {
  badge: string
  titleEn: string
  titleAr: string
  descEn: string
  descAr: string
}

export interface ProjectDiscountOffer {
  is_active: boolean
  title_en: string
  title_ar: string
  discount_type: 'PERCENTAGE' | 'FIXED_AMOUNT' | 'CUSTOM_TEXT'
  discount_value?: number | null
  discount_badge_en?: string | null
  discount_badge_ar?: string | null
  applies_to: 'ALL_UNITS' | 'SPECIFIC_UNITS'
  applicable_units_en?: string | null
  applicable_units_ar?: string | null
  original_price_en?: string | null
  original_price_ar?: string | null
  discounted_price_en?: string | null
  discounted_price_ar?: string | null
  valid_until?: string | null
  show_countdown?: boolean
  terms_note_en?: string | null
  terms_note_ar?: string | null
}

export interface Project {
  id: string
  name_en: string
  name_ar: string
  developer_en?: string | null
  developer_ar?: string | null
  city_en: string
  city_ar: string
  district_en: string
  district_ar: string
  starting_price_en?: string | null
  starting_price_ar?: string | null
  price_range_en?: string | null
  price_range_ar?: string | null
  size_en?: string | null
  size_ar?: string | null
  type_en?: string | null
  type_ar?: string | null
  status_en?: string | null
  status_ar?: string | null
  expected_delivery_en?: string | null
  expected_delivery_ar?: string | null
  units_count_en?: string | null
  units_count_ar?: string | null
  floors_en?: string | null
  floors_ar?: string | null
  overview_en?: string | null
  overview_ar?: string | null
  highlights_en?: string[] | null
  highlights_ar?: string[] | null
  images?: ProjectImage[] | null
  video_url?: string | null
  video_items?: ProjectVideo[] | null
  map_embed_url?: string | null
  google_maps_url?: string | null
  landmarks?: Landmark[] | null
  amenities?: Amenity[] | null
  brochure_url?: string | null
  brochure_url_en?: string | null
  brochure_url_ar?: string | null
  brochure_size_en?: string | null
  brochure_size_ar?: string | null
  payment_terms_en?: string | null
  payment_terms_ar?: string | null
  payment_milestones?: PaymentMilestone[] | null
  payment_plans?: PaymentPlanItem[] | null
  floor_plans?: (ProjectImage | FloorPlanLayout)[] | null
  expected_commission_en?: string | null
  expected_commission_ar?: string | null
  commission_notes_en?: string | null
  commission_notes_ar?: string | null
  discount_offer?: ProjectDiscountOffer | null
  // AI Advisor & Foreign Ownership
  foreign_eligibility?: 'ELIGIBLE' | 'LEASEHOLD' | 'ELIGIBLE_MUSLIMS_ONLY' | 'NOT_ELIGIBLE' | 'REQUIRES_PREMIUM_RESIDENCY' | string | null
  foreign_eligibility_en?: string | null
  foreign_eligibility_ar?: string | null
  ai_agent_enabled?: boolean
  ai_agent_name_en?: string | null
  ai_agent_name_ar?: string | null
  ai_agent_welcome_en?: string | null
  ai_agent_welcome_ar?: string | null
  ai_agent_tone?: 'EXECUTIVE_LUXURY' | 'CONSULTATIVE_ADVISOR' | 'INVESTMENT_ANALYST' | string | null
  ai_agent_custom_instructions?: string | null
  ai_agent_quick_prompts?: Array<{
    labelEn: string
    labelAr: string
    promptEn?: string
    promptAr?: string
  }> | null
  is_published: boolean
  sort_order: number
  created_by?: string | null
  created_at: string
  updated_at: string
}

export interface ProjectAIOptions {
  ai_agent_enabled: boolean
  ai_agent_name_en?: string | null
  ai_agent_name_ar?: string | null
  ai_agent_welcome_en?: string | null
  ai_agent_welcome_ar?: string | null
  ai_agent_tone?: 'EXECUTIVE_LUXURY' | 'CONSULTATIVE_ADVISOR' | 'INVESTMENT_ANALYST' | string | null
  ai_agent_custom_instructions?: string | null
  foreign_eligibility?: 'ELIGIBLE' | 'LEASEHOLD' | 'ELIGIBLE_MUSLIMS_ONLY' | 'NOT_ELIGIBLE' | 'REQUIRES_PREMIUM_RESIDENCY' | string | null
  foreign_eligibility_en?: string | null
  foreign_eligibility_ar?: string | null
  ai_agent_quick_prompts?: Array<{
    labelEn: string
    labelAr: string
    promptEn?: string
    promptAr?: string
  }> | null
}

export interface BlogSection {
  heading: string
  body: string
  highlights?: string[]
}

export interface BlogStatBox {
  val: string
  labelEn: string
  labelAr: string
}

export type SeoReviewStatus = 'NEEDS_REVIEW' | 'IN_PROGRESS' | 'OPTIMIZED' | 'NEEDS_UPDATE'

export interface Blog {
  id: string
  category: string
  category_en: string
  category_ar: string
  accent?: string | null
  date_en?: string | null
  date_ar?: string | null
  read_time_en?: string | null
  read_time_ar?: string | null
  author_en?: string | null
  author_ar?: string | null
  title_en: string
  title_ar: string
  excerpt_en?: string | null
  excerpt_ar?: string | null
  summary_en?: string[] | null
  summary_ar?: string[] | null
  sections_en?: BlogSection[] | null
  sections_ar?: BlogSection[] | null
  stat_box?: BlogStatBox[] | null
  quote_en?: string | null
  quote_ar?: string | null
  cover_image_url?: string | null
  // SEO & Accessibility Fields
  cover_image_alt_en?: string | null
  cover_image_alt_ar?: string | null
  seo_title_en?: string | null
  seo_title_ar?: string | null
  meta_description_en?: string | null
  meta_description_ar?: string | null
  focus_keyword_en?: string | null
  focus_keyword_ar?: string | null
  secondary_keywords_en?: string[] | null
  secondary_keywords_ar?: string[] | null
  seo_review_status?: SeoReviewStatus | null
  seo_reviewed_at?: string | null

  featured: boolean
  is_published: boolean
  sort_order: number
  created_by?: string | null
  created_at: string
  updated_at: string
}

export interface Lead {
  id: string
  source: LeadSource
  campaign_id?: string | null
  ad_set_id?: string | null
  ad_id?: string | null
  property_id?: string | null
  name: string
  phone?: string | null
  email?: string | null
  city?: string | null
  interest?: string | null
  property_type?: string | null
  client_category?: string | null
  budget_tier?: string | null
  meeting_date?: string | null
  meeting_time?: string | null
  potential_value?: number | null
  form_data?: Record<string, any>
  raw_payload?: any
  stage_id: string
  assigned_agent_id?: string | null
  lead_score?: number
  is_duplicate?: boolean
  duplicate_of?: string | null
  import_batch_id?: string | null
  // EOI & Repeat-Action Deduplication Fields
  investment_purpose?: string | null
  planning_timeline?: string | null
  normalized_phone?: string | null
  submission_count?: number
  is_priority?: boolean
  last_action_at?: string | null
  // AI Advisor Lead Intelligence
  ai_qualification_score?: number | null
  ai_buyer_intent?: 'INVESTOR' | 'FAMILY_HOME' | 'FIRST_TIME_BUYER' | 'HIGH_INTENT' | 'GENERAL' | string | null
  ai_preferred_unit?: string | null
  ai_chat_summary?: string | null
  ai_session_id?: string | null
  created_at: string
  updated_at: string
  // Joins
  stage?: LeadStage | null
  assigned_agent?: { id: string; name: string; email?: string } | null
  campaign?: { id: string; name: string } | null
  property?: {
    id: string
    name_en: string
    name_ar: string
    foreign_eligibility?: string | null
    foreign_eligibility_en?: string | null
    foreign_eligibility_ar?: string | null
  } | null
}

export interface LeadAIData {
  source: 'AI_AGENT' | string
  ai_qualification_score?: number | null
  ai_buyer_intent?: 'INVESTOR' | 'FAMILY_HOME' | 'FIRST_TIME_BUYER' | 'HIGH_INTENT' | 'GENERAL' | string | null
  ai_preferred_unit?: string | null
  ai_chat_summary?: string | null
  ai_session_id?: string | null
}

export const CLIENT_CATEGORIES = [
  { value: 'VIP', label: 'VIP', description: 'High-net-worth individual / VIP investor' },
  { value: 'End-User Buyer', label: 'End-User Buyer', description: 'Wants to live in it himself' },
  { value: 'Investor', label: 'Investor', description: 'Wants ROI / rental income' },
  { value: 'Tenant / Renter', label: 'Tenant / Renter', description: 'Looking for rental investment' },
  { value: 'Seller / Landlord', label: 'Seller / Landlord', description: 'Wants to list his property with you' },
  { value: 'Developer', label: 'Developer', description: 'Looking for land / bulk deal' },
  { value: 'Cold Client', label: 'Cold Client', description: 'Just exploring' },
] as const

export type ClientCategoryValue = (typeof CLIENT_CATEGORIES)[number]['value']

export const BUDGET_TIERS = [
  { value: 'A - Premium: 2M+', label: 'A - Premium: 2M+', min: 2000000, max: null },
  { value: 'B - Mid-Range: 700K - 2M SAR', label: 'B - Mid-Range: 700K - 2M SAR', min: 700000, max: 2000000 },
  { value: 'C - Affordable: Below 700K SAR', label: 'C - Affordable: Below 700K SAR', min: 0, max: 700000 },
] as const

export const EOI_BUDGET_TIERS = [
  '< SAR 500K',
  'SAR 500K – 1M',
  'SAR 1M – 2M',
  'SAR 2M – 5M',
  'SAR 5M+',
] as const

export const INVESTMENT_PURPOSES = ['End Use', 'Investment'] as const

export const PLANNING_TIMELINES = [
  'Immediately',
  'Within a Month',
  '1 to 3 Months',
  '> 3 Months',
] as const

export const LEAD_SOURCE_LABELS: Record<string, string> = {
  META_ADS: 'Meta Ads',
  TIKTOK: 'TikTok',
  SNAPCHAT: 'Snapchat',
  WHATSAPP: 'WhatsApp',
  MANUAL: 'Manual Entry',
  XLSX_IMPORT: 'Excel Import',
  WEBSITE_FORM: 'Website Form',
  PROPERTY_INQUIRY: 'Project Inquiry',
  BROCHURE_DOWNLOAD: 'Brochure Download',
  EOI_FORM: 'EOI Landing Page',
  PROPERTY_AI_AGENT: 'Property AI Agent',
  MORTGAGE_CALCULATOR: 'Mortgage Calculator',
  mortgage_calculator_page: 'Mortgage Calculator',
  REFERRAL: 'Referral',
  SOCIAL_MEDIA: 'Social Media',
  OTHER: 'Other',
  AI_AGENT: 'AI Agent',
}

export function getLeadSourceLabel(source?: string | null): string {
  if (!source) return 'Unknown'
  return LEAD_SOURCE_LABELS[source] || source
}

export type BudgetTierValue = (typeof BUDGET_TIERS)[number]['value']

export interface ImportBatch {
  id: string
  file_name: string
  uploaded_by?: string | null
  total_rows: number
  success_count: number
  error_count: number
  duplicate_count: number
  error_log?: any[]
  created_at: string
  uploader?: Profile | null
}

export interface LeadStageHistory {
  id: string
  lead_id: string
  from_stage_id?: string | null
  to_stage_id: string
  changed_by?: string | null
  changed_at: string
  from_stage?: LeadStage | null
  to_stage?: LeadStage | null
  changer?: Profile | null
}

export interface LeadNote {
  id: string
  lead_id: string
  author_id?: string | null
  body: string
  created_at: string
  author?: Profile | null
}

export interface LeadFollowup {
  id: string
  lead_id: string
  agent_id?: string | null
  scheduled_at: string
  note?: string | null
  is_completed: boolean
  reminder_sent: boolean
  completed_at?: string | null
  created_at: string
  agent?: Profile | null
  lead?: { id: string; name: string; phone?: string } | null
}

export interface LeadActivity {
  id: string
  lead_id: string
  activity_type: string
  performed_by?: string | null
  metadata?: Record<string, any> | null
  created_at: string
  performer?: Profile | null
}

export interface NewsletterSubscriber {
  id: string
  email: string
  source?: string
  status?: string
  created_at: string
  updated_at?: string
}

// ============================================================
// PAYROLL & PAYSLIP TYPES
// ============================================================
export type PayslipCurrency = 'SAR' | 'INR' | 'USD'
export type PayslipStatus = 'DRAFT' | 'PUBLISHED' | 'PAID'
export type PaymentMethod = 'BANK_TRANSFER' | 'CHEQUE' | 'CASH' | 'UPI' | 'WIRE'

export interface PayslipLineItem {
  id?: string
  name: string
  amount: number
  description?: string
  type?: 'allowance' | 'deduction'
}

export interface EmployeeSalaryProfile {
  id: string
  profile_id: string
  currency: PayslipCurrency
  base_salary: number
  joining_date: string
  designation?: string | null
  department?: string | null
  employee_code?: string | null
  bank_name?: string | null
  account_number?: string | null
  ifsc_or_iban?: string | null
  pan_or_iqama?: string | null
  iqama_expiry_date?: string | null
  default_allowances?: PayslipLineItem[]
  default_deductions?: PayslipLineItem[]
  created_at: string
  updated_at: string
  profile?: Profile | null
}

export interface EmployeeSalaryHistory {
  id: string
  profile_id: string
  base_salary: number
  currency: PayslipCurrency
  start_date: string
  end_date?: string | null
  created_at: string
  updated_at: string
  profile?: Profile | null
}

export interface Payslip {
  id: string
  employee_id: string
  month: number
  year: number
  financial_year: string
  currency: PayslipCurrency
  base_salary: number
  earnings_breakdown: PayslipLineItem[]
  deductions_breakdown: PayslipLineItem[]
  gross_earnings: number
  total_deductions: number
  net_pay: number
  net_pay_in_words?: string | null
  working_days: number
  paid_days: number
  lop_days: number
  status: PayslipStatus
  payment_date?: string | null
  period_start_date?: string | null
  period_end_date?: string | null
  payment_method: PaymentMethod
  designation?: string | null
  department?: string | null
  employee_code?: string | null
  bank_name?: string | null
  account_number?: string | null
  ifsc_or_iban?: string | null
  pan_or_iqama?: string | null
  iqama_expiry_date?: string | null
  joining_date?: string | null
  notes?: string | null
  created_by?: string | null
  created_at: string
  updated_at: string
  employee?: Profile | null
  creator?: Profile | null
}

export interface CmsActivity {
  id: string
  entity_type: 'PROJECT' | 'BLOG'
  entity_id: string
  action_type: string
  actor_id?: string | null
  actor_name: string
  actor_email?: string | null
  description: string
  metadata?: Record<string, any> | null
  created_at: string
}

export type AssetStatus = 'AVAILABLE' | 'ASSIGNED' | 'MAINTENANCE' | 'LOST' | 'RETIRED'
export type AssetCondition = 'NEW' | 'EXCELLENT' | 'GOOD' | 'FAIR' | 'DAMAGED'

export interface CompanyAsset {
  id: string
  asset_tag: string
  name: string
  category: string
  model_number?: string | null
  serial_number?: string | null
  sim_number?: string | null
  sim_carrier?: string | null
  status: AssetStatus
  condition: AssetCondition
  assigned_to?: string | null
  assigned_at?: string | null
  assignment_notes?: string | null
  purchase_date?: string | null
  purchase_cost?: number | null
  warranty_expiry?: string | null
  notes?: string | null
  created_by?: string | null
  created_at: string
  updated_at: string
  possessor?: Profile | null
  creator?: Profile | null
}

export interface AssetAssignmentLog {
  id: string
  asset_id: string
  user_id?: string | null
  action: 'ASSIGNED' | 'RETURNED' | 'MAINTENANCE' | 'STATUS_CHANGE' | 'CREATED'
  condition_at_time?: AssetCondition | string | null
  notes?: string | null
  performed_by?: string | null
  created_at: string
  user?: Profile | null
  performer?: Profile | null
}

// ============================================================
// EMPLOYEE DOCUMENTS & CUSTOM DATA TYPES
// ============================================================
export type DocumentCategory =
  | 'PASSPORT'
  | 'IQAMA_ID'
  | 'EXPERIENCE_CERT'
  | 'DEGREE_CERT'
  | 'EMPLOYMENT_CONTRACT'
  | 'DRIVING_LICENSE'
  | 'INSURANCE'
  | 'OTHER'

export type DocumentSourceType = 'UPLOAD' | 'GOOGLE_DRIVE' | 'EXTERNAL_LINK'

export interface EmployeeDocument {
  id: string
  profile_id: string
  category: DocumentCategory
  custom_category_name?: string | null
  title: string
  document_number?: string | null
  source_type: DocumentSourceType
  file_url: string
  file_path?: string | null
  file_name: string
  file_size_bytes?: number | null
  file_type?: string | null
  issue_date?: string | null
  expiry_date?: string | null
  notes?: string | null
  metadata?: Record<string, any> | null
  is_verified: boolean
  uploaded_by?: string | null
  created_at: string
  updated_at: string
  uploader?: Profile | null
}

export type CustomRecordType = 'EXPERIENCE' | 'CUSTOM_FIELD' | 'EMERGENCY_CONTACT' | 'OTHER'

export interface EmployeeCustomRecord {
  id: string
  profile_id: string
  record_type: CustomRecordType
  title: string
  data: Record<string, any>
  created_by?: string | null
  created_at: string
  updated_at: string
}

export interface MarketingPopup {
  id: string
  is_active: boolean
  title_en: string
  title_ar: string
  subtitle_en?: string | null
  subtitle_ar?: string | null
  badge_en?: string | null
  badge_ar?: string | null
  image_url: string
  target_url: string
  cta_text_en?: string | null
  cta_text_ar?: string | null
  auto_dismiss_seconds?: number | null
  sort_order: number
  frequency: 'ONCE_PER_SESSION' | 'ONCE_PER_DAY' | 'ALWAYS' | string
  created_at: string
  updated_at: string
}

export type MortgageLeadStatus =
  | 'new'
  | 'contacted'
  | 'bank_submitted'
  | 'pre_approved'
  | 'disbursed'
  | 'lost'

export interface MortgageLeadNote {
  id: string
  text: string
  created_at: string
  author_name?: string
  author_id?: string
}

export interface MortgageLead {
  id: string
  full_name: string
  phone?: string
  phone_number?: string
  bank_name?: string
  bank_name_en?: string
  bank_slug: string
  property_price: number
  down_payment_amount: number
  down_payment_pct: number
  loan_period_years: number
  applied_rate_pct: number
  monthly_instalment: number
  total_payable?: number
  total_payable_value?: number
  total_loan_amount?: number
  monthly_income?: number | null
  monthly_obligations?: number | null
  is_citizen: boolean
  is_first_home?: boolean | null
  has_redf_support?: boolean | null
  redf_supported?: boolean | null
  bank_profit_percentage?: number | null
  status: MortgageLeadStatus | string
  notes?: string | null
  source?: string | null
  created_at: string
  updated_at?: string
}

export type ConsultationMeetingMode = 'ONLINE_VIDEO' | 'IN_PERSON_OFFICE' | 'ON_SITE_WALKTHROUGH'
export type ConsultationStatus =
  | 'PAYMENT_PENDING'
  | 'PAID_UNSCHEDULED'
  | 'SCHEDULED'
  | 'COMPLETED'
  | 'CANCELLED_REFUNDED'
  | 'NO_SHOW'
export type VoucherStatus = 'ACTIVE' | 'REDEEMED' | 'EXPIRED'

export interface ConsultationBooking {
  id: string
  booking_reference: string
  full_name: string
  phone_number: string
  email: string
  city_or_country: string
  buyer_intent: string
  budget_range: string
  preferred_meeting_mode: ConsultationMeetingMode
  notes_or_questions?: string | null
  amount_paid: number
  currency: string
  payment_gateway: string
  payment_transaction_id?: string | null
  payment_status: string
  paid_at: string
  voucher_code: string
  credit_value: number
  voucher_status: VoucherStatus
  redeemed_deal_id?: string | null
  redeemed_at?: string | null
  week_cycle: string
  status: ConsultationStatus
  scheduled_date?: string | null
  confirmed_meeting_mode?: string | null
  meeting_link_or_venue?: string | null
  assigned_concierge_id?: string | null
  concierge_notes?: string | null
  meeting_notes?: string | null
  client_email_sent_at?: string | null
  owner_email_sent_at?: string | null
  created_at: string
  updated_at: string
}

export interface ConsultationSettings {
  id: string
  is_active: boolean
  consultation_title_en?: string | null
  consultation_title_ar?: string | null
  fee_amount: number
  currency: string
  credit_multiplier: number
  weekly_slot_capacity: number
  slots_booked_this_week: number
  operating_schedule?: string | null
  holiday_days?: string | null
  current_week_cycle: string
  overflow_mode?: string | null
  custom_urgency_banner_en?: string | null
  custom_urgency_banner_ar?: string | null
  owner_notification_email?: string | null
  cc_notification_email?: string | null
  updated_at?: string
  updated_by?: string | null
}

