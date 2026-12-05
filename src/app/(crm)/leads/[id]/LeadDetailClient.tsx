'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import {
  ArrowLeft,
  Phone,
  Mail,
  MapPin,
  Tag,
  Clock,
  MessageSquare,
  CheckCircle,
  Plus,
  Activity,
  Building,
  Send,
  Trash2,
  Edit2,
  X,
  Check,
  Loader2,
  Calendar,
  ExternalLink,
  Globe,
  UserCheck,
  User,
  Search,
  Sparkles,
  AlertTriangle,
  Bot,
  MessageCircle,
} from 'lucide-react'
import { checkFollowupConflict, type ScheduleConflict } from '@/lib/followupConflictService'
import { SaudiRiyalIcon } from '@/components/SaudiRiyalIcon'
import {
  CLIENT_CATEGORIES,
  BUDGET_TIERS,
  getLeadSourceLabel,
  type Lead,
  type LeadStage,
  type Profile,
  type LeadNote,
  type LeadFollowup,
  type LeadActivity,
  type Project,
} from '@/types/database'
import Link from 'next/link'
import { formatCurrency, formatDate } from '@/lib/utils'
import { PREDEFINED_CITIES } from '@/lib/cities'
import ConfirmModal from '@/components/ConfirmModal'
import ProjectSearchModal from '@/components/ProjectSearchModal'
import StageChangeModal, { type StageChangePayload } from '@/components/leads/StageChangeModal'
import FollowupCompletionModal, { type FollowupCompletionData } from '@/components/leads/FollowupCompletionModal'

interface Props {
  lead: Lead
  profile: Profile
  stages: LeadStage[]
  agents: { id: string; name: string; email?: string }[]
  notes: LeadNote[]
  followups: LeadFollowup[]
  activities: LeadActivity[]
  projects?: Project[]
}

const WEBSITE_URL = process.env.NEXT_PUBLIC_WEBSITE_URL || 'https://asaheebrealestate.com'

export default function LeadDetailClient({
  lead: initialLead,
  profile,
  stages,
  agents,
  notes: initialNotes,
  followups: initialFollowups,
  activities: initialActivities,
  projects = [],
}: Props) {
  const router = useRouter()
  const supabase = createClient()

  const [pendingStageChange, setPendingStageChange] = useState<{
    fromStage: LeadStage | null
    toStage: LeadStage
  } | null>(null)
  const [completingFollowup, setCompletingFollowup] = useState<LeadFollowup | null>(null)

  const isAdmin = profile?.role === 'ADMIN'
  const isManager = profile?.role === 'SALES_MANAGER'
  const isLeadManager = isAdmin || isManager

  // Local state for instantaneous optimistic UI updates
  const [lead, setLead] = useState<Lead>(initialLead)
  const matchedProject = projects.find((p) => p.id === (lead.property_id || lead.property?.id || initialLead.property_id || initialLead.property?.id))
  const [notes, setNotes] = useState<LeadNote[]>(initialNotes)
  const [followups, setFollowups] = useState<LeadFollowup[]>(initialFollowups)
  const [activities, setActivities] = useState<LeadActivity[]>(initialActivities)

  // Synchronize component state with fresh server props dynamically
  useEffect(() => {
    setLead(initialLead)
  }, [initialLead])

  useEffect(() => {
    setNotes(initialNotes)
  }, [initialNotes])

  useEffect(() => {
    setFollowups(initialFollowups)
  }, [initialFollowups])

  useEffect(() => {
    setActivities(initialActivities)
  }, [initialActivities])

  // Realtime subscription for activities, notes, and followups
  useEffect(() => {
    const channel = supabase
      .channel(`lead-realtime-${lead.id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'lead_activities', filter: `lead_id=eq.${lead.id}` },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            const newAct = payload.new as LeadActivity
            setActivities((prev) => {
              if (prev.some((a) => a.id === newAct.id)) return prev
              return [{ ...newAct, performer: profile }, ...prev]
            })
          }
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'lead_notes', filter: `lead_id=eq.${lead.id}` },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            const newNote = payload.new as LeadNote
            setNotes((prev) => {
              if (prev.some((n) => n.id === newNote.id)) return prev
              return [{ ...newNote, author: profile }, ...prev]
            })
          } else if (payload.eventType === 'DELETE') {
            setNotes((prev) => prev.filter((n) => n.id !== payload.old.id))
          }
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'lead_followups', filter: `lead_id=eq.${lead.id}` },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            const newFup = payload.new as LeadFollowup
            setFollowups((prev) => {
              if (prev.some((f) => f.id === newFup.id)) return prev
              return [{ ...newFup, agent: profile }, ...prev]
            })
          } else if (payload.eventType === 'UPDATE') {
            const updated = payload.new as LeadFollowup
            setFollowups((prev) => prev.map((f) => (f.id === updated.id ? { ...f, ...updated } : f)))
          } else if (payload.eventType === 'DELETE') {
            setFollowups((prev) => prev.filter((f) => f.id !== payload.old.id))
          }
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [supabase, lead.id, profile])

  // Helper to record activity locally and to Supabase
  async function logActivity(activityType: string, metadata: any = {}) {
    const optimisticAct: LeadActivity = {
      id: crypto.randomUUID(),
      lead_id: lead.id,
      activity_type: activityType,
      created_at: new Date().toISOString(),
      performed_by: profile.id,
      performer: profile,
      metadata,
    }
    setActivities((prev) => [optimisticAct, ...prev])

    try {
      await supabase.from('lead_activities').insert({
        lead_id: lead.id,
        activity_type: activityType,
        performed_by: profile.id,
        metadata,
      })
    } catch (err) {
      console.error('Failed to log activity:', err)
    }
  }

  // Edit Lead Modal / Inline State
  const [isEditingLead, setIsEditingLead] = useState(false)
  const isInitialCityPredefined = initialLead.city
    ? PREDEFINED_CITIES.some((c) => c.value.toLowerCase() === initialLead.city?.toLowerCase())
    : true
  const [editForm, setEditForm] = useState({
    name: initialLead.name || '',
    phone: initialLead.phone || '',
    email: initialLead.email || '',
    cityMode: isInitialCityPredefined ? ('PREDEFINED' as 'PREDEFINED' | 'CUSTOM') : ('CUSTOM' as 'PREDEFINED' | 'CUSTOM'),
    city: isInitialCityPredefined ? (initialLead.city || '') : 'CUSTOM',
    customCity: isInitialCityPredefined ? '' : (initialLead.city || ''),
    client_category: initialLead.client_category || '',
    budget_tier: initialLead.budget_tier || '',
    meeting_date: initialLead.meeting_date || '',
    meeting_time: initialLead.meeting_time || '',
    potential_value: initialLead.potential_value ? String(initialLead.potential_value) : '',
    property_type: initialLead.property_type || '',
  })
  const [savingLead, setSavingLead] = useState(false)

  // Edit Property Modal State
  const [isEditingPropertyModal, setIsEditingPropertyModal] = useState(false)
  const [isProjectSearchOpen, setIsProjectSearchOpen] = useState(false)
  const [propertyForm, setPropertyForm] = useState({
    propertyMode: 'NONE' as 'NONE' | 'DB' | 'CUSTOM',
    property_id: '',
    customProperty: '',
    property_type: 'Apartment',
  })
  const [savingProperty, setSavingProperty] = useState(false)

  function handleOpenPropertyEdit() {
    const isDb = Boolean(lead.property_id)
    const isCustom = !isDb && Boolean(lead.interest)
    setPropertyForm({
      propertyMode: isDb ? 'DB' : isCustom ? 'CUSTOM' : 'NONE',
      property_id: lead.property_id || '',
      customProperty: isCustom ? (lead.interest || '') : '',
      property_type: lead.property_type || 'Apartment',
    })
    setIsEditingPropertyModal(true)
  }

  // Edit / Delete Follow-up State
  const [showFollowupForm, setShowFollowupForm] = useState(false)
  const [followupDate, setFollowupDate] = useState('')
  const [followupNote, setFollowupNote] = useState('')
  const [editingFollowupId, setEditingFollowupId] = useState<string | null>(null)
  const [savingFollowup, setSavingFollowup] = useState(false)
  const [followupConflict, setFollowupConflict] = useState<ScheduleConflict | null>(null)
  const [allowFollowupConflictOverlap, setAllowFollowupConflictOverlap] = useState(false)
  const [followupFormError, setFollowupFormError] = useState<string | null>(null)

  // Reset overlap toggle on followupDate change
  useEffect(() => {
    setAllowFollowupConflictOverlap(false)
    setFollowupFormError(null)
  }, [followupDate])

  // Conflict detection for inline followup form
  useEffect(() => {
    if (!showFollowupForm || !followupDate) {
      setFollowupConflict(null)
      return
    }

    const dt = new Date(followupDate)
    if (isNaN(dt.getTime())) return

    const targetAgentId = lead.assigned_agent_id || profile.id
    if (!targetAgentId) return

    let active = true
    const timer = setTimeout(async () => {
      const found = await checkFollowupConflict(supabase, {
        agentId: targetAgentId,
        scheduledAtIso: dt.toISOString(),
        excludeFollowupId: editingFollowupId || undefined,
        bufferMinutes: 10,
      })
      if (active) {
        setFollowupConflict(found)
      }
    }, 250)

    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [showFollowupForm, followupDate, editingFollowupId, lead.assigned_agent_id, profile.id])

  // Notes state
  const [newNote, setNewNote] = useState('')
  const [savingNote, setSavingNote] = useState(false)
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null)
  const [editNoteBody, setEditNoteBody] = useState('')

  // Delete modals state
  const [showDeleteLeadModal, setShowDeleteLeadModal] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [noteIdToDelete, setNoteIdToDelete] = useState<string | null>(null)
  const [followupIdToDelete, setFollowupIdToDelete] = useState<string | null>(null)

  // Format exact timestamp
  function formatExactTime(dateStr: string) {
    if (!dateStr) return ''
    const d = new Date(dateStr)
    return d.toLocaleString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    })
  }

  async function executeDirectStageChange(newStageId: string, oldStage: LeadStage | null, newStage: LeadStage | undefined) {
    setLead((prev) => ({ ...prev, stage_id: newStageId, stage: newStage || prev.stage }))
    logActivity('STAGE_CHANGE', {
      from_stage: oldStage?.label || '—',
      to_stage: newStage?.label || '—',
    })

    const updates: any[] = [
      supabase.from('leads').update({ stage_id: newStageId }).eq('id', lead.id),
      supabase.from('lead_stage_history').insert({
        lead_id: lead.id,
        from_stage_id: lead.stage_id,
        to_stage_id: newStageId,
        changed_by: profile.id,
      }),
    ]

    // Auto schedule followup for meeting_done
    if (newStage?.key === 'meeting_done') {
      const in2Days = new Date()
      in2Days.setDate(in2Days.getDate() + 2)
      in2Days.setHours(11, 0, 0, 0)
      const followupText = 'Post-meeting follow-up on next steps'
      const optimisticFollowup: LeadFollowup = {
        id: crypto.randomUUID(),
        lead_id: lead.id,
        agent_id: lead.assigned_agent_id || profile.id,
        agent: profile,
        scheduled_at: in2Days.toISOString(),
        note: followupText,
        is_completed: false,
        reminder_sent: false,
        created_at: new Date().toISOString(),
      }
      setFollowups((prev) => [optimisticFollowup, ...prev])
      updates.push(
        supabase.from('lead_followups').insert({
          lead_id: lead.id,
          agent_id: lead.assigned_agent_id || profile.id,
          scheduled_at: in2Days.toISOString(),
          note: followupText,
          is_completed: false,
        })
      )
    } else if (['won', 'lost'].includes(newStage?.key || '')) {
      setFollowups((prev) =>
        prev.map((f) => (!f.is_completed ? { ...f, is_completed: true, completed_at: new Date().toISOString() } : f))
      )
      updates.push(
        supabase
          .from('lead_followups')
          .update({ is_completed: true, completed_at: new Date().toISOString() })
          .eq('lead_id', lead.id)
          .eq('is_completed', false)
      )
    }

    await Promise.all(updates)
  }

  // Handle Stage change with enforcement modal
  async function handleStageChange(newStageId: string) {
    if (newStageId === lead.stage_id) return

    const oldStage = stages.find((s) => s.id === lead.stage_id) || null
    const newStage = stages.find((s) => s.id === newStageId)
    if (!newStage) return

    // Intercept stages requiring action commitment or outcome
    const stagesRequiringIntercept = [
      'contacted',
      'no_reply',
      'followup',
      'qualified',
      'proposal',
      'meeting_scheduled',
      'site_visit_scheduled',
      'meeting_done',
      'negotiation',
      'token_paid',
      'lost',
      'won',
    ]

    if (stagesRequiringIntercept.includes(newStage.key)) {
      setPendingStageChange({
        fromStage: oldStage,
        toStage: newStage,
      })
      return
    }

    await executeDirectStageChange(newStageId, oldStage, newStage)
  }

  function handleMarkMeetingOrVisitDone() {
    const currentStage = stages.find((s) => s.id === lead.stage_id) || null
    if (currentStage?.key === 'site_visit_scheduled') {
      const forwardStage =
        stages.find((s) => s.key === 'proposal') ||
        stages.find((s) => s.key === 'negotiation') ||
        stages.find((s) => s.key === 'followup') ||
        currentStage
      setPendingStageChange({
        fromStage: currentStage,
        toStage: forwardStage,
      })
    } else {
      const meetingDoneStage = stages.find((s) => s.key === 'meeting_done')
      if (!meetingDoneStage) return
      setPendingStageChange({
        fromStage: currentStage,
        toStage: meetingDoneStage,
      })
    }
  }

  async function handleConfirmStageChange(payload: StageChangePayload) {
    if (!pendingStageChange) return

    const { fromStage, toStage } = pendingStageChange
    const effectiveStageId = payload.targetStageId
    const effectiveStage = stages.find((s) => s.id === effectiveStageId) || toStage

    // Close modal immediately so UI is instantaneous and responsive
    setPendingStageChange(null)

    setLead((prev) => ({
      ...prev,
      stage_id: effectiveStageId,
      stage: effectiveStage || prev.stage,
      meeting_date: payload.meetingDate || prev.meeting_date,
      meeting_time: payload.meetingTime || prev.meeting_time,
      form_data: payload.lostReason ? { ...(prev.form_data || {}), lost_reason: payload.lostReason } : prev.form_data,
    }))

    logActivity('STAGE_CHANGE', {
      from_stage: fromStage?.label || '—',
      to_stage: effectiveStage.label || '—',
      outcome: payload.outcome || null,
      note: payload.note || null,
      lost_reason: payload.lostReason || null,
    })

    const leadUpdate: Record<string, any> = { stage_id: effectiveStageId }
    if (payload.meetingDate) {
      leadUpdate.meeting_date = payload.meetingDate
      leadUpdate.meeting_time = payload.meetingTime || null
    }
    if (payload.lostReason) {
      // Store in form_data JSONB to prevent column does not exist DB error
      leadUpdate.form_data = {
        ...(lead.form_data || {}),
        lost_reason: payload.lostReason,
      }
    }

    const updates: any[] = [
      supabase.from('leads').update(leadUpdate).eq('id', lead.id),
      supabase.from('lead_stage_history').insert({
        lead_id: lead.id,
        from_stage_id: fromStage?.id || lead.stage_id,
        to_stage_id: effectiveStageId,
        changed_by: profile.id,
      }),
    ]

    // Save note to lead_notes table so it is NEVER lost, and optimistically add to notes state!
    let noteBodyToInsert: string | null = null
    if (payload.note && payload.note.trim()) {
      noteBodyToInsert = payload.note.trim()
    } else if (payload.lostReason) {
      noteBodyToInsert = `Marked as Lost. Reason: ${payload.lostReason}`
    }

    if (noteBodyToInsert) {
      const tempNoteId = crypto.randomUUID()
      const optimisticNote: LeadNote = {
        id: tempNoteId,
        lead_id: lead.id,
        author_id: profile.id,
        author: profile,
        body: noteBodyToInsert,
        created_at: new Date().toISOString(),
      }
      setNotes((prev) => [optimisticNote, ...prev])

      updates.push(
        supabase.from('lead_notes').insert({
          lead_id: lead.id,
          author_id: profile.id,
          body: noteBodyToInsert,
        })
      )
    }

    // Create follow-up record if scheduled, and optimistically add to followups state!
    if (payload.followupDate) {
      const followupText =
        payload.followupNote?.trim() ||
        (payload.outcome ? `Follow-up after ${payload.outcome}` : 'Scheduled follow-up')
      const optimisticFollowup: LeadFollowup = {
        id: crypto.randomUUID(),
        lead_id: lead.id,
        agent_id: lead.assigned_agent_id || profile.id,
        agent: profile,
        scheduled_at: payload.followupDate,
        note: followupText,
        is_completed: false,
        reminder_sent: false,
        created_at: new Date().toISOString(),
      }
      setFollowups((prev) => [optimisticFollowup, ...prev])

      updates.push(
        supabase.from('lead_followups').insert({
          lead_id: lead.id,
          agent_id: lead.assigned_agent_id || profile.id,
          scheduled_at: payload.followupDate,
          note: followupText,
          is_completed: false,
        })
      )
    }

    if (['won', 'lost'].includes(effectiveStage.key)) {
      setFollowups((prev) =>
        prev.map((f) => (!f.is_completed ? { ...f, is_completed: true, completed_at: new Date().toISOString() } : f))
      )
      updates.push(
        supabase
          .from('lead_followups')
          .update({ is_completed: true, completed_at: new Date().toISOString() })
          .eq('lead_id', lead.id)
          .eq('is_completed', false)
      )
    }

    await Promise.all(updates)
    router.refresh()
  }

  // Handle Agent change with immediate UI feedback and duplicate guard
  async function handleAgentChange(newAgentId: string) {
    // Guard against redundant/repeated triggers for the same agent
    if (newAgentId === (lead.assigned_agent_id || '')) return

    const targetAgent = agents.find((a) => a.id === newAgentId)
    setLead((prev) => ({
      ...prev,
      assigned_agent_id: newAgentId || null,
      assigned_agent: targetAgent || null,
    }))

    logActivity('ASSIGNED', { agent_name: targetAgent?.name || 'Unassigned' })
    await supabase.from('leads').update({ assigned_agent_id: newAgentId || null }).eq('id', lead.id)
  }

  // Save Lead Contact Details (Edit Lead)
  async function handleSaveLeadDetails(e: React.FormEvent) {
    e.preventDefault()
    if (!editForm.name.trim()) return

    setSavingLead(true)
    const resolvedCity =
      editForm.cityMode === 'CUSTOM'
        ? editForm.customCity.trim() || null
        : editForm.city.trim() || null

    const updatedFields = {
      name: editForm.name.trim(),
      phone: editForm.phone.trim() || null,
      email: editForm.email.trim() || null,
      city: resolvedCity,
      client_category: editForm.client_category || null,
      budget_tier: editForm.budget_tier || null,
      meeting_date: editForm.meeting_date || null,
      meeting_time: editForm.meeting_time.trim() || null,
      potential_value: editForm.potential_value ? parseFloat(editForm.potential_value) : null,
      property_type: editForm.property_type || null,
    }

    // Instant local update
    setLead((prev) => ({ ...prev, ...updatedFields }))
    setIsEditingLead(false)

    logActivity('LEAD_UPDATED', { fields: Object.keys(updatedFields) })
    await supabase.from('leads').update(updatedFields).eq('id', lead.id)
    setSavingLead(false)
  }

  // Save Property & Property Type Details
  async function handleSavePropertyDetails(e: React.FormEvent) {
    e.preventDefault()
    setSavingProperty(true)

    let resolvedPropertyId: string | null = null
    let resolvedInterest: string | null = null
    let resolvedPropertyObj: any = null

    if (propertyForm.propertyMode === 'DB' && propertyForm.property_id) {
      resolvedPropertyId = propertyForm.property_id
      const matched = projects.find((p) => p.id === propertyForm.property_id)
      resolvedInterest = matched ? matched.name_en : null
      resolvedPropertyObj = matched ? { id: matched.id, name_en: matched.name_en, name_ar: matched.name_ar } : null
    } else if (propertyForm.propertyMode === 'CUSTOM' && propertyForm.customProperty.trim()) {
      resolvedPropertyId = null
      resolvedInterest = propertyForm.customProperty.trim()
      resolvedPropertyObj = null
    }

    const updatedFields = {
      property_id: resolvedPropertyId,
      interest: resolvedInterest,
      property_type: propertyForm.property_type || null,
    }

    setLead((prev) => ({
      ...prev,
      ...updatedFields,
      property: resolvedPropertyObj,
    }))

    setIsEditingPropertyModal(false)

    logActivity('PROPERTY_UPDATED', {
      property: resolvedInterest || 'General Inquiry',
      property_type: propertyForm.property_type || 'None',
    })

    await supabase.from('leads').update(updatedFields).eq('id', lead.id)
    setSavingProperty(false)
  }

  // Add Note with instant UI feedback
  async function handleAddNote(e: React.FormEvent) {
    e.preventDefault()
    if (!newNote.trim()) return

    const noteBody = newNote.trim()
    setNewNote('')

    const optimisticNote: LeadNote = {
      id: crypto.randomUUID(),
      lead_id: lead.id,
      author_id: profile.id,
      body: noteBody,
      created_at: new Date().toISOString(),
      author: profile,
    }
    setNotes((prev) => [optimisticNote, ...prev])
    logActivity('NOTE_ADDED', { snippet: noteBody.slice(0, 50) })

    const { data } = await supabase
      .from('lead_notes')
      .insert({
        lead_id: lead.id,
        author_id: profile.id,
        body: noteBody,
      })
      .select('*, author:profiles(id, name, email)')
      .single()

    if (data) {
      setNotes((prev) => [data, ...prev.filter((n) => n.id !== optimisticNote.id)])
    }
  }

  // Edit Note
  async function handleSaveEditedNote(noteId: string) {
    if (!editNoteBody.trim()) return

    setNotes((prev) =>
      prev.map((n) => (n.id === noteId ? { ...n, body: editNoteBody.trim() } : n))
    )
    setEditingNoteId(null)
    logActivity('NOTE_UPDATED', { snippet: editNoteBody.slice(0, 50) })

    await supabase.from('lead_notes').update({ body: editNoteBody.trim() }).eq('id', noteId)
  }

  // Delete Note
  async function executeDeleteNote() {
    if (!noteIdToDelete) return
    const id = noteIdToDelete
    setNotes((prev) => prev.filter((n) => n.id !== id))
    setNoteIdToDelete(null)
    logActivity('NOTE_DELETED')

    await supabase.from('lead_notes').delete().eq('id', id)
  }

  // Save / Schedule Followup
  async function handleSaveFollowup(e: React.FormEvent) {
    e.preventDefault()
    if (!followupDate) return

    if (followupConflict && !allowFollowupConflictOverlap) {
      setFollowupFormError(`⚠️ Schedule Conflict: You already have a commitment around ${followupConflict.formatted_time} with "${followupConflict.lead_name}". Check "Schedule anyway" below to proceed.`)
      return
    }

    setSavingFollowup(true)
    setFollowupFormError(null)
    const isoDate = new Date(followupDate).toISOString()

    if (editingFollowupId) {
      // Edit existing
      setFollowups((prev) =>
        prev.map((f) =>
          f.id === editingFollowupId
            ? { ...f, scheduled_at: isoDate, note: followupNote.trim() || null }
            : f
        )
      )
      setShowFollowupForm(false)
      setEditingFollowupId(null)
      logActivity('FOLLOWUP_UPDATED', { date: followupDate })

      await supabase
        .from('lead_followups')
        .update({ scheduled_at: isoDate, note: followupNote.trim() || null })
        .eq('id', editingFollowupId)
    } else {
      // Create new
      const optimisticFollowup: LeadFollowup = {
        id: crypto.randomUUID(),
        lead_id: lead.id,
        agent_id: profile.id,
        scheduled_at: isoDate,
        note: followupNote.trim() || null,
        is_completed: false,
        reminder_sent: false,
        created_at: new Date().toISOString(),
        agent: profile,
      }
      setFollowups((prev) => [optimisticFollowup, ...prev])
      setShowFollowupForm(false)
      logActivity('FOLLOWUP_SCHEDULED', { date: followupDate })

      const { data } = await supabase
        .from('lead_followups')
        .insert({
          lead_id: lead.id,
          agent_id: profile.id,
          scheduled_at: isoDate,
          note: followupNote.trim() || null,
          is_completed: false,
        })
        .select('*, agent:profiles(id, name, email)')
        .single()

      if (data) {
        setFollowups((prev) => [data, ...prev.filter((f) => f.id !== optimisticFollowup.id)])
      }
    }

    setFollowupDate('')
    setFollowupNote('')
    setSavingFollowup(false)
  }

  // Toggle complete followup
  async function handleToggleFollowup(followupId: string, currentStatus: boolean) {
    if (!currentStatus) {
      // Completing an uncompleted follow-up: Intercept with Outcome & Next Step modal
      const target = followups.find((f) => f.id === followupId)
      if (target) {
        setCompletingFollowup(target)
        return
      }
    }

    // Reopening an already completed follow-up
    const nextStatus = false
    setFollowups((prev) =>
      prev.map((f) =>
        f.id === followupId
          ? { ...f, is_completed: nextStatus, completed_at: null }
          : f
      )
    )

    logActivity('FOLLOWUP_UPDATED', { reopened: true })

    await supabase
      .from('lead_followups')
      .update({
        is_completed: nextStatus,
        completed_at: null,
      })
      .eq('id', followupId)
  }

  // Handle follow-up outcome completion modal submission
  async function handleSaveFollowupCompletion(payload: FollowupCompletionData) {
    const nowIso = new Date().toISOString()

    // 1. Mark target follow-up as completed
    setFollowups((prev) =>
      prev.map((f) =>
        f.id === payload.followupId
          ? { ...f, is_completed: true, completed_at: nowIso }
          : f
      )
    )

    await supabase
      .from('lead_followups')
      .update({
        is_completed: true,
        completed_at: nowIso,
      })
      .eq('id', payload.followupId)

    // 2. Insert outcome note into lead_notes
    if (payload.outcomeNote) {
      const optimisticNote: LeadNote = {
        id: crypto.randomUUID(),
        lead_id: lead.id,
        author_id: profile.id,
        body: `🏁 Follow-up Completed: ${payload.outcomeNote}`,
        created_at: nowIso,
        author: profile,
      }
      setNotes((prev) => [optimisticNote, ...prev])

      const { data: createdNote } = await supabase
        .from('lead_notes')
        .insert({
          lead_id: lead.id,
          author_id: profile.id,
          body: `🏁 Follow-up Completed: ${payload.outcomeNote}`,
        })
        .select('*, author:profiles(id, name, email)')
        .single()

      if (createdNote) {
        setNotes((prev) => [createdNote, ...prev.filter((n) => n.id !== optimisticNote.id)])
      }
    }

    // 3. Log FOLLOWUP_COMPLETED activity
    logActivity('FOLLOWUP_COMPLETED', {
      outcome: payload.outcomeNote,
      next_step: payload.nextStepType,
    })

    // 4. Update stage if changed
    if (payload.targetStageId && payload.targetStageId !== lead.stage_id) {
      const oldStage = stages.find((s) => s.id === lead.stage_id) || null
      const newStage = stages.find((s) => s.id === payload.targetStageId)
      await executeDirectStageChange(payload.targetStageId, oldStage, newStage)
    }

    // 5. Handle Next Step actions
    if (payload.nextStepType === 'FOLLOWUP' && payload.nextFollowupDate) {
      const optimisticNewFollowup: LeadFollowup = {
        id: crypto.randomUUID(),
        lead_id: lead.id,
        agent_id: profile.id,
        scheduled_at: payload.nextFollowupDate,
        note: payload.nextFollowupNote || 'Scheduled follow-up',
        is_completed: false,
        reminder_sent: false,
        created_at: nowIso,
        agent: profile,
      }
      setFollowups((prev) => [optimisticNewFollowup, ...prev])
      logActivity('FOLLOWUP_SCHEDULED', { date: payload.nextFollowupDate, note: payload.nextFollowupNote })

      const { data: newFuData } = await supabase
        .from('lead_followups')
        .insert({
          lead_id: lead.id,
          agent_id: profile.id,
          scheduled_at: payload.nextFollowupDate,
          note: payload.nextFollowupNote || 'Scheduled follow-up',
          is_completed: false,
        })
        .select('*, agent:profiles(id, name, email)')
        .single()

      if (newFuData) {
        setFollowups((prev) => [newFuData, ...prev.filter((f) => f.id !== optimisticNewFollowup.id)])
      }
    } else if (payload.nextStepType === 'MEETING') {
      const leadUpdates: Record<string, any> = {
        meeting_date: payload.meetingDate || null,
        meeting_time: payload.meetingTime || null,
      }
      setLead((prev) => ({ ...prev, ...leadUpdates }))
      await supabase.from('leads').update(leadUpdates).eq('id', lead.id)

      logActivity('MEETING_SCHEDULED', {
        date: payload.meetingDate,
        time: payload.meetingTime,
        location: payload.meetingLocation,
        note: payload.meetingNote,
      })

      if (payload.meetingDate) {
        const meetingIso = new Date(`${payload.meetingDate}T${payload.meetingTime || '15:00'}:00`).toISOString()
        const optimisticMeetingFu: LeadFollowup = {
          id: crypto.randomUUID(),
          lead_id: lead.id,
          agent_id: profile.id,
          scheduled_at: meetingIso,
          note: `🤝 ${payload.meetingLocation || 'Meeting'}: ${payload.meetingNote || 'Client presentation'}`,
          is_completed: false,
          reminder_sent: false,
          created_at: nowIso,
          agent: profile,
        }
        setFollowups((prev) => [optimisticMeetingFu, ...prev])

        const { data: meetingFuData } = await supabase
          .from('lead_followups')
          .insert({
            lead_id: lead.id,
            agent_id: profile.id,
            scheduled_at: meetingIso,
            note: `🤝 ${payload.meetingLocation || 'Meeting'}: ${payload.meetingNote || 'Client presentation'}`,
            is_completed: false,
          })
          .select('*, agent:profiles(id, name, email)')
          .single()

        if (meetingFuData) {
          setFollowups((prev) => [meetingFuData, ...prev.filter((f) => f.id !== optimisticMeetingFu.id)])
        }
      }
    } else if (payload.nextStepType === 'LOST') {
      if (payload.lostReason) {
        const lostNote: LeadNote = {
          id: crypto.randomUUID(),
          lead_id: lead.id,
          author_id: profile.id,
          body: `❌ Reason for Lost: ${payload.lostReason}`,
          created_at: nowIso,
          author: profile,
        }
        setNotes((prev) => [lostNote, ...prev])

        await supabase.from('lead_notes').insert({
          lead_id: lead.id,
          author_id: profile.id,
          body: `❌ Reason for Lost: ${payload.lostReason}`,
        })
      }
    }

    setCompletingFollowup(null)
  }

  // Delete Follow-up
  async function executeDeleteFollowup() {
    if (!followupIdToDelete) return
    const id = followupIdToDelete
    setFollowups((prev) => prev.filter((f) => f.id !== id))
    setFollowupIdToDelete(null)
    logActivity('FOLLOWUP_DELETED')

    await supabase.from('lead_followups').delete().eq('id', id)
  }

  // Delete Lead
  async function executeDeleteLead() {
    setIsDeleting(true)
    const res = await fetch('/api/leads/delete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ leadId: lead.id }),
    })

    if (res.ok) {
      router.push('/leads')
    } else {
      alert('Failed to delete lead')
      setIsDeleting(false)
      setShowDeleteLeadModal(false)
    }
  }

  return (
    <div>
      {/* Page Header */}
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <Link
            href="/leads"
            className="btn btn-outline btn-icon"
            style={{ borderRadius: '50%', color: '#0F172A' }}
          >
            <ArrowLeft size={16} />
          </Link>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <h1 className="text-page-title" style={{ fontSize: 20 }}>{lead.name || 'Unnamed Lead'}</h1>
              {lead.source === 'AI_AGENT' ? (
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                    padding: '3px 10px',
                    borderRadius: '9999px',
                    fontSize: '11.5px',
                    fontWeight: 800,
                    backgroundColor: '#FEF3C7',
                    color: '#92400E',
                    border: '1px solid #FCD34D',
                    boxShadow: '0 1px 3px rgba(245, 158, 11, 0.2)',
                  }}
                >
                  <Sparkles size={12} style={{ color: '#D97706' }} />
                  <span>AI Agent</span>
                </span>
              ) : (
                <span className="badge badge-source">{lead.source}</span>
              )}

              {/* AI Qualification Score */}
              {typeof lead.ai_qualification_score === 'number' && lead.ai_qualification_score > 0 && (
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 3,
                    padding: '3px 9px',
                    borderRadius: '9999px',
                    fontSize: '11px',
                    fontWeight: 800,
                    backgroundColor: lead.ai_qualification_score >= 80 ? '#FEF2F2' : '#F0FDF4',
                    color: lead.ai_qualification_score >= 80 ? '#DC2626' : '#15803D',
                    border: `1px solid ${lead.ai_qualification_score >= 80 ? '#FECACA' : '#BBF7D0'}`,
                  }}
                  title={`AI Qualification Score: ${lead.ai_qualification_score}/100`}
                >
                  <span>{lead.ai_qualification_score >= 80 ? '🔥' : '🎯'}</span>
                  <span>{lead.ai_qualification_score}% {lead.ai_qualification_score >= 80 ? 'High Intent' : 'Score'}</span>
                </span>
              )}

              {/* AI Buyer Intent Pill */}
              {lead.ai_buyer_intent && (
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 3,
                    padding: '3px 8px',
                    borderRadius: '6px',
                    fontSize: '11px',
                    fontWeight: 700,
                    backgroundColor: '#EEF2FF',
                    color: '#4338CA',
                    border: '1px solid #C7D2FE',
                    textTransform: 'uppercase',
                    letterSpacing: '0.03em',
                  }}
                >
                  🏷️ {lead.ai_buyer_intent.replace('_', ' ')}
                </span>
              )}
            </div>
            <p className="text-meta" style={{ marginTop: 2 }}>
              Created on {formatDate(lead.created_at)} ({formatExactTime(lead.created_at)})
            </p>
          </div>
        </div>

        {/* Action Controls & Delete Lead */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          {/* Stage Selector */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ fontSize: 12, color: '#64748B', fontWeight: 600 }}>Stage:</span>
            <select
              value={lead.stage_id}
              onChange={(e) => handleStageChange(e.target.value)}
              className="form-select"
              style={{ width: 'auto', fontSize: 12.5, padding: '5px 10px' }}
            >
              {stages.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>

          {/* Agent Selector / Display */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ fontSize: 12, color: '#64748B', fontWeight: 600 }}>Assigned Agent:</span>
            {isLeadManager ? (
              <select
                value={lead.assigned_agent_id || ''}
                onChange={(e) => handleAgentChange(e.target.value)}
                className="form-select"
                style={{ width: 'auto', fontSize: 12.5, padding: '5px 10px', height: 32 }}
              >
                <option value="">⚡ Unassigned / Pool</option>
                {agents.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            ) : (
              <span className="badge badge-secondary" style={{ fontSize: 12, fontWeight: 700, backgroundColor: '#EFF6FF', color: '#1E40AF', border: '1px solid #BFDBFE' }}>
                {lead.assigned_agent?.name || agents.find((a) => a.id === lead.assigned_agent_id)?.name || 'Unassigned'}
              </span>
            )}
          </div>

          {/* Delete Lead Button */}
          {isAdmin && (
            <button
              onClick={() => setShowDeleteLeadModal(true)}
              disabled={isDeleting}
              className="btn btn-danger btn-sm"
              title="Delete Lead"
            >
              <Trash2 size={14} />
              <span>Delete Lead</span>
            </button>
          )}
        </div>
      </div>

      <div className="page-body">
        {/* Layout Grid */}
        <div className="lead-detail-grid">
          {/* Left Column: Lead Info */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            
            {/* Assigned Sales Agent Card */}
            <div className="card" style={{ padding: '16px 20px', borderLeft: '4px solid #0284C7' }}>
              <div className="flex items-center justify-between" style={{ marginBottom: 12, borderBottom: '1px solid #F1F5F9', paddingBottom: 8 }}>
                <h3 className="text-section-header" style={{ display: 'flex', alignItems: 'center', gap: 6, margin: 0 }}>
                  <UserCheck size={16} style={{ color: '#0284C7' }} />
                  <span>Assigned Sales Agent</span>
                </h3>
                {isLeadManager && (
                  <span style={{ fontSize: 11, color: '#64748B', fontWeight: 500 }}>
                    {lead.assigned_agent_id ? 'Re-assignable' : 'Unassigned'}
                  </span>
                )}
              </div>

              {(() => {
                const assignedAgentObj = lead.assigned_agent || agents.find((a) => a.id === lead.assigned_agent_id)
                if (assignedAgentObj) {
                  return (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <div style={{
                          width: 40,
                          height: 40,
                          borderRadius: '50%',
                          backgroundColor: '#1E3A8A',
                          color: '#FFFFFF',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontWeight: 800,
                          fontSize: 14,
                          flexShrink: 0,
                          boxShadow: '0 2px 6px rgba(30, 58, 138, 0.2)',
                        }}>
                          {assignedAgentObj.name ? assignedAgentObj.name.substring(0, 2).toUpperCase() : 'AG'}
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontWeight: 700, color: '#0F172A', fontSize: 14, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {assignedAgentObj.name}
                          </div>
                          {assignedAgentObj.email && (
                            <div style={{ fontSize: 12, color: '#64748B', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              {assignedAgentObj.email}
                            </div>
                          )}
                        </div>
                      </div>

                      {isLeadManager && (
                        <div style={{ marginTop: 4 }}>
                          <label style={{ fontSize: 11, fontWeight: 600, color: '#64748B', marginBottom: 4, display: 'block' }}>Change Assigned Agent:</label>
                          <select
                            value={lead.assigned_agent_id || ''}
                            onChange={(e) => handleAgentChange(e.target.value)}
                            className="form-select"
                            style={{ width: '100%', fontSize: 12, height: 32 }}
                          >
                            <option value="">Remove Assignment (Unassign)</option>
                            {agents.map((a) => (
                              <option key={a.id} value={a.id}>
                                {a.name}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}
                    </div>
                  )
                }

                return (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div style={{ color: '#D97706', fontSize: 13, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6, backgroundColor: '#FFFBEB', padding: '8px 12px', borderRadius: 6, border: '1px solid #FDE68A' }}>
                      <span>⚠️ Unassigned Lead</span>
                    </div>
                    {isLeadManager ? (
                      <div>
                        <label style={{ fontSize: 11, fontWeight: 600, color: '#64748B', marginBottom: 4, display: 'block' }}>Assign Sales Agent:</label>
                        <select
                          value=""
                          onChange={(e) => handleAgentChange(e.target.value)}
                          className="form-select"
                          style={{ width: '100%', fontSize: 12, height: 32 }}
                        >
                          <option value="">Select Agent to Assign...</option>
                          {agents.map((a) => (
                            <option key={a.id} value={a.id}>
                              {a.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    ) : (
                      <div style={{ fontSize: 12, color: '#94A3B8' }}>
                        No sales agent has been assigned to this lead yet.
                      </div>
                    )}
                  </div>
                )
              })()}
            </div>

            {/* Contact Details Card */}
            <div className="card">
              <div className="flex items-center justify-between" style={{ marginBottom: 12, borderBottom: '1px solid #F1F5F9', paddingBottom: 8 }}>
                <h3 className="text-section-header">Contact &amp; Profile</h3>
                <button
                  onClick={() => {
                    const isPredefined = lead.city
                      ? PREDEFINED_CITIES.some((c) => c.value.toLowerCase() === lead.city?.toLowerCase())
                      : true
                    const matchedCity = isPredefined && lead.city
                      ? PREDEFINED_CITIES.find((c) => c.value.toLowerCase() === lead.city?.toLowerCase())?.value || lead.city
                      : ''

                    setEditForm({
                      name: lead.name || '',
                      phone: lead.phone || '',
                      email: lead.email || '',
                      cityMode: isPredefined ? 'PREDEFINED' : 'CUSTOM',
                      city: isPredefined ? matchedCity : 'CUSTOM',
                      customCity: isPredefined ? '' : (lead.city || ''),
                      client_category: lead.client_category || '',
                      budget_tier: lead.budget_tier || '',
                      meeting_date: lead.meeting_date || '',
                      meeting_time: lead.meeting_time || '',
                      potential_value: lead.potential_value ? String(lead.potential_value) : '',
                      property_type: lead.property_type || '',
                    })
                    setIsEditingLead(true)
                  }}
                  className="btn btn-ghost btn-sm"
                  style={{ color: 'var(--accent)', padding: '2px 6px' }}
                >
                  <Edit2 size={13} />
                  <span>Edit</span>
                </button>
              </div>

              <div className="lead-info-compact-grid">
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                  <Phone size={16} style={{ color: '#3B82F6', marginTop: 2, flexShrink: 0 }} />
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div className="text-label" style={{ fontSize: 11 }}>PHONE</div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginTop: 2 }}>
                      <span style={{ color: '#0F172A', fontWeight: 600, fontSize: 13.5, wordBreak: 'break-word' }}>
                        {lead.phone || '—'}
                      </span>
                      {lead.phone && (
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <a
                            href={`tel:${lead.phone}`}
                            className="btn btn-ghost btn-sm"
                            style={{
                              padding: '2px 6px',
                              fontSize: '11px',
                              color: '#2563EB',
                              backgroundColor: '#EFF6FF',
                              borderRadius: '4px',
                              textDecoration: 'none',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '3px',
                            }}
                            title="Call client phone"
                          >
                            <Phone size={11} />
                            <span>Call</span>
                          </a>
                          <a
                            href={`https://api.whatsapp.com/send?phone=${(lead.phone || '').replace(/[^0-9]/g, '')}&text=${encodeURIComponent(
                              `Hello ${lead.name || 'there'}, this is ${profile?.name || 'Asaheeb Real Estate'} from Asaheeb Real Estate. I noticed you were inquiring about ${lead.property?.name_en || lead.interest || 'our project'}${lead.ai_preferred_unit ? ` regarding ${lead.ai_preferred_unit}` : ''}. How can I assist you today?`
                            )}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn btn-ghost btn-sm"
                            style={{
                              padding: '2px 6px',
                              fontSize: '11px',
                              color: '#15803D',
                              backgroundColor: '#DCFCE7',
                              borderRadius: '4px',
                              textDecoration: 'none',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '3px',
                              fontWeight: 700,
                            }}
                            title="Open WhatsApp chat with prefilled property details"
                          >
                            <MessageCircle size={11} />
                            <span>WhatsApp</span>
                          </a>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                  <Mail size={16} style={{ color: '#8B5CF6', marginTop: 2, flexShrink: 0 }} />
                  <div style={{ minWidth: 0 }}>
                    <div className="text-label" style={{ fontSize: 11 }}>EMAIL</div>
                    <div style={{ color: '#0F172A', fontWeight: 600, fontSize: 13.5, wordBreak: 'break-word' }}>
                      {lead.email || '—'}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                  <MapPin size={16} style={{ color: '#F59E0B', marginTop: 2, flexShrink: 0 }} />
                  <div style={{ minWidth: 0 }}>
                    <div className="text-label" style={{ fontSize: 11 }}>CITY / REGION</div>
                    <div style={{ color: '#0F172A', fontWeight: 600, fontSize: 13.5, wordBreak: 'break-word' }}>
                      {lead.city || '—'}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                  <Tag size={16} style={{ color: '#6366F1', marginTop: 2, flexShrink: 0 }} />
                  <div style={{ minWidth: 0 }}>
                    <div className="text-label" style={{ fontSize: 11 }}>CLIENT CATEGORY</div>
                    {lead.client_category ? (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 2 }}>
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                            padding: '3px 8px',
                            borderRadius: '6px',
                            fontSize: '12px',
                            fontWeight: 700,
                            backgroundColor: lead.client_category === 'VIP' ? '#FEF3C7' : '#EEF2FF',
                            color: lead.client_category === 'VIP' ? '#B45309' : '#4338CA',
                            border: lead.client_category === 'VIP' ? '1px solid #FCD34D' : '1px solid #C7D2FE',
                          }}
                        >
                          {lead.client_category === 'VIP' ? '👑 VIP' : `🏷️ ${lead.client_category}`}
                        </span>
                      </div>
                    ) : (
                      <div style={{ color: '#94A3B8', fontSize: 13 }}>Not categorized</div>
                    )}
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, gridColumn: '1 / -1' }}>
                  <SaudiRiyalIcon size={16} style={{ color: '#10B981', marginTop: 2, flexShrink: 0 }} />
                  <div style={{ minWidth: 0 }}>
                    <div className="text-label" style={{ fontSize: 11 }}>BUDGET &amp; VALUE</div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginTop: 2 }}>
                      {lead.budget_tier && (
                        <span
                          style={{
                            padding: '2px 8px',
                            borderRadius: '4px',
                            fontSize: '11.5px',
                            fontWeight: 700,
                            backgroundColor: '#ECFDF5',
                            color: '#047857',
                            border: '1px solid #A7F3D0',
                          }}
                        >
                          {lead.budget_tier}
                        </span>
                      )}
                      <span style={{ color: '#10B981', fontWeight: 700, fontSize: 14 }}>
                        {formatCurrency(lead.potential_value)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* EOI Qualification & Priority Info */}
                {(lead.is_priority || (lead.submission_count ?? 1) > 1 || lead.investment_purpose || lead.planning_timeline) && (
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, gridColumn: '1 / -1' }}>
                    <Sparkles size={16} style={{ color: '#DC2626', marginTop: 2, flexShrink: 0 }} />
                    <div style={{ minWidth: 0 }}>
                      <div className="text-label" style={{ fontSize: 11 }}>PRIORITY &amp; EOI QUALIFICATION</div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginTop: 4 }}>
                        {(lead.is_priority || (lead.submission_count ?? 1) > 1) && (
                          <span
                            style={{
                              padding: '2px 8px',
                              borderRadius: '4px',
                              fontSize: '11.5px',
                              fontWeight: 800,
                              backgroundColor: '#FEF2F2',
                              color: '#DC2626',
                              border: '1px solid #FECACA',
                            }}
                          >
                            🔥 High Priority{(lead.submission_count ?? 1) > 1 ? ` (${lead.submission_count}x Actions)` : ''}
                          </span>
                        )}
                        {lead.investment_purpose && (
                          <span
                            style={{
                              padding: '2px 8px',
                              borderRadius: '4px',
                              fontSize: '11.5px',
                              fontWeight: 700,
                              backgroundColor: '#EEF2FF',
                              color: '#4338CA',
                              border: '1px solid #C7D2FE',
                            }}
                          >
                            Purpose: {lead.investment_purpose}
                          </span>
                        )}
                        {lead.planning_timeline && (
                          <span
                            style={{
                              padding: '2px 8px',
                              borderRadius: '4px',
                              fontSize: '11.5px',
                              fontWeight: 700,
                              backgroundColor: '#F0FDF4',
                              color: '#15803D',
                              border: '1px solid #BBF7D0',
                            }}
                          >
                            ⏱ Timeline: {lead.planning_timeline}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* Scheduled Meeting Info */}
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, gridColumn: '1 / -1' }}>
                  <Calendar size={16} style={{ color: '#2563EB', marginTop: 2, flexShrink: 0 }} />
                  <div style={{ width: '100%' }}>
                    {(() => {
                      const currentStageKey = stages.find((s) => s.id === lead.stage_id)?.key || lead.stage?.key || ''
                      const isSiteVisit = currentStageKey === 'site_visit_scheduled'
                      const isMeetingDone = ['meeting_done', 'proposal', 'negotiation', 'token_paid', 'won', 'lost'].includes(currentStageKey) && !isSiteVisit
                      const labelText = isSiteVisit ? 'SCHEDULED SITE VISIT' : 'SCHEDULED MEETING'

                      return (
                        <>
                          <div className="text-label" style={{ fontSize: 11 }}>{labelText}</div>
                          {lead.meeting_date ? (
                            <div
                              style={{
                                marginTop: 4,
                                padding: '8px 12px',
                                backgroundColor: isMeetingDone ? '#ECFDF5' : '#EFF6FF',
                                border: `1px solid ${isMeetingDone ? '#A7F3D0' : '#BFDBFE'}`,
                                borderRadius: '6px',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                flexWrap: 'wrap',
                                gap: 8,
                                fontSize: '12.5px',
                                color: isMeetingDone ? '#065F46' : '#1E40AF',
                                fontWeight: 600,
                              }}
                            >
                              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                <span>📅 {formatDate(lead.meeting_date)}</span>
                                {lead.meeting_time && <span>⏰ {lead.meeting_time}</span>}
                                {isMeetingDone && (
                                  <span style={{ fontSize: 10.5, fontWeight: 700, backgroundColor: '#DCFCE7', color: '#15803D', padding: '2px 8px', borderRadius: 4, border: '1px solid #BBF7D0' }}>
                                    ✓ Meeting Completed
                                  </span>
                                )}
                              </div>

                              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                {!isMeetingDone && (
                                  <button
                                    type="button"
                                    onClick={handleMarkMeetingOrVisitDone}
                                    className="btn btn-sm"
                                    style={{
                                      backgroundColor: '#16A34A',
                                      color: '#FFFFFF',
                                      padding: '3px 10px',
                                      fontSize: '11px',
                                      fontWeight: 700,
                                      borderRadius: '6px',
                                      border: 'none',
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: 4,
                                      cursor: 'pointer',
                                      boxShadow: '0 1px 3px rgba(22, 163, 74, 0.3)',
                                    }}
                                    title={isSiteVisit ? 'Mark site visit completed and advance forward' : 'Mark meeting done and schedule next steps'}
                                  >
                                    <CheckCircle size={12} />
                                    <span>{isSiteVisit ? 'Mark Visit Done' : 'Mark Meeting Done'}</span>
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={async () => {
                                    if (!confirm(`Are you sure you want to remove this scheduled ${isSiteVisit ? 'site visit' : 'meeting'}?`)) return
                                    setLead((prev) => ({ ...prev, meeting_date: null, meeting_time: null }))
                                    logActivity('MEETING_REMOVED', {
                                      previous_date: lead.meeting_date,
                                      previous_time: lead.meeting_time,
                                    })
                                    await supabase
                                      .from('leads')
                                      .update({ meeting_date: null, meeting_time: null })
                                      .eq('id', lead.id)
                                  }}
                                  className="btn btn-sm"
                                  style={{
                                    backgroundColor: '#FEE2E2',
                                    color: '#DC2626',
                                    padding: '3px 8px',
                                    fontSize: '11px',
                                    fontWeight: 600,
                                    borderRadius: '6px',
                                    border: '1px solid #FECACA',
                                    cursor: 'pointer',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: 4,
                                  }}
                                  title={`Remove or cancel this scheduled ${isSiteVisit ? 'site visit' : 'meeting'}`}
                                >
                                  <X size={12} />
                                  <span>Remove</span>
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div style={{ color: '#94A3B8', fontSize: 13, marginTop: 2 }}>
                              No {isSiteVisit ? 'site visit' : 'meeting'} scheduled
                            </div>
                          )}
                        </>
                      )
                    })()}
                  </div>
                </div>
              </div>
            </div>

            {/* Property & Attribution Card */}
            <div className="card">
              <div className="flex items-center justify-between" style={{ marginBottom: 12, borderBottom: '1px solid #F1F5F9', paddingBottom: 8 }}>
                <h3 className="text-section-header">
                  Property &amp; Source
                </h3>
                <button
                  onClick={handleOpenPropertyEdit}
                  className="btn btn-ghost btn-sm"
                  style={{ color: 'var(--accent)', padding: '2px 6px' }}
                >
                  <Edit2 size={13} />
                  <span>Edit</span>
                </button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                  <Building size={16} style={{ color: '#D97706', marginTop: '2px' }} />
                  <div>
                    <div className="text-label" style={{ fontSize: 11 }}>PROJECT / PROPERTY</div>
                    <div style={{ color: '#0F172A', fontWeight: 600, fontSize: 13.5, display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <span>{lead.property ? lead.property.name_en : (lead.interest || 'General Inquiry')}</span>
                      {(lead.property_id || lead.property?.id) && (
                        <a
                          href={`${WEBSITE_URL}/projects/${lead.property_id || lead.property?.id}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn btn-ghost btn-sm"
                          style={{
                            fontSize: '11px',
                            color: '#2563EB',
                            padding: '1px 6px',
                            height: '22px',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            backgroundColor: '#EFF6FF',
                            borderRadius: '4px',
                          }}
                          title="Open Property Page on Public Website"
                        >
                          <Globe size={11} />
                          <span>View on Website</span>
                          <ExternalLink size={10} />
                        </a>
                      )}
                    </div>
                  </div>
                </div>

                {/* Property Type */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <Building size={16} style={{ color: '#6366F1', marginTop: '1px' }} />
                  <div>
                    <div className="text-label" style={{ fontSize: 11 }}>PROPERTY TYPE</div>
                    <div style={{ marginTop: 3 }}>
                      {lead.property_type ? (
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            padding: '3px 10px',
                            borderRadius: '6px',
                            fontSize: '12.5px',
                            fontWeight: 700,
                            backgroundColor: '#EEF2FF',
                            color: '#4338CA',
                            border: '1px solid #C7D2FE',
                          }}
                        >
                          🏠 {lead.property_type}
                        </span>
                      ) : (
                        <span style={{ color: '#94A3B8', fontSize: 13 }}>
                          Not specified (Click Edit to set)
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {lead.campaign && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <Tag size={16} style={{ color: '#0284C7' }} />
                    <div>
                      <div className="text-label" style={{ fontSize: 11 }}>MARKETING CAMPAIGN</div>
                      <div style={{ color: '#0F172A', fontWeight: 600, fontSize: 13.5 }}>
                        {lead.campaign.name}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Website Form Submission / Ingestion Data Card */}
            {lead.form_data && Object.keys(lead.form_data).length > 0 && (
              <div className="card">
                <div className="flex items-center justify-between" style={{ marginBottom: 12, borderBottom: '1px solid #F1F5F9', paddingBottom: 8 }}>
                  <h3 className="text-section-header" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <MessageSquare size={15} style={{ color: '#0284C7' }} />
                    <span>Website Inquiry Details</span>
                  </h3>
                  <span
                    style={{
                      fontSize: '11px',
                      fontWeight: 700,
                      backgroundColor: '#EFF6FF',
                      color: '#1D4ED8',
                      padding: '2px 8px',
                      borderRadius: '4px',
                    }}
                  >
                    {lead.form_data?.form_type || getLeadSourceLabel(lead.source)}
                  </span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {lead.form_data.message && (
                    <div>
                      <div className="text-label" style={{ fontSize: 11, marginBottom: 4 }}>MESSAGE</div>
                      <div
                        style={{
                          padding: '10px 12px',
                          backgroundColor: '#F8FAFC',
                          border: '1px solid #E2E8F0',
                          borderRadius: '6px',
                          color: '#0F172A',
                          fontSize: '13px',
                          lineHeight: 1.5,
                          whiteSpace: 'pre-wrap',
                        }}
                      >
                        {lead.form_data.message}
                      </div>
                    </div>
                  )}

                  {lead.form_data.budget && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <SaudiRiyalIcon size={16} style={{ color: '#10B981' }} />
                      <div>
                        <div className="text-label" style={{ fontSize: 11 }}>BUDGET RANGE</div>
                        <div style={{ color: '#0F172A', fontWeight: 600, fontSize: 13 }}>
                          {lead.form_data.budget}
                        </div>
                      </div>
                    </div>
                  )}

                  {lead.form_data.project_name && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <Building size={16} style={{ color: '#D97706' }} />
                      <div>
                        <div className="text-label" style={{ fontSize: 11 }}>TARGET PROPERTY</div>
                        <div style={{ color: '#0F172A', fontWeight: 600, fontSize: 13, display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                          <span>{lead.form_data.project_name}</span>
                          {(lead.property_id || lead.property?.id) && (
                            <a
                              href={`${WEBSITE_URL}/projects/${lead.property_id || lead.property?.id}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="btn btn-ghost btn-sm"
                              style={{
                                fontSize: '11px',
                                color: '#2563EB',
                                padding: '1px 6px',
                                height: '22px',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px',
                                backgroundColor: '#EFF6FF',
                                borderRadius: '4px',
                              }}
                              title="Open Property on Public Website"
                            >
                              <Globe size={11} />
                              <span>View on Website</span>
                              <ExternalLink size={10} />
                            </a>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {lead.form_data.submitted_at && (
                    <div style={{ fontSize: '11.5px', color: '#64748B', borderTop: '1px dashed #E2E8F0', paddingTop: '8px', marginTop: '2px' }}>
                      Submitted on website: {new Date(lead.form_data.submitted_at).toLocaleString()}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Right Column: Follow-ups, Notes & Activity */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {/* 🤖 AI Advisor Intelligence Briefing Card */}
            {(lead.source === 'AI_AGENT' || lead.ai_chat_summary || (typeof lead.ai_qualification_score === 'number' && lead.ai_qualification_score > 0) || lead.ai_session_id) && (
              <div
                className="card"
                style={{
                  padding: '20px',
                  background: 'linear-gradient(145deg, #FFFFFF 0%, #FAF5FF 100%)',
                  border: '1.5px solid #DDD6FE',
                  boxShadow: '0 4px 18px rgba(124, 58, 237, 0.08)',
                  position: 'relative',
                  overflow: 'hidden',
                }}
              >
                {/* Decorative glow */}
                <div
                  style={{
                    position: 'absolute',
                    top: 0,
                    right: 0,
                    width: '140px',
                    height: '140px',
                    background: 'radial-gradient(circle at top right, rgba(124, 58, 237, 0.12) 0%, transparent 70%)',
                    pointerEvents: 'none',
                  }}
                />

                {/* Header */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    paddingBottom: '14px',
                    marginBottom: '16px',
                    borderBottom: '1px solid #EDE9FE',
                    flexWrap: 'wrap',
                    gap: '10px',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div
                      style={{
                        width: '38px',
                        height: '38px',
                        borderRadius: '10px',
                        background: 'linear-gradient(135deg, #7C3AED 0%, #4F46E5 100%)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: '#FFFFFF',
                        boxShadow: '0 2px 8px rgba(124, 58, 237, 0.25)',
                        flexShrink: 0,
                      }}
                    >
                      <Bot size={20} />
                    </div>
                    <div>
                      <h3
                        style={{
                          fontSize: '15px',
                          fontWeight: 800,
                          color: '#0F172A',
                          margin: 0,
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                          flexWrap: 'wrap',
                        }}
                      >
                        <span>AI Advisor Intelligence Briefing</span>
                        <span
                          style={{
                            fontSize: '10px',
                            fontWeight: 700,
                            backgroundColor: '#FEF3C7',
                            color: '#92400E',
                            border: '1px solid #FCD34D',
                            padding: '1px 6px',
                            borderRadius: '9999px',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '2px',
                          }}
                        >
                          <Sparkles size={10} />
                          <span>Live In-Chat Capture</span>
                        </span>
                      </h3>
                      <p style={{ fontSize: '11.5px', color: '#64748B', margin: '2px 0 0' }}>
                        Autonomous real-time buyer qualification on property page
                      </p>
                    </div>
                  </div>
                </div>

                {/* Score Progress Bar */}
                <div style={{ marginBottom: '16px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                    <div style={{ fontSize: '11px', fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                      🎯 AI Qualification Score
                    </div>
                    <div style={{ fontSize: '13px', fontWeight: 800, color: (lead.ai_qualification_score || 0) >= 80 ? '#DC2626' : '#2563EB', display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <span>{(lead.ai_qualification_score || 0) >= 80 ? '🔥' : '🎯'}</span>
                      <span>{lead.ai_qualification_score || 0} / 100</span>
                      {(lead.ai_qualification_score || 0) >= 80 && (
                        <span style={{ fontSize: '10.5px', fontWeight: 800, color: '#DC2626', backgroundColor: '#FEE2E2', border: '1px solid #FECACA', padding: '1px 6px', borderRadius: '4px', marginLeft: '4px' }}>
                          High Intent
                        </span>
                      )}
                    </div>
                  </div>

                  <div
                    style={{
                      width: '100%',
                      height: '10px',
                      backgroundColor: '#E2E8F0',
                      borderRadius: '9999px',
                      overflow: 'hidden',
                      padding: '1.5px',
                    }}
                  >
                    <div
                      style={{
                        height: '100%',
                        width: `${Math.min(Math.max(lead.ai_qualification_score || 10, 5), 100)}%`,
                        borderRadius: '9999px',
                        background: (lead.ai_qualification_score || 0) >= 80
                          ? 'linear-gradient(90deg, #F59E0B 0%, #EF4444 100%)'
                          : 'linear-gradient(90deg, #3B82F6 0%, #6366F1 100%)',
                        transition: 'width 0.6s cubic-bezier(0.16, 1, 0.3, 1)',
                        boxShadow: '0 1px 3px rgba(0,0,0,0.15)',
                      }}
                    />
                  </div>
                </div>

                {/* Intelligence Metrics Grid */}
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                    gap: '12px',
                    marginBottom: '16px',
                  }}
                >
                  {/* Buyer Intent */}
                  <div
                    style={{
                      padding: '10px 12px',
                      backgroundColor: '#FFFFFF',
                      borderRadius: '8px',
                      border: '1px solid #E2E8F0',
                    }}
                  >
                    <div style={{ fontSize: '10.5px', fontWeight: 700, color: '#64748B', textTransform: 'uppercase' }}>
                      🏷️ Buyer Intent Category
                    </div>
                    <div style={{ fontSize: '12.5px', fontWeight: 700, color: '#1E293B', marginTop: '3px' }}>
                      {lead.ai_buyer_intent === 'INVESTOR'
                        ? 'Investor · High-Yield / Capital'
                        : lead.ai_buyer_intent === 'FAMILY_HOME'
                        ? 'Family Home · End-User Living'
                        : lead.ai_buyer_intent === 'FIRST_TIME_BUYER'
                        ? 'First-Time Buyer · Entry Level'
                        : lead.ai_buyer_intent === 'HIGH_INTENT'
                        ? 'High-Intent Serious Buyer'
                        : lead.ai_buyer_intent || 'General Property Inquiry'}
                    </div>
                  </div>

                  {/* Target Unit Preference */}
                  <div
                    style={{
                      padding: '10px 12px',
                      backgroundColor: '#FFFFFF',
                      borderRadius: '8px',
                      border: '1px solid #E2E8F0',
                    }}
                  >
                    <div style={{ fontSize: '10.5px', fontWeight: 700, color: '#64748B', textTransform: 'uppercase' }}>
                      🏢 Target Unit Preference
                    </div>
                    <div style={{ fontSize: '12.5px', fontWeight: 700, color: '#2563EB', marginTop: '3px', wordBreak: 'break-word' }}>
                      {lead.ai_preferred_unit || 'General Project Layout'}
                    </div>
                  </div>
                </div>

                {/* Executive AI Briefing */}
                {lead.ai_chat_summary && (
                  <div
                    style={{
                      padding: '12px 14px',
                      backgroundColor: '#FFFFFF',
                      borderLeft: '4px solid #7C3AED',
                      borderRadius: '0 8px 8px 0',
                      marginBottom: '16px',
                      borderTop: '1px solid #EDE9FE',
                      borderRight: '1px solid #EDE9FE',
                      borderBottom: '1px solid #EDE9FE',
                    }}
                  >
                    <div style={{ fontSize: '11px', fontWeight: 800, color: '#6D28D9', textTransform: 'uppercase', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <span>📋 Executive AI Briefing</span>
                    </div>
                    <p style={{ fontSize: '12.5px', color: '#1E1B4B', lineHeight: '1.55', margin: 0, fontStyle: 'italic' }}>
                      "{lead.ai_chat_summary}"
                    </p>
                  </div>
                )}

                {/* Foreign Ownership Regulations & REGA Legal Status */}
                <div
                  style={{
                    padding: '12px 14px',
                    backgroundColor: '#F0FDF4',
                    border: '1px solid #BBF7D0',
                    borderRadius: '8px',
                    marginBottom: '14px',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '4px', flexWrap: 'wrap', gap: '4px' }}>
                    <div style={{ fontSize: '11px', fontWeight: 700, color: '#166534', textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <Globe size={13} />
                      <span>Foreign Buyer Eligibility (REGA Legal Status)</span>
                    </div>
                    <span style={{ fontSize: '11px', fontWeight: 800, color: '#15803D', backgroundColor: '#DCFCE7', padding: '1px 6px', borderRadius: '4px' }}>
                      {lead.property?.foreign_eligibility === 'ELIGIBLE' || matchedProject?.foreign_eligibility === 'ELIGIBLE'
                        ? '✓ 100% Freehold Eligible'
                        : lead.property?.foreign_eligibility === 'LEASEHOLD' || matchedProject?.foreign_eligibility === 'LEASEHOLD'
                        ? '📑 Leasehold / Usufruct Rights'
                        : lead.property?.foreign_eligibility === 'ELIGIBLE_MUSLIMS_ONLY' || matchedProject?.foreign_eligibility === 'ELIGIBLE_MUSLIMS_ONLY'
                        ? '🕋 Holy Sanctuary Boundary'
                        : lead.property?.foreign_eligibility === 'REQUIRES_PREMIUM_RESIDENCY' || matchedProject?.foreign_eligibility === 'REQUIRES_PREMIUM_RESIDENCY'
                        ? '👑 Requires Premium Residency'
                        : 'Standard Regulations'}
                    </span>
                  </div>
                  <p style={{ fontSize: '12px', color: '#14532D', margin: 0, lineHeight: '1.5' }}>
                    {lead.property?.foreign_eligibility_en || matchedProject?.foreign_eligibility_en ||
                      '100% Freehold eligible for foreign nationals, GCC citizens, and expatriates via the Absher Real Estate Ownership portal.'}
                  </p>
                </div>

                {/* Footer Meta & WhatsApp */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    paddingTop: '10px',
                    borderTop: '1px solid #EDE9FE',
                    flexWrap: 'wrap',
                    gap: '8px',
                  }}
                >
                  <div style={{ fontSize: '11.5px', color: '#64748B' }}>
                    Session ID: <code style={{ backgroundColor: '#EDE9FE', color: '#5B21B6', padding: '2px 6px', borderRadius: '4px', fontSize: '11px', fontWeight: 600 }}>{lead.ai_session_id || 'Direct Chat'}</code>
                  </div>

                  {lead.phone && (
                    <a
                      href={`https://api.whatsapp.com/send?phone=${(lead.phone || '').replace(/[^0-9]/g, '')}&text=${encodeURIComponent(
                        `Hello ${lead.name || 'there'}, this is ${profile?.name || 'Asaheeb Real Estate'} from Asaheeb Real Estate. I noticed you were inquiring about ${lead.property?.name_en || lead.interest || 'our project'}${lead.ai_preferred_unit ? ` regarding ${lead.ai_preferred_unit}` : ''}. How can I assist you today?`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-sm"
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                        fontSize: '11.5px',
                        fontWeight: 700,
                        backgroundColor: '#25D366',
                        color: '#FFFFFF',
                        border: 'none',
                        padding: '4px 10px',
                        borderRadius: '6px',
                        textDecoration: 'none',
                        boxShadow: '0 2px 5px rgba(37, 211, 102, 0.25)',
                      }}
                    >
                      <MessageCircle size={12} />
                      <span>Engage on WhatsApp</span>
                    </a>
                  )}
                </div>
              </div>
            )}

            {/* Follow-ups Section */}
            <div className="card">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-section-header flex items-center gap-2">
                  <Clock size={15} style={{ color: '#0284C7' }} />
                  <span>Scheduled Follow-ups</span>
                </h3>

                <button
                  onClick={() => {
                    setEditingFollowupId(null)
                    setFollowupDate('')
                    setFollowupNote('')
                    setShowFollowupForm(!showFollowupForm)
                  }}
                  className="btn btn-outline btn-sm"
                >
                  <Plus size={13} />
                  <span>Schedule Follow-up</span>
                </button>
              </div>

              {/* Schedule / Edit Form */}
              {showFollowupForm && (
                <form onSubmit={handleSaveFollowup} style={{
                  backgroundColor: '#F8FAFC',
                  padding: 14,
                  borderRadius: 8,
                  border: '1px solid #E2E8F0',
                  marginBottom: 14,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    <div>
                      <label className="form-label">Date &amp; Time *</label>
                      <input
                        type="datetime-local"
                        required
                        value={followupDate}
                        onChange={(e) => setFollowupDate(e.target.value)}
                        className="form-input"
                      />
                    </div>
                    <div>
                      <label className="form-label">Reminder Note</label>
                      <input
                        type="text"
                        placeholder="e.g. Call back regarding unit pricing"
                        value={followupNote}
                        onChange={(e) => setFollowupNote(e.target.value)}
                        className="form-input"
                      />
                    </div>
                  </div>

                  {/* Conflict Alert Banner */}
                  {followupConflict && (
                    <div
                      style={{
                        padding: '10px 14px',
                        borderRadius: 8,
                        backgroundColor: '#FEF3C7',
                        border: '1.5px solid #F59E0B',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 4,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 7, color: '#92400E', fontWeight: 700, fontSize: '0.8125rem' }}>
                        <AlertTriangle size={15} color="#D97706" style={{ flexShrink: 0 }} />
                        <span>⚠️ Time Conflict ({followupConflict.formatted_time})</span>
                      </div>
                      <div style={{ fontSize: '0.75rem', color: '#78350F', lineHeight: '1.4' }}>
                        You already have a commitment scheduled with <strong>{followupConflict.lead_name}</strong> around this time
                        {followupConflict.note ? ` ("${followupConflict.note}")` : ''}.
                      </div>
                      <label style={{ display: 'flex', alignItems: 'center', gap: 7, cursor: 'pointer', marginTop: 4, fontSize: '0.75rem', fontWeight: 600, color: '#92400E' }}>
                        <input
                          type="checkbox"
                          checked={allowFollowupConflictOverlap}
                          onChange={(e) => setAllowFollowupConflictOverlap(e.target.checked)}
                          style={{ width: 14, height: 14, accentColor: '#D97706', cursor: 'pointer' }}
                        />
                        <span>Schedule anyway (allow overlap)</span>
                      </label>
                    </div>
                  )}

                  {followupFormError && (
                    <div style={{ color: '#DC2626', fontSize: '0.75rem', fontWeight: 600, marginTop: 2 }}>
                      {followupFormError}
                    </div>
                  )}

                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                    <button
                      type="button"
                      onClick={() => {
                        setShowFollowupForm(false)
                        setEditingFollowupId(null)
                      }}
                      className="btn btn-ghost btn-sm"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={savingFollowup}
                      className="btn btn-primary btn-sm"
                    >
                      {savingFollowup ? 'Saving...' : editingFollowupId ? 'Update Follow-up' : 'Save Follow-up'}
                    </button>
                  </div>
                </form>
              )}

              {/* Follow-ups List with Edit & Delete */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 360, overflowY: 'auto', paddingRight: 4 }}>
                {followups.map((f) => (
                  <div
                    key={f.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '10px 14px',
                      borderRadius: 6,
                      backgroundColor: f.is_completed ? '#F8FAFC' : '#FFFFFF',
                      border: '1px solid var(--border)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <button
                        onClick={() => handleToggleFollowup(f.id, f.is_completed)}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', color: f.is_completed ? '#10B981' : '#94A3B8' }}
                      >
                        <CheckCircle size={18} />
                      </button>
                      <div>
                        <div style={{ fontSize: 13, color: '#0F172A', fontWeight: 600, textDecoration: f.is_completed ? 'line-through' : 'none' }}>
                          {f.note || 'Follow-up call'}
                        </div>
                        <div style={{ fontSize: 11.5, color: '#64748B', marginTop: 2 }}>
                          {formatExactTime(f.scheduled_at)}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => {
                          setEditingFollowupId(f.id)
                          // Format for input datetime-local
                          const d = new Date(f.scheduled_at)
                          const pad = (n: number) => String(n).padStart(2, '0')
                          const formatted = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
                          setFollowupDate(formatted)
                          setFollowupNote(f.note || '')
                          setShowFollowupForm(true)
                        }}
                        className="btn btn-ghost btn-icon btn-sm"
                        title="Edit Follow-up"
                      >
                        <Edit2 size={13} />
                      </button>

                      <button
                        onClick={() => setFollowupIdToDelete(f.id)}
                        className="btn btn-ghost btn-icon btn-sm"
                        style={{ color: '#EF4444' }}
                        title="Delete Follow-up"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                ))}

                {followups.length === 0 && !showFollowupForm && (
                  <div style={{ color: '#94A3B8', fontSize: 12.5, textAlign: 'center', padding: '16px 0' }}>
                    No scheduled follow-ups.
                  </div>
                )}
              </div>
            </div>

            {/* Notes Section with Edit & Delete */}
            <div className="card">
              <h3 className="text-section-header flex items-center gap-2" style={{ marginBottom: 14 }}>
                <MessageSquare size={15} style={{ color: '#8B5CF6' }} />
                <span>Notes &amp; Discussion</span>
              </h3>

              {/* Note input */}
              <form onSubmit={handleAddNote} style={{ marginBottom: 14 }}>
                <div style={{ display: 'flex', gap: 8 }}>
                  <textarea
                    rows={2}
                    value={newNote}
                    onChange={(e) => setNewNote(e.target.value)}
                    placeholder="Add a discussion note or requirement update..."
                    className="form-textarea"
                    style={{ flex: 1 }}
                  />
                  <button
                    type="submit"
                    disabled={!newNote.trim()}
                    className="btn btn-primary"
                    style={{ alignSelf: 'flex-end', padding: '8px 12px' }}
                  >
                    <Send size={14} />
                  </button>
                </div>
              </form>

              {/* Notes List with inline Edit & Delete */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {notes.map((n) => (
                  <div
                    key={n.id}
                    style={{
                      padding: '12px 14px',
                      borderRadius: 6,
                      backgroundColor: '#F8FAFC',
                      border: '1px solid var(--border)',
                    }}
                  >
                    <div className="flex items-center justify-between" style={{ marginBottom: 6 }}>
                      <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--accent)' }}>
                        {n.author?.name || 'Agent'}
                      </span>
                      <div className="flex items-center gap-2">
                        <span style={{ fontSize: 11, color: '#64748B' }}>
                          {formatExactTime(n.created_at)}
                        </span>
                        <button
                          onClick={() => {
                            setEditingNoteId(n.id)
                            setEditNoteBody(n.body)
                          }}
                          className="btn btn-ghost btn-icon btn-sm"
                          style={{ padding: 2 }}
                          title="Edit Note"
                        >
                          <Edit2 size={12} />
                        </button>
                        <button
                          onClick={() => setNoteIdToDelete(n.id)}
                          className="btn btn-ghost btn-icon btn-sm"
                          style={{ color: '#EF4444', padding: 2 }}
                          title="Delete Note"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </div>

                    {editingNoteId === n.id ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 4 }}>
                        <textarea
                          rows={2}
                          value={editNoteBody}
                          onChange={(e) => setEditNoteBody(e.target.value)}
                          className="form-textarea"
                        />
                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6 }}>
                          <button
                            type="button"
                            onClick={() => setEditingNoteId(null)}
                            className="btn btn-ghost btn-sm"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSaveEditedNote(n.id)}
                            className="btn btn-primary btn-sm"
                          >
                            Save
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="lead-note-content">
                        {n.body}
                      </div>
                    )}
                  </div>
                ))}

                {notes.length === 0 && (
                  <div style={{ color: '#94A3B8', fontSize: 12.5, textAlign: 'center', padding: '16px 0' }}>
                    No notes recorded yet.
                  </div>
                )}
              </div>
            </div>

            {/* Activity History with Exact Timestamp */}
            <div className="card">
              <h3 className="text-section-header flex items-center gap-2" style={{ marginBottom: 12 }}>
                <Activity size={15} style={{ color: '#10B981' }} />
                <span>Activity History</span>
              </h3>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {activities.map((a) => {
                  const meta = a.metadata || {}
                  return (
                    <div
                      key={a.id}
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 4,
                        fontSize: 12.5,
                        paddingBlock: 8,
                        borderBottom: '1px solid #F1F5F9',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 }}>
                        <div className="flex items-center gap-2" style={{ flexWrap: 'wrap' }}>
                          <span
                            className="badge badge-source"
                            style={{
                              fontSize: 10.5,
                              fontWeight: 700,
                              ...(a.activity_type === 'REPEAT_SUBMISSION'
                                ? { backgroundColor: '#FEF2F2', color: '#DC2626', border: '1px solid #FECACA' }
                                : {}),
                            }}
                          >
                            {a.activity_type === 'REPEAT_SUBMISSION' ? '🔥 REPEAT_SUBMISSION' : a.activity_type}
                          </span>
                          {meta.from_stage && meta.to_stage && (
                            <span style={{ fontSize: 12, fontWeight: 600, color: '#1E293B' }}>
                              {meta.from_stage} → <span style={{ color: 'var(--accent)' }}>{meta.to_stage}</span>
                            </span>
                          )}
                          <span style={{ color: '#64748B', fontSize: 11.5 }}>
                            by <strong style={{ color: '#0F172A' }}>{a.performer?.name || 'System'}</strong>
                          </span>
                        </div>
                        <span style={{ fontSize: 11, color: '#64748B', fontWeight: 500, flexShrink: 0 }}>
                          {formatExactTime(a.created_at)}
                        </span>
                      </div>

                      {meta.outcome && (
                        <div style={{ fontSize: 11.5, color: '#2563EB', fontWeight: 600, paddingLeft: 4 }}>
                          Outcome: <span style={{ textTransform: 'capitalize' }}>{meta.outcome.replace(/_/g, ' ')}</span>
                        </div>
                      )}

                      {meta.lost_reason && (
                        <div style={{ fontSize: 11.5, color: '#DC2626', fontWeight: 600, paddingLeft: 4 }}>
                          Lost reason: {meta.lost_reason}
                        </div>
                      )}

                      {meta.description && (
                        <div
                          style={{
                            fontSize: 12,
                            color: '#1E293B',
                            backgroundColor: a.activity_type === 'REPEAT_SUBMISSION' ? '#FFFBEB' : '#F8FAFC',
                            padding: '6px 10px',
                            borderRadius: 6,
                            borderLeft: a.activity_type === 'REPEAT_SUBMISSION' ? '3px solid #F59E0B' : '3px solid var(--accent)',
                            marginTop: 2,
                            wordBreak: 'break-word',
                            fontWeight: 500,
                          }}
                        >
                          {meta.description}
                          {(meta.budget_tier || meta.property_id || meta.notes) && (
                            <div style={{ fontSize: 11, color: '#64748B', marginTop: 4, display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                              {meta.budget_tier && <span>Budget: <strong>{meta.budget_tier}</strong></span>}
                              {meta.property_id && <span>Property ID: <strong>{meta.property_id}</strong></span>}
                              {meta.notes && <span>Notes: {meta.notes}</span>}
                            </div>
                          )}
                        </div>
                      )}

                      {meta.note && (
                        <div
                          style={{
                            fontSize: 12,
                            color: '#334155',
                            backgroundColor: '#F8FAFC',
                            padding: '6px 10px',
                            borderRadius: 6,
                            borderLeft: '3px solid var(--accent)',
                            marginTop: 2,
                            wordBreak: 'break-word',
                          }}
                        >
                          {meta.note}
                        </div>
                      )}

                      {meta.snippet && !meta.note && (
                        <div
                          style={{
                            fontSize: 11.5,
                            color: '#64748B',
                            fontStyle: 'italic',
                            paddingLeft: 4,
                          }}
                        >
                          &ldquo;{meta.snippet}&rdquo;
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Edit Lead Modal */}
      {isEditingLead && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: 500 }}>
            <div className="modal-header">
              <h3 className="text-section-header">Edit Lead Information</h3>
              <button
                onClick={() => setIsEditingLead(false)}
                className="btn btn-ghost btn-icon"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveLeadDetails}>
              <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div className="form-group">
                  <label className="form-label">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={editForm.name}
                    onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                    className="form-input"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Phone Number</label>
                  <input
                    type="text"
                    value={editForm.phone}
                    onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                    className="form-input"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Email Address</label>
                  <input
                    type="email"
                    value={editForm.email}
                    onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                    className="form-input"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">City / Region</label>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <select
                      value={editForm.cityMode === 'CUSTOM' ? 'CUSTOM' : editForm.city}
                      onChange={(e) => {
                        const val = e.target.value
                        if (val === 'CUSTOM') {
                          setEditForm({ ...editForm, cityMode: 'CUSTOM', city: 'CUSTOM', customCity: '' })
                        } else {
                          setEditForm({ ...editForm, cityMode: 'PREDEFINED', city: val, customCity: '' })
                        }
                      }}
                      className="form-select"
                    >
                      <option value="">Select City / None</option>
                      <optgroup label="Saudi Arabia">
                        {PREDEFINED_CITIES.filter((c) => c.group === 'Saudi Arabia').map((c) => (
                          <option key={c.value} value={c.value}>
                            {c.label}
                          </option>
                        ))}
                      </optgroup>
                      <optgroup label="UAE & GCC">
                        {PREDEFINED_CITIES.filter((c) => c.group === 'UAE & GCC').map((c) => (
                          <option key={c.value} value={c.value}>
                            {c.label}
                          </option>
                        ))}
                      </optgroup>
                      <option value="CUSTOM">➕ Custom City (Free text)</option>
                    </select>

                    {editForm.cityMode === 'CUSTOM' && (
                      <input
                        type="text"
                        autoFocus
                        value={editForm.customCity}
                        onChange={(e) => setEditForm({ ...editForm, customCity: e.target.value })}
                        placeholder="Type custom city name..."
                        className="form-input"
                      />
                    )}
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Client Category</label>
                  <select
                    value={editForm.client_category}
                    onChange={(e) => setEditForm({ ...editForm, client_category: e.target.value })}
                    className="form-select"
                  >
                    <option value="">Select Client Category...</option>
                    {CLIENT_CATEGORIES.map((cat) => (
                      <option key={cat.value} value={cat.value}>
                        {cat.label} — {cat.description}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Budget Tier</label>
                  <select
                    value={editForm.budget_tier}
                    onChange={(e) => setEditForm({ ...editForm, budget_tier: e.target.value })}
                    className="form-select"
                  >
                    <option value="">Select Budget Tier...</option>
                    {BUDGET_TIERS.map((tier) => (
                      <option key={tier.value} value={tier.value}>
                        {tier.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Estimated Deal Value (SAR)</label>
                  <input
                    type="number"
                    value={editForm.potential_value}
                    onChange={(e) => setEditForm({ ...editForm, potential_value: e.target.value })}
                    className="form-input"
                  />
                </div>

                {/* Scheduled Meeting section */}
                <div className="form-group" style={{ background: '#F8FAFC', padding: '12px 14px', borderRadius: 8, border: '1px solid #E2E8F0' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
                    <Calendar size={14} style={{ color: '#2563EB' }} />
                    <span style={{ fontSize: 12, fontWeight: 700, color: '#1E293B' }}>Client Meeting Schedule</span>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    <div>
                      <label className="form-label" style={{ fontSize: 11 }}>Date</label>
                      <input
                        type="date"
                        value={editForm.meeting_date}
                        onChange={(e) => setEditForm({ ...editForm, meeting_date: e.target.value })}
                        className="form-input"
                      />
                    </div>
                    <div>
                      <label className="form-label" style={{ fontSize: 11 }}>Time</label>
                      <input
                        type="time"
                        value={editForm.meeting_time}
                        onChange={(e) => setEditForm({ ...editForm, meeting_time: e.target.value })}
                        className="form-input"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  onClick={() => setIsEditingLead(false)}
                  className="btn btn-ghost"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingLead}
                  className="btn btn-primary"
                >
                  {savingLead ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Property & Inquired Project Modal */}
      {isEditingPropertyModal && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '600px' }}>
            <div className="modal-header">
              <div>
                <h2 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#f8fafc' }}>
                  Edit Property &amp; Inquired Project
                </h2>
                <p style={{ fontSize: '0.75rem', color: '#94a3b8', marginTop: '0.15rem' }}>
                  Update the linked project and property type for this lead
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsEditingPropertyModal(false)}
                className="btn btn-ghost btn-icon"
                style={{ color: '#94a3b8' }}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSavePropertyDetails} style={{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden' }}>
              <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {/* Associated Project */}
                <div className="form-group">
                  <label className="form-label flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <Building size={14} style={{ color: '#2563EB' }} />
                      <span>Associated Property / Project</span>
                    </span>
                    {propertyForm.propertyMode !== 'NONE' && (
                      <button
                        type="button"
                        onClick={() => setPropertyForm({ ...propertyForm, propertyMode: 'NONE', property_id: '', customProperty: '' })}
                        className="btn btn-ghost btn-xs"
                        style={{ color: '#94A3B8', fontSize: '11px', padding: '1px 6px' }}
                      >
                        Clear Selection
                      </button>
                    )}
                  </label>

                  {propertyForm.propertyMode === 'DB' && propertyForm.property_id && (
                    <div
                      style={{
                        padding: '12px 14px',
                        borderRadius: '10px',
                        backgroundColor: '#EFF6FF',
                        border: '1.5px solid #93C5FD',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 12,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, flex: 1 }}>
                        <div
                          style={{
                            width: 34,
                            height: 34,
                            borderRadius: 8,
                            backgroundColor: '#DBEAFE',
                            color: '#1D4ED8',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                          }}
                        >
                          <Building size={18} />
                        </div>
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                            <span style={{ fontWeight: 700, fontSize: '0.875rem', color: '#1E3A8A' }}>
                              {projects.find((p) => p.id === propertyForm.property_id)?.name_en || 'Selected Project'}
                            </span>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: '0.75rem', color: '#60A5FA', marginTop: 2 }}>
                            {projects.find((p) => p.id === propertyForm.property_id)?.city_en && (
                              <span style={{ display: 'flex', alignItems: 'center', gap: 3, color: '#2563EB' }}>
                                <MapPin size={11} />
                                {projects.find((p) => p.id === propertyForm.property_id)?.city_en}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                        <button
                          type="button"
                          onClick={() => setIsProjectSearchOpen(true)}
                          className="btn btn-sm btn-secondary"
                          style={{ fontSize: '0.75rem', padding: '5px 10px', height: 'auto', borderRadius: 6 }}
                        >
                          <Search size={13} style={{ marginRight: 4 }} />
                          Change
                        </button>
                        <button
                          type="button"
                          onClick={() => setPropertyForm({ ...propertyForm, propertyMode: 'NONE', property_id: '', customProperty: '' })}
                          className="btn btn-ghost btn-icon btn-sm"
                          style={{ color: '#64748B', padding: 4 }}
                          title="Remove project"
                        >
                          <X size={16} />
                        </button>
                      </div>
                    </div>
                  )}

                  {propertyForm.propertyMode === 'CUSTOM' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <input
                          type="text"
                          autoFocus
                          value={propertyForm.customProperty}
                          onChange={(e) => setPropertyForm({ ...propertyForm, customProperty: e.target.value })}
                          placeholder="Type property name (e.g. Al Narjis Luxury Villa, Compound Unit 4)"
                          className="form-input"
                          style={{ flex: 1 }}
                        />
                        <button
                          type="button"
                          onClick={() => setIsProjectSearchOpen(true)}
                          className="btn btn-sm btn-secondary"
                          style={{ whiteSpace: 'nowrap', display: 'flex', alignItems: 'center', gap: 5 }}
                        >
                          <Search size={14} />
                          <span>Search Database</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {propertyForm.propertyMode === 'NONE' && (
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        onClick={() => setIsProjectSearchOpen(true)}
                        className="form-input"
                        style={{
                          flex: '1 1 240px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          cursor: 'pointer',
                          textAlign: 'left',
                          backgroundColor: '#F8FAFC',
                          border: '1.5px dashed #CBD5E1',
                          padding: '10px 14px',
                          borderRadius: '8px',
                          color: '#64748B',
                        }}
                      >
                        <span style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.8125rem' }}>
                          <Search size={15} style={{ color: '#2563EB' }} />
                          <span>Click to search project in database...</span>
                        </span>
                        <span
                          style={{
                            fontSize: '0.72rem',
                            fontWeight: 700,
                            backgroundColor: '#EFF6FF',
                            color: '#2563EB',
                            padding: '3px 8px',
                            borderRadius: 4,
                            flexShrink: 0,
                          }}
                        >
                          Browse ({projects.length})
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setPropertyForm({ ...propertyForm, propertyMode: 'CUSTOM', customProperty: '' })}
                        className="btn btn-ghost btn-sm"
                        style={{
                          color: '#475569',
                          fontSize: '0.78rem',
                          padding: '8px 12px',
                          border: '1px solid #E2E8F0',
                          borderRadius: 8,
                          whiteSpace: 'nowrap',
                        }}
                      >
                        + Custom Property
                      </button>
                    </div>
                  )}
                </div>

                {/* Property Type Field */}
                <div className="form-group">
                  <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Building size={13} style={{ color: '#2563EB' }} />
                    <span>Property Type</span>
                    {propertyForm.propertyMode === 'DB' && propertyForm.property_type && (
                      <span
                        style={{
                          fontSize: '10px',
                          fontWeight: 700,
                          backgroundColor: 'rgba(16, 185, 129, 0.12)',
                          color: '#059669',
                          padding: '2px 7px',
                          borderRadius: '20px',
                          border: '1px solid rgba(16, 185, 129, 0.25)',
                        }}
                      >
                        Inherited from project
                      </span>
                    )}
                  </label>

                  <select
                    value={propertyForm.property_type}
                    onChange={(e) => setPropertyForm({ ...propertyForm, property_type: e.target.value })}
                    className="form-select"
                  >
                    <option value="">Select Property Type...</option>
                    <optgroup label="Residential">
                      <option value="Apartment">Apartment</option>
                      <option value="Villa">Villa</option>
                      <option value="Townhouse">Townhouse</option>
                      <option value="Duplex">Duplex</option>
                      <option value="Studio">Studio</option>
                      <option value="Penthouse">Penthouse</option>
                      <option value="Compound Unit">Compound Unit</option>
                      <option value="Chalet">Chalet</option>
                    </optgroup>
                    <optgroup label="Commercial">
                      <option value="Office Space">Office Space</option>
                      <option value="Retail / Shop">Retail / Shop</option>
                      <option value="Showroom">Showroom</option>
                      <option value="Warehouse">Warehouse</option>
                      <option value="Commercial Building">Commercial Building</option>
                    </optgroup>
                    <optgroup label="Land">
                      <option value="Residential Land">Residential Land</option>
                      <option value="Commercial Land">Commercial Land</option>
                      <option value="Agricultural Land">Agricultural Land</option>
                      <option value="Mixed-Use Land">Mixed-Use Land</option>
                    </optgroup>
                    <option value="Mixed-Use">Mixed-Use</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  onClick={() => setIsEditingPropertyModal(false)}
                  className="btn btn-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingProperty}
                  className="btn btn-primary"
                >
                  {savingProperty ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Project Search Modal Triggered From Edit Property Modal */}
      <ProjectSearchModal
        isOpen={isProjectSearchOpen}
        projects={projects}
        selectedProjectId={propertyForm.property_id}
        customPropertyName={propertyForm.customProperty}
        propertyMode={propertyForm.propertyMode}
        onSelectProject={(proj) => {
          setPropertyForm({
            ...propertyForm,
            propertyMode: 'DB',
            property_id: proj.id,
            customProperty: '',
            property_type: proj.type_en || propertyForm.property_type || 'Apartment',
          })
          setIsProjectSearchOpen(false)
        }}
        onSelectNone={() => {
          setPropertyForm({
            ...propertyForm,
            propertyMode: 'NONE',
            property_id: '',
            customProperty: '',
          })
          setIsProjectSearchOpen(false)
        }}
        onSelectCustom={(customName) => {
          setPropertyForm({
            ...propertyForm,
            propertyMode: 'CUSTOM',
            property_id: '',
            customProperty: customName,
          })
          setIsProjectSearchOpen(false)
        }}
        onClose={() => setIsProjectSearchOpen(false)}
      />

      {/* Delete Lead Confirmation Modal */}
      <ConfirmModal
        isOpen={showDeleteLeadModal}
        title="Delete Lead"
        message={
          <>
            Are you sure you want to completely delete <strong>"{lead.name || 'this lead'}"</strong>? This will permanently remove all associated notes, scheduled follow-ups, and activity history. This action cannot be undone.
          </>
        }
        confirmLabel="Delete Lead"
        variant="danger"
        loading={isDeleting}
        onConfirm={executeDeleteLead}
        onCancel={() => setShowDeleteLeadModal(false)}
      />

      {/* Delete Note Confirmation Modal */}
      <ConfirmModal
        isOpen={!!noteIdToDelete}
        title="Delete Discussion Note"
        message="Are you sure you want to delete this note? This action cannot be undone."
        confirmLabel="Delete Note"
        variant="danger"
        onConfirm={executeDeleteNote}
        onCancel={() => setNoteIdToDelete(null)}
      />

      {/* Delete Follow-up Confirmation Modal */}
      <ConfirmModal
        isOpen={!!followupIdToDelete}
        title="Delete Scheduled Follow-up"
        message="Are you sure you want to delete this scheduled follow-up reminder?"
        confirmLabel="Delete Follow-up"
        variant="danger"
        onConfirm={executeDeleteFollowup}
        onCancel={() => setFollowupIdToDelete(null)}
      />

      {/* Stage Change Intercept Modal */}
      {pendingStageChange && (
        <StageChangeModal
          isOpen={true}
          lead={{
            id: lead.id,
            name: lead.name,
            phone: lead.phone,
            stage_id: lead.stage_id,
            assigned_agent_id: lead.assigned_agent_id,
          }}
          currentUserId={profile.id}
          fromStage={pendingStageChange.fromStage}
          toStage={pendingStageChange.toStage}
          stages={stages}
          onConfirm={handleConfirmStageChange}
          onCancel={() => setPendingStageChange(null)}
        />
      )}

      {/* Follow-up Completion Outcome Modal */}
      <FollowupCompletionModal
        isOpen={!!completingFollowup}
        followup={completingFollowup}
        lead={{
          id: lead.id,
          name: lead.name,
          phone: lead.phone,
          stage_id: lead.stage_id,
          assigned_agent_id: lead.assigned_agent_id,
        }}
        currentUserId={profile.id}
        stages={stages}
        onClose={() => setCompletingFollowup(null)}
        onSubmit={handleSaveFollowupCompletion}
      />
    </div>
  )
}
