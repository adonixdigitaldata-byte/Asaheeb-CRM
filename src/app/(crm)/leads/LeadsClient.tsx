'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import {
  LayoutList,
  Columns3,
  Plus,
  Search,
  RefreshCw,
  X,
  Download,
  Calendar,
} from 'lucide-react'
import {
  Lead,
  LeadStage,
  Profile,
  AdCampaign,
  Project,
  CLIENT_CATEGORIES,
  BUDGET_TIERS,
  EOI_BUDGET_TIERS,
  INVESTMENT_PURPOSES,
  PLANNING_TIMELINES,
} from '@/types/database'
import KanbanBoard from './KanbanBoard'
import LeadsTable from './LeadsTable'
import AddLeadModal from './AddLeadModal'
import LogoLoader from '@/components/LogoLoader'
import { fetchAllInBatches } from '@/lib/supabase/fetchAll'

interface Props {
  profile: Profile
  stages: LeadStage[]
  campaigns: AdCampaign[]
  agents: { id: string; name: string }[]
  projects: Project[]
  initialSearchParams?: { [key: string]: string | undefined }
}

export default function LeadsClient({
  profile,
  stages,
  campaigns,
  agents,
  projects,
  initialSearchParams,
}: Props) {
  const router = useRouter()
  const supabase = createClient()

  const [view, setView] = useState<'table' | 'kanban'>('kanban')
  const [leads, setLeads] = useState<Lead[]>([])
  const [loading, setLoading] = useState(true)
  const [showAddModal, setShowAddModal] = useState(
    initialSearchParams?.action === 'new' || initialSearchParams?.new === 'true'
  )
  const [exporting, setExporting] = useState(false)

  useEffect(() => {
    if (initialSearchParams?.action === 'new' || initialSearchParams?.new === 'true') {
      setShowAddModal(true)
    }
  }, [initialSearchParams])

  // Filters
  const [search, setSearch] = useState('')
  const [monthFilter, setMonthFilter] = useState<string>('ALL')
  const [customStartDate, setCustomStartDate] = useState<string>('')
  const [customEndDate, setCustomEndDate] = useState<string>('')
  const [stageFilter, setStageFilter] = useState<string>('ALL')
  const [agentFilter, setAgentFilter] = useState<string>(() => {
    if (initialSearchParams?.my_leads === 'true' && profile?.id) return profile.id
    if (initialSearchParams?.agent_id) return initialSearchParams.agent_id
    return 'ALL'
  })
  const [sourceFilter, setSourceFilter] = useState<string>('ALL')
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL')
  const [budgetTierFilter, setBudgetTierFilter] = useState<string>('ALL')
  const [purposeFilter, setPurposeFilter] = useState<string>('ALL')
  const [timelineFilter, setTimelineFilter] = useState<string>('ALL')
  const [priorityOnly, setPriorityOnly] = useState<boolean>(false)
  const [sortBy, setSortBy] = useState<'NEWEST' | 'PRIORITY' | 'AI_SCORE' | 'VALUE'>('NEWEST')
  const [pendingFollowupLeadIds, setPendingFollowupLeadIds] = useState<string[]>([])

  const isAdmin = profile?.role === 'ADMIN'
  const isManager = profile?.role === 'SALES_MANAGER'
  const isLeadManager = isAdmin || isManager

  useEffect(() => {
    if (initialSearchParams?.my_leads === 'true' && profile?.id) {
      setAgentFilter(profile.id)
    } else if (initialSearchParams?.agent_id) {
      setAgentFilter(initialSearchParams.agent_id)
    }
  }, [initialSearchParams, profile?.id])

  // Fetch leads from Supabase using batching to bypass default 1000-row limit
  const fetchLeads = useCallback(async () => {
    setLoading(true)
    try {
      const [allLeads, allFups] = await Promise.all([
        fetchAllInBatches<Lead>((from, to) => {
          let query = supabase
            .from('leads')
            .select(`
              *,
              stage:lead_stages(*),
              assigned_agent:profiles(id, name, email),
              campaign:ad_campaigns(id, name),
              property:projects(id, name_en, name_ar)
            `)
            .order('created_at', { ascending: false })
            .range(from, to)

          if (!isLeadManager) {
            query = query.eq('assigned_agent_id', profile.id)
          }

          return query
        }),

        fetchAllInBatches<{ lead_id: string }>((from, to) => {
          return supabase
            .from('lead_followups')
            .select('lead_id')
            .eq('is_completed', false)
            .range(from, to)
        }),
      ])

      setLeads(allLeads)
      setPendingFollowupLeadIds(allFups.map((f: any) => f.lead_id as string))
    } catch (err) {
      console.error('Error fetching leads:', err)
    } finally {
      setLoading(false)
    }
  }, [supabase, isLeadManager, profile?.id])

  useEffect(() => {
    fetchLeads()
  }, [fetchLeads])

  // Instant optimistic lead move for frictionless Kanban responsiveness
  function handleOptimisticLeadMove(
    leadId: string,
    targetStageId: string,
    extraUpdates: Partial<Lead> = {}
  ) {
    const targetStage = stages.find((s) => s.id === targetStageId)
    setLeads((prevLeads) =>
      prevLeads.map((l) =>
        l.id === leadId
          ? {
              ...l,
              stage_id: targetStageId,
              stage: targetStage || l.stage,
              ...extraUpdates,
            }
          : l
      )
    )
  }

  function handleFollowupScheduled(leadId: string) {
    setPendingFollowupLeadIds((prev) => (prev.includes(leadId) ? prev : [...prev, leadId]))
  }

  // Filtered Leads
  const filteredLeads = leads.filter((lead) => {
    if (search.trim()) {
      const q = search.toLowerCase()
      const matchesName = lead.name?.toLowerCase().includes(q)
      const matchesPhone = lead.phone?.toLowerCase().includes(q)
      const matchesEmail = lead.email?.toLowerCase().includes(q)
      const matchesCity = lead.city?.toLowerCase().includes(q)
      if (!matchesName && !matchesPhone && !matchesEmail && !matchesCity) return false
    }

    if (stageFilter !== 'ALL' && lead.stage_id !== stageFilter) return false

    if (agentFilter !== 'ALL') {
      if (agentFilter === 'UNASSIGNED') {
        if (lead.assigned_agent_id) return false
      } else {
        if (lead.assigned_agent_id !== agentFilter) return false
      }
    }

    if (sourceFilter !== 'ALL') {
      if (sourceFilter === 'AI_AGENT') {
        if (lead.source !== 'AI_AGENT' && lead.source !== 'PROPERTY_AI_AGENT') return false
      } else if (sourceFilter === 'BROCHURE_DOWNLOAD') {
        const isBrochure =
          lead.source === 'BROCHURE_DOWNLOAD' ||
          lead.form_data?.form_type?.toLowerCase?.().includes('brochure') ||
          lead.form_data?.source?.toLowerCase?.().includes('brochure')
        if (!isBrochure) return false
      } else if (sourceFilter === 'PROPERTY_INQUIRY') {
        const isBrochure =
          lead.form_data?.form_type?.toLowerCase?.().includes('brochure') ||
          lead.form_data?.source?.toLowerCase?.().includes('brochure')
        const isPropertyInquiry =
          (lead.source === 'PROPERTY_INQUIRY' && !isBrochure) ||
          lead.form_data?.form_type?.toLowerCase?.().includes('project') ||
          lead.form_data?.form_type?.toLowerCase?.().includes('property')
        if (!isPropertyInquiry) return false
      } else if (lead.source !== sourceFilter) {
        return false
      }
    }

    if (priorityOnly) {
      const isHighPriority = Boolean(lead.is_priority) || (lead.submission_count ?? 1) > 1
      if (!isHighPriority) return false
    }

    // Month / Custom Date Range Filter
    if (monthFilter === 'CUSTOM') {
      if (!lead.created_at) return false
      const leadDate = lead.created_at.substring(0, 10)
      if (customStartDate && leadDate < customStartDate) return false
      if (customEndDate && leadDate > customEndDate) return false
    } else if (monthFilter !== 'ALL') {
      if (!lead.created_at) return false
      const leadMonth = lead.created_at.substring(0, 7) // e.g. "2026-09"
      if (leadMonth !== monthFilter) return false
    }

    if (categoryFilter !== 'ALL' && lead.client_category !== categoryFilter) return false

    if (budgetTierFilter !== 'ALL' && lead.budget_tier !== budgetTierFilter) return false

    if (purposeFilter !== 'ALL' && lead.investment_purpose !== purposeFilter) return false

    if (timelineFilter !== 'ALL' && lead.planning_timeline !== timelineFilter) return false

    return true
  })

  // Apply Sorting
  const sortedLeads = [...filteredLeads].sort((a, b) => {
    if (sortBy === 'PRIORITY') {
      const pA = a.is_priority || (a.submission_count ?? 1) > 1 ? 1 : 0
      const pB = b.is_priority || (b.submission_count ?? 1) > 1 ? 1 : 0
      if (pB !== pA) return pB - pA
      const actA = new Date(a.last_action_at || a.updated_at || a.created_at || 0).getTime()
      const actB = new Date(b.last_action_at || b.updated_at || b.created_at || 0).getTime()
      return actB - actA
    }
    if (sortBy === 'AI_SCORE') {
      return (b.ai_qualification_score || 0) - (a.ai_qualification_score || 0)
    }
    if (sortBy === 'VALUE') {
      return (b.potential_value || 0) - (a.potential_value || 0)
    }
    return new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime()
  })

  // Dynamically compute available distinct months from leads (sorted newest to oldest)
  const availableMonths = Array.from(
    new Set(
      leads
        .filter((l) => Boolean(l.created_at))
        .map((l) => l.created_at.substring(0, 7))
    )
  ).sort((a, b) => b.localeCompare(a))

  function formatMonthLabel(monthKey: string) {
    try {
      const [year, month] = monthKey.split('-')
      const date = new Date(parseInt(year, 10), parseInt(month, 10) - 1, 1)
      return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
    } catch {
      return monthKey
    }
  }

  // Export Leads to Excel Backup
  async function handleExportXLSX() {
    try {
      setExporting(true)
      const XLSX = await import('xlsx')

      const exportList = filteredLeads.length > 0 ? filteredLeads : leads
      const exportRows = exportList.map((l, index) => {
        const agentName = l.assigned_agent?.name || agents.find((a) => a.id === l.assigned_agent_id)?.name || 'Unassigned'
        const stageLabel = l.stage?.label || stages.find((s) => s.id === l.stage_id)?.label || l.stage_id || 'New'
        const projectName = l.property?.name_en || l.interest || 'General Inquiry'

        return {
          '#': index + 1,
          'Lead Name': l.name || '',
          'Phone': l.phone || '',
          'Email': l.email || '',
          'City': l.city || '',
          'Pipeline Stage': stageLabel,
          'Assigned Agent': agentName,
          'Project / Interest': projectName,
          'Property Type': l.property_type || 'Apartment',
          'Client Category': l.client_category || '',
          'Budget Tier': l.budget_tier || '',
          'Estimated Deal Value (SAR)': l.potential_value ? Number(l.potential_value) : '',
          'Source': l.source || 'MANUAL',
          'AI Qualification Score': l.ai_qualification_score ? `${l.ai_qualification_score}/100` : '',
          'AI Buyer Intent': l.ai_buyer_intent || '',
          'AI Target Unit': l.ai_preferred_unit || '',
          'AI Executive Briefing': l.ai_chat_summary || '',
          'AI Session ID': l.ai_session_id || '',
          'Meeting Date': l.meeting_date || '',
          'Meeting Time': l.meeting_time || '',
          'Created At': l.created_at ? new Date(l.created_at).toLocaleString() : '',
          'Lead ID': l.id,
        }
      })

      const worksheet = XLSX.utils.json_to_sheet(exportRows)
      const workbook = XLSX.utils.book_new()
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Leads Backup')

      // Set column widths for readable formatting
      worksheet['!cols'] = [
        { wch: 4 },  // #
        { wch: 24 }, // Lead Name
        { wch: 18 }, // Phone
        { wch: 25 }, // Email
        { wch: 15 }, // City
        { wch: 18 }, // Pipeline Stage
        { wch: 20 }, // Assigned Agent
        { wch: 22 }, // Project / Interest
        { wch: 18 }, // Property Type
        { wch: 18 }, // Client Category
        { wch: 25 }, // Budget Tier
        { wch: 25 }, // Estimated Value
        { wch: 16 }, // Source
        { wch: 14 }, // Meeting Date
        { wch: 12 }, // Meeting Time
        { wch: 22 }, // Created At
        { wch: 38 }, // Lead ID
      ]

      const dateStr = new Date().toISOString().split('T')[0]
      XLSX.writeFile(workbook, `asaheeb_leads_backup_${dateStr}.xlsx`)
    } catch (err) {
      console.error('Error exporting XLSX:', err)
      alert('Failed to export leads spreadsheet.')
    } finally {
      setExporting(false)
    }
  }

  return (
    <div>
      {/* Page Header */}
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
          <div>
            <h1 className="text-page-title">{isLeadManager ? 'Leads Pipeline' : 'My Leads'}</h1>
            <p className="text-meta" style={{ marginTop: 2 }}>
              {filteredLeads.length} lead{filteredLeads.length !== 1 ? 's' : ''} {agentFilter === profile.id ? 'assigned to you' : 'in pipeline'}
            </p>
          </div>

          {/* Quick Switcher for Managers / Admins: All Team Leads vs My Leads */}
          {isLeadManager && (
            <div style={{
              display: 'inline-flex',
              backgroundColor: '#F1F5F9',
              border: '1px solid var(--border)',
              borderRadius: '8px',
              padding: '3px',
              gap: 2,
            }}>
              <button
                type="button"
                onClick={() => setAgentFilter('ALL')}
                style={{
                  padding: '5px 12px',
                  fontSize: 12,
                  fontWeight: 600,
                  borderRadius: '6px',
                  border: 'none',
                  cursor: 'pointer',
                  background: agentFilter === 'ALL' ? '#FFFFFF' : 'transparent',
                  color: agentFilter === 'ALL' ? '#0F172A' : '#64748B',
                  boxShadow: agentFilter === 'ALL' ? '0 1px 2px rgba(0,0,0,0.08)' : 'none',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  transition: 'all 0.15s ease',
                }}
              >
                <span>👥 All Team Leads</span>
                <span style={{ fontSize: 10.5, background: agentFilter === 'ALL' ? '#F1F5F9' : '#E2E8F0', padding: '1px 6px', borderRadius: 9999, color: '#475569' }}>
                  {leads.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setAgentFilter(profile.id)}
                style={{
                  padding: '5px 12px',
                  fontSize: 12,
                  fontWeight: 600,
                  borderRadius: '6px',
                  border: 'none',
                  cursor: 'pointer',
                  background: agentFilter === profile.id ? '#FFFFFF' : 'transparent',
                  color: agentFilter === profile.id ? 'var(--accent)' : '#64748B',
                  boxShadow: agentFilter === profile.id ? '0 1px 2px rgba(0,0,0,0.08)' : 'none',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  transition: 'all 0.15s ease',
                }}
              >
                <span>👤 My Assigned Leads</span>
                <span style={{
                  fontSize: 10.5,
                  background: agentFilter === profile.id ? '#EFF6FF' : '#E2E8F0',
                  padding: '1px 6px',
                  borderRadius: 9999,
                  color: agentFilter === profile.id ? 'var(--accent)' : '#475569',
                  fontWeight: 700,
                }}>
                  {leads.filter((l) => l.assigned_agent_id === profile.id).length}
                </span>
              </button>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          {/* View Toggle */}
          <div style={{
            display: 'flex',
            backgroundColor: '#F1F5F9',
            border: '1px solid var(--border)',
            borderRadius: '6px',
            padding: '2px',
          }}>
            <button
              onClick={() => setView('kanban')}
              className={`btn btn-sm ${view === 'kanban' ? 'btn-primary' : 'btn-ghost'}`}
              style={{ padding: '4px 10px' }}
            >
              <Columns3 size={14} />
              <span>Board</span>
            </button>
            <button
              onClick={() => setView('table')}
              className={`btn btn-sm ${view === 'table' ? 'btn-primary' : 'btn-ghost'}`}
              style={{ padding: '4px 10px' }}
            >
              <LayoutList size={14} />
              <span>List</span>
            </button>
          </div>

          <button
            onClick={() => fetchLeads()}
            className="btn btn-outline btn-sm"
            title="Refresh Leads"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          </button>

          {isLeadManager && (
            <button
              onClick={handleExportXLSX}
              disabled={exporting || leads.length === 0}
              className="btn btn-outline btn-sm"
              title="Export leads to Excel spreadsheet"
              style={{ display: 'flex', alignItems: 'center', gap: 5 }}
            >
              <Download size={14} />
              <span>{exporting ? 'Exporting...' : 'Export XLSX'}</span>
            </button>
          )}

          {isLeadManager && (
            <button
              onClick={() => router.push('/leads/import')}
              className="btn btn-outline btn-sm"
              title="Import Spreadsheet"
            >
              <span>Import XLSX</span>
            </button>
          )}

          <button
            onClick={() => setShowAddModal(true)}
            className="btn btn-primary btn-sm"
          >
            <Plus size={14} />
            <span>Add lead</span>
          </button>
        </div>
      </div>

      <div className="page-body">
        {/* Filter Bar */}
        <div className="card mb-6" style={{ padding: '12px 16px', display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          {/* Search */}
          <div style={{ position: 'relative', flex: '1 1 220px' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }} />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search leads by name, phone, city..."
              className="form-input"
              style={{ paddingLeft: '32px', fontSize: 13 }}
            />
            {search && (
              <button
                onClick={() => setSearch('')}
                style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: '#94A3B8', cursor: 'pointer' }}
              >
                <X size={13} />
              </button>
            )}
          </div>

          {/* Month & Custom Date Range Filter */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', position: 'relative' }}>
              <select
                value={monthFilter}
                onChange={(e) => {
                  const val = e.target.value
                  setMonthFilter(val)
                  if (val !== 'CUSTOM') {
                    setCustomStartDate('')
                    setCustomEndDate('')
                  }
                }}
                className="form-select"
                style={{
                  width: 'auto',
                  fontSize: 12.5,
                  fontWeight: monthFilter !== 'ALL' ? 600 : 400,
                  color: monthFilter !== 'ALL' ? '#1D4ED8' : '#334155',
                  borderColor: monthFilter !== 'ALL' ? '#93C5FD' : 'var(--border)',
                  backgroundColor: monthFilter !== 'ALL' ? '#EFF6FF' : '#FFFFFF',
                }}
              >
                <option value="ALL">📅 All Dates</option>
                <optgroup label="Calendar Months">
                  {availableMonths.map((m) => (
                    <option key={m} value={m}>
                      {formatMonthLabel(m)}
                    </option>
                  ))}
                </optgroup>
                <option value="CUSTOM">🗓️ Custom Date Range...</option>
              </select>
            </div>

            {/* Custom Date Range Pickers (shown when Custom Date Range is selected) */}
            {monthFilter === 'CUSTOM' && (
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  backgroundColor: '#EFF6FF',
                  padding: '3px 8px',
                  borderRadius: '6px',
                  border: '1px solid #93C5FD',
                  fontSize: '12px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <span style={{ fontSize: '11px', color: '#1E40AF', fontWeight: 600 }}>From:</span>
                  <input
                    type="date"
                    value={customStartDate}
                    onChange={(e) => setCustomStartDate(e.target.value)}
                    max={customEndDate || undefined}
                    className="form-input"
                    style={{
                      padding: '2px 6px',
                      fontSize: '12px',
                      height: '28px',
                      width: '130px',
                      backgroundColor: '#FFFFFF',
                      borderColor: '#BFDBFE',
                      color: '#0F172A',
                    }}
                  />
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <span style={{ fontSize: '11px', color: '#1E40AF', fontWeight: 600 }}>To:</span>
                  <input
                    type="date"
                    value={customEndDate}
                    onChange={(e) => setCustomEndDate(e.target.value)}
                    min={customStartDate || undefined}
                    className="form-input"
                    style={{
                      padding: '2px 6px',
                      fontSize: '12px',
                      height: '28px',
                      width: '130px',
                      backgroundColor: '#FFFFFF',
                      borderColor: '#BFDBFE',
                      color: '#0F172A',
                    }}
                  />
                </div>
                {(customStartDate || customEndDate) && (
                  <button
                    type="button"
                    onClick={() => {
                      setCustomStartDate('')
                      setCustomEndDate('')
                    }}
                    title="Clear date range"
                    style={{
                      border: 'none',
                      background: 'none',
                      color: '#64748B',
                      cursor: 'pointer',
                      padding: '2px',
                      display: 'flex',
                      alignItems: 'center',
                    }}
                  >
                    <X size={13} />
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Stage Filter */}
          <select
            value={stageFilter}
            onChange={(e) => setStageFilter(e.target.value)}
            className="form-select"
            style={{ width: 'auto', fontSize: 12.5 }}
          >
            <option value="ALL">All stages</option>
            {stages.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>

          {/* Agent Filter (Admin & Sales Manager) */}
          {isLeadManager && (
            <select
              value={agentFilter}
              onChange={(e) => setAgentFilter(e.target.value)}
              className="form-select"
              style={{
                width: 'auto',
                fontSize: 12.5,
                fontWeight: agentFilter !== 'ALL' ? 600 : 400,
                color: agentFilter !== 'ALL' ? '#1D4ED8' : '#334155',
                borderColor: agentFilter !== 'ALL' ? '#93C5FD' : 'var(--border)',
                backgroundColor: agentFilter !== 'ALL' ? '#EFF6FF' : '#FFFFFF',
              }}
            >
              <option value="ALL">All agents</option>
              <option value={profile.id}>★ Assigned to Me ({profile.name})</option>
              <option value="UNASSIGNED">Unassigned</option>
              {agents.filter((a) => a.id !== profile.id).map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          )}

          {/* Client Category Filter */}
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="form-select"
            style={{ width: 'auto', fontSize: 12.5 }}
          >
            <option value="ALL">All categories</option>
            {CLIENT_CATEGORIES.map((cat) => (
              <option key={cat.value} value={cat.value}>
                {cat.label}
              </option>
            ))}
          </select>

          {/* Budget Tier Filter */}
          <select
            value={budgetTierFilter}
            onChange={(e) => setBudgetTierFilter(e.target.value)}
            className="form-select"
            style={{ width: 'auto', fontSize: 12.5 }}
          >
            <option value="ALL">All budgets</option>
            <optgroup label="CRM Budget Tiers">
              {BUDGET_TIERS.map((tier) => (
                <option key={tier.value} value={tier.value}>
                  {tier.label}
                </option>
              ))}
            </optgroup>
            <optgroup label="EOI Budget Tiers">
              {EOI_BUDGET_TIERS.map((tier) => (
                <option key={tier} value={tier}>
                  {tier}
                </option>
              ))}
            </optgroup>
          </select>

          {/* Investment Purpose Filter */}
          <select
            value={purposeFilter}
            onChange={(e) => setPurposeFilter(e.target.value)}
            className="form-select"
            style={{ width: 'auto', fontSize: 12.5 }}
          >
            <option value="ALL">All purposes</option>
            {INVESTMENT_PURPOSES.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>

          {/* Planning Timeline Filter */}
          <select
            value={timelineFilter}
            onChange={(e) => setTimelineFilter(e.target.value)}
            className="form-select"
            style={{ width: 'auto', fontSize: 12.5 }}
          >
            <option value="ALL">All timelines</option>
            {PLANNING_TIMELINES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          {/* Source Filter */}
          <select
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value)}
            className="form-select"
            style={{ width: 'auto', fontSize: 12.5 }}
          >
            <option value="ALL">All sources</option>
            <option value="EOI_FORM">🎯 EOI Landing Page</option>
            <option value="AI_AGENT">✨ AI Property Advisor</option>
            <option value="MANUAL">Manual Entry</option>
            <option value="WHATSAPP">WhatsApp</option>
            <option value="META_ADS">Meta Ads</option>
            <option value="TIKTOK">TikTok</option>
            <option value="SNAPCHAT">Snapchat</option>
            <option value="WEBSITE_FORM">Website Form</option>
            <option value="PROPERTY_INQUIRY">Project Inquiry</option>
            <option value="BROCHURE_DOWNLOAD">Brochure Download</option>
            <option value="XLSX_IMPORT">Excel Import</option>
          </select>

          {/* Priority / Repeat Filter Toggle */}
          <button
            type="button"
            onClick={() => setPriorityOnly((prev) => !prev)}
            className="btn btn-sm"
            style={{
              fontSize: 12.5,
              fontWeight: priorityOnly ? 700 : 500,
              backgroundColor: priorityOnly ? '#FEF2F2' : '#FFFFFF',
              color: priorityOnly ? '#DC2626' : '#334155',
              border: `1px solid ${priorityOnly ? '#FCA5A5' : 'var(--border)'}`,
              borderRadius: '8px',
              padding: '0.4rem 0.7rem',
              cursor: 'pointer',
            }}
          >
            🔥 Priority / Repeat
          </button>

          {/* Sort By */}
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="form-select"
            style={{
              width: 'auto',
              fontSize: 12.5,
              fontWeight: sortBy !== 'NEWEST' ? 600 : 400,
              color: sortBy !== 'NEWEST' ? '#7C3AED' : '#334155',
              borderColor: sortBy !== 'NEWEST' ? '#C4B5FD' : 'var(--border)',
              backgroundColor: sortBy !== 'NEWEST' ? '#F5F3FF' : '#FFFFFF',
            }}
          >
            <option value="NEWEST">Sort: Newest First</option>
            <option value="PRIORITY">🔥 Sort: Priority &amp; Latest Action</option>
            <option value="AI_SCORE">✨ Sort: AI Score (Highest First)</option>
            <option value="VALUE">💰 Sort: Deal Value (High to Low)</option>
          </select>
        </div>

        {/* Board or Table or Loading */}
        {loading && leads.length === 0 ? (
          <LogoLoader size={44} text="Loading leads pipeline..." />
        ) : view === 'kanban' ? (
          <KanbanBoard
            leads={sortedLeads}
            stages={stages}
            profile={profile}
            onLeadMoved={fetchLeads}
            onOptimisticMove={handleOptimisticLeadMove}
            onFollowupScheduled={handleFollowupScheduled}
            pendingFollowupLeadIds={pendingFollowupLeadIds}
          />
        ) : (
          <LeadsTable
            leads={sortedLeads}
            stages={stages}
            agents={agents}
            isAdmin={isAdmin}
            canBulkManage={isLeadManager}
            onRefresh={fetchLeads}
          />
        )}
      </div>

      {/* Add Lead Modal */}
      {showAddModal && (
        <AddLeadModal
          stages={stages}
          agents={agents}
          projects={projects}
          campaigns={campaigns}
          currentUserId={profile.id}
          userRole={profile.role}
          onClose={() => {
            setShowAddModal(false)
            if (initialSearchParams?.action || initialSearchParams?.new) {
              router.replace('/leads')
            }
          }}
          onSuccess={() => {
            setShowAddModal(false)
            if (initialSearchParams?.action || initialSearchParams?.new) {
              router.replace('/leads')
            }
            fetchLeads()
          }}
        />
      )}
    </div>
  )
}
