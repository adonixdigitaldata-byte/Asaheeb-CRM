import type { SupabaseClient } from '@supabase/supabase-js'
import type { Profile, Project } from '@/types/database'
import type {
  SalesBookFaq,
  SalesBookFlag,
  SalesBookMessage,
  SalesBookPin,
  SalesBookProcedure,
  SalesBookProcedureStep,
  SalesBookProjectNote,
} from '@/types/salesBook'

export function canEditSalesBook(profile: Profile | null): boolean {
  if (!profile) return false
  return (
    profile.role === 'ADMIN' ||
    profile.role === 'SALES_MANAGER' ||
    Boolean(profile.can_edit_sales_book)
  )
}

export function fillMessagePlaceholders(
  template: string,
  opts: {
    clientName?: string
    agentName?: string
    agentPhone?: string
    project?: Project | null
  }
): string {
  const client = opts.clientName?.trim() || 'there'
  const agent = opts.agentName?.trim() || 'Asaheeb Advisor'
  const phone = opts.agentPhone?.trim() || ''
  const projectName = opts.project?.name_en || '[Project Name]'
  const startingPrice =
    opts.project?.starting_price_en ||
    opts.project?.price_range_en ||
    '[Price on Request]'
  const brochureUrl =
    opts.project?.brochure_url_en ||
    opts.project?.brochure_url ||
    '[Brochure Link]'

  return template
    .replace(/\{\{\s*client_name\s*\}\}/gi, client)
    .replace(/\{\{\s*agent_name\s*\}\}/gi, agent)
    .replace(/\{\{\s*agent_phone\s*\}\}/gi, phone)
    .replace(/\{\{\s*project_name\s*\}\}/gi, projectName)
    .replace(/\{\{\s*starting_price\s*\}\}/gi, startingPrice)
    .replace(/\{\{\s*brochure_url\s*\}\}/gi, brochureUrl)
}

export interface SalesBookBundle {
  projects: Project[]
  projectNotes: SalesBookProjectNote[]
  messages: SalesBookMessage[]
  faqs: SalesBookFaq[]
  procedures: SalesBookProcedure[]
  flags: SalesBookFlag[]
  pins: SalesBookPin[]
}

export async function fetchSalesBookBundle(
  supabase: SupabaseClient,
  userId: string
): Promise<SalesBookBundle> {
  const [
    projectsRes,
    notesRes,
    messagesRes,
    faqsRes,
    procsRes,
    stepsRes,
    flagsRes,
    pinsRes,
  ] = await Promise.all([
    supabase
      .from('projects')
      .select('*')
      .eq('is_published', true)
      .order('sort_order', { ascending: true }),
    supabase.from('sales_book_project_notes').select('*'),
    supabase
      .from('sales_book_messages')
      .select('*')
      .eq('is_active', true)
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: true }),
    supabase
      .from('sales_book_faqs')
      .select('*')
      .eq('is_active', true)
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: true }),
    supabase
      .from('sales_book_procedures')
      .select('*')
      .eq('is_active', true)
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: true }),
    supabase
      .from('sales_book_procedure_steps')
      .select('*')
      .order('step_number', { ascending: true }),
    supabase
      .from('sales_book_flags')
      .select('*')
      .eq('status', 'open')
      .order('created_at', { ascending: false }),
    supabase.from('sales_book_pins').select('*').eq('user_id', userId),
  ])

  const stepsByProc = new Map<string, SalesBookProcedureStep[]>()
  for (const step of (stepsRes.data ?? []) as SalesBookProcedureStep[]) {
    const arr = stepsByProc.get(step.procedure_id) ?? []
    arr.push(step)
    stepsByProc.set(step.procedure_id, arr)
  }

  const procedures: SalesBookProcedure[] = (
    (procsRes.data ?? []) as Omit<SalesBookProcedure, 'steps'>[]
  ).map((p) => ({
    ...p,
    steps: (stepsByProc.get(p.id) ?? []).sort(
      (a, b) => a.step_number - b.step_number
    ),
  }))

  return {
    projects: (projectsRes.data ?? []) as Project[],
    projectNotes: ((notesRes.data ?? []) as SalesBookProjectNote[]).map((n) => ({
      ...n,
      selling_points: Array.isArray(n.selling_points) ? n.selling_points : [],
      objections: Array.isArray(n.objections) ? n.objections : [],
    })),
    messages: (messagesRes.data ?? []) as SalesBookMessage[],
    faqs: ((faqsRes.data ?? []) as SalesBookFaq[]).map((f) => ({
      ...f,
      tags: Array.isArray(f.tags) ? f.tags : [],
    })),
    procedures,
    flags: (flagsRes.data ?? []) as SalesBookFlag[],
    pins: (pinsRes.data ?? []) as SalesBookPin[],
  }
}
