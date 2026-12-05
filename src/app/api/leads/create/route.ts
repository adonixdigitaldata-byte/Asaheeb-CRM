import { NextRequest, NextResponse } from 'next/server'
import { createClient, createServiceClient } from '@/lib/supabase/server'
import { getNextRoundRobinAgent } from '@/lib/round-robin'
import { normalizeLeadPhone, normalizeLeadEmail } from '@/lib/phone'

export async function POST(request: NextRequest) {
  const supabaseUser = await createClient()
  const { data: { user } } = await supabaseUser.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { data: profile } = await supabaseUser
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  const body = await request.json()
  const {
    name,
    phone,
    email,
    city,
    interest,
    property_type,
    client_category,
    budget_tier,
    meeting_date,
    meeting_time,
    potential_value,
    source,
    stage_id,
    assigned_agent_id,
    property_id,
    campaign_id,
    notes,
    ai_qualification_score,
    ai_buyer_intent,
    ai_preferred_unit,
    ai_chat_summary,
    ai_session_id,
    investment_purpose,
    planning_timeline,
    force_create,
  } = body

  if (!name || !name.trim()) {
    return NextResponse.json({ error: 'Name is required' }, { status: 400 })
  }

  const supabaseService = await createServiceClient()
  const normPhone = normalizeLeadPhone(phone)
  const normEmail = normalizeLeadEmail(email)
  const canForceCreate = force_create === true && profile?.role === 'ADMIN'

  // Duplicate guard: prevent accidental duplicate creation across agents
  if (!canForceCreate && (normPhone || normEmail)) {
    const orFilters: string[] = []
    if (normPhone) orFilters.push(`normalized_phone.eq.${normPhone}`)
    if (normEmail) orFilters.push(`email.ilike.${normEmail}`)

    const { data: existingLead } = await supabaseService
      .from('leads')
      .select('id, name, assigned_agent_id, assigned_agent:profiles(id, name)')
      .or(orFilters.join(','))
      .order('created_at', { ascending: true })
      .limit(1)
      .maybeSingle()

    if (existingLead) {
      const ownerObj = Array.isArray(existingLead.assigned_agent)
        ? existingLead.assigned_agent[0]
        : existingLead.assigned_agent
      const ownerName = ownerObj?.name || 'Unassigned'
      return NextResponse.json(
        {
          error: `This client (${existingLead.name || 'Existing Lead'}) is already registered under ${ownerName}.`,
          duplicate: {
            id: existingLead.id,
            name: existingLead.name,
            assigned_agent_id: existingLead.assigned_agent_id,
            assigned_agent_name: ownerName,
          },
        },
        { status: 409 }
      )
    }
  }

  let targetAgentId = assigned_agent_id || null
  let autoAssignedAgent: any = null

  // 1. Channel Partner MUST strictly and only assign leads to themselves
  if (profile?.role === 'CHANNEL_PARTNER') {
    targetAgentId = user.id
  }
  // 2. Auto-assign to self if current user is an AGENT or EMPLOYEE and no agent was explicitly selected
  else if ((profile?.role === 'AGENT' || profile?.role === 'EMPLOYEE') && (!targetAgentId || targetAgentId === 'AUTO')) {
    targetAgentId = user.id
  } 
  // 2. If left unassigned, empty, or 'AUTO', run Round-Robin among available sales agents
  else if (!targetAgentId || targetAgentId === 'AUTO') {
    const nextAgent = await getNextRoundRobinAgent(supabaseService)
    if (nextAgent) {
      targetAgentId = nextAgent.id
      autoAssignedAgent = nextAgent
    } else {
      targetAgentId = null
    }
  } else if (targetAgentId === 'UNASSIGNED') {
    targetAgentId = null
  }

  const payload: any = {
    name: name.trim(),
    phone: phone?.trim() || null,
    normalized_phone: normPhone,
    email: email?.trim() || null,
    city: city?.trim() || null,
    interest: interest?.trim() || null,
    property_type: property_type?.trim() || null,
    client_category: client_category?.trim() || null,
    budget_tier: budget_tier?.trim() || null,
    investment_purpose: investment_purpose?.trim() || null,
    planning_timeline: planning_timeline?.trim() || null,
    meeting_date: meeting_date || null,
    meeting_time: meeting_time?.trim() || null,
    potential_value: potential_value ? parseFloat(potential_value) : null,
    source: source || 'MANUAL',
    stage_id: stage_id,
    assigned_agent_id: targetAgentId,
    property_id: property_id || null,
    campaign_id: campaign_id || null,
    ai_qualification_score: typeof ai_qualification_score === 'number' ? ai_qualification_score : null,
    ai_buyer_intent: ai_buyer_intent?.trim() || null,
    ai_preferred_unit: ai_preferred_unit?.trim() || null,
    ai_chat_summary: ai_chat_summary?.trim() || null,
    ai_session_id: ai_session_id?.trim() || null,
    form_data: {},
  }

  const { data: lead, error: insertError } = await supabaseService
    .from('leads')
    .insert(payload)
    .select()
    .single()

  if (insertError) {
    return NextResponse.json({ error: insertError.message }, { status: 400 })
  }

  // Update open_leads_count on assigned agent profile
  if (targetAgentId) {
    const { data: agentProfile } = await supabaseService
      .from('profiles')
      .select('open_leads_count')
      .eq('id', targetAgentId)
      .single()

    const currentCount = Number(agentProfile?.open_leads_count) || 0
    await supabaseService
      .from('profiles')
      .update({ open_leads_count: currentCount + 1 })
      .eq('id', targetAgentId)
  }

  // Log activity
  await supabaseService.from('lead_activities').insert({
    lead_id: lead.id,
    activity_type: 'LEAD_CREATED',
    performed_by: user.id,
    metadata: {
      source: source || 'MANUAL',
      round_robin_assigned: !!autoAssignedAgent,
      assigned_agent_name: autoAssignedAgent ? autoAssignedAgent.name : null,
    },
  })

  // Add note if provided
  if (notes && notes.trim()) {
    await supabaseService.from('lead_notes').insert({
      lead_id: lead.id,
      author_id: user.id,
      body: notes.trim(),
    })
  }

  return NextResponse.json({ success: true, lead })
}
