'use client'

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import {
  AlertTriangle,
  BookOpen,
  Building2,
  Calculator,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  Edit2,
  ExternalLink,
  FileDown,
  Flag,
  HelpCircle,
  ListChecks,
  Loader2,
  MessageCircle,
  MessageSquareText,
  Pin,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import Pagination from '@/components/Pagination'
import type { Profile, Project } from '@/types/database'
import {
  FAQ_CATEGORIES,
  MESSAGE_CATEGORIES,
  PROCEDURE_CATEGORIES,
  type SalesBookFaq,
  type SalesBookFlag,
  type SalesBookMessage,
  type SalesBookPin,
  type SalesBookProcedure,
  type SalesBookProjectNote,
  type SalesBookTab,
  type SalesBookTargetType,
} from '@/types/salesBook'
import {
  canEditSalesBook,
  fetchSalesBookBundle,
  fillMessagePlaceholders,
} from '@/lib/salesBook'
import {
  FaqEditorModal,
  FlagModal,
  FlagsReviewModal,
  MessageEditorModal,
  ProcedureEditorModal,
  ProjectNoteModal,
  WhatsAppSendModal,
} from './SalesBookModals'
import SalesBookCalculators from './SalesBookCalculators'
import AccessDelegationModal from '@/components/AccessDelegationModal'
import './sales-book.css'

const WEBSITE_URL =
  process.env.NEXT_PUBLIC_WEBSITE_URL || 'https://asaheebrealestate.com'

export default function SalesBookView({ profile }: { profile: Profile }) {
  const supabase = useMemo(() => createClient(), [])
  const isEditor = canEditSalesBook(profile)
  const searchInputRef = useRef<HTMLInputElement>(null)

  const [loading, setLoading] = useState(true)
  const [setupWarning, setSetupWarning] = useState<string | null>(null)

  const [projects, setProjects] = useState<Project[]>([])
  const [projectNotes, setProjectNotes] = useState<SalesBookProjectNote[]>([])
  const [messages, setMessages] = useState<SalesBookMessage[]>([])
  const [faqs, setFaqs] = useState<SalesBookFaq[]>([])
  const [procedures, setProcedures] = useState<SalesBookProcedure[]>([])
  const [flags, setFlags] = useState<SalesBookFlag[]>([])
  const [pins, setPins] = useState<SalesBookPin[]>([])

  const [activeTab, setActiveTab] = useState<SalesBookTab>('projects')
  const [searchQuery, setSearchQuery] = useState('')
  const [copiedId, setCopiedId] = useState<string | null>(null)

  // Filters
  const [projectCityFilter, setProjectCityFilter] = useState('ALL')
  const [expandedProjectId, setExpandedProjectId] = useState<string | null>(null)

  const [msgCategoryFilter, setMsgCategoryFilter] = useState('ALL')
  const [msgProjectFilter, setMsgProjectFilter] = useState('ALL')
  const [quickClientName, setQuickClientName] = useState('')
  const [showArabicIds, setShowArabicIds] = useState<Record<string, boolean>>({})

  const [faqCategoryFilter, setFaqCategoryFilter] = useState('ALL')
  const [expandedFaqIds, setExpandedFaqIds] = useState<Record<string, boolean>>({})

  const [procCategoryFilter, setProcCategoryFilter] = useState('ALL')
  const [expandedProcId, setExpandedProcId] = useState<string | null>(null)

  // Pagination per section
  const [projectsPage, setProjectsPage] = useState(1)
  const [projectsPageSize, setProjectsPageSize] = useState(10)
  const [messagesPage, setMessagesPage] = useState(1)
  const [messagesPageSize, setMessagesPageSize] = useState(10)
  const [faqsPage, setFaqsPage] = useState(1)
  const [faqsPageSize, setFaqsPageSize] = useState(10)
  const [procsPage, setProcsPage] = useState(1)
  const [procsPageSize, setProcsPageSize] = useState(10)

  // Modals
  const [addMenuOpen, setAddMenuOpen] = useState(false)
  const addMenuRef = useRef<HTMLDivElement>(null)
  const [editingProjectNote, setEditingProjectNote] = useState<Project | null>(null)
  const [editingMessage, setEditingMessage] = useState<SalesBookMessage | null | undefined>(undefined)
  const [editingFaq, setEditingFaq] = useState<SalesBookFaq | null | undefined>(undefined)
  const [editingProcedure, setEditingProcedure] = useState<SalesBookProcedure | null | undefined>(undefined)
  const [flagTarget, setFlagTarget] = useState<{
    type: SalesBookTargetType
    id: string
    title: string
  } | null>(null)
  const [flagsModalOpen, setFlagsModalOpen] = useState(false)
  const [editorsModalOpen, setEditorsModalOpen] = useState(false)
  const [whatsAppTarget, setWhatsAppTarget] = useState<{
    title: string
    message: string
  } | null>(null)

  const loadData = useCallback(async () => {
    setLoading(true)
    setSetupWarning(null)
    try {
      const bundle = await fetchSalesBookBundle(supabase, profile.id)
      setProjects(bundle.projects)
      setProjectNotes(bundle.projectNotes)
      setMessages(bundle.messages)
      setFaqs(bundle.faqs)
      setProcedures(bundle.procedures)
      setFlags(bundle.flags)
      setPins(bundle.pins)
      if (bundle.procedures.length > 0) {
        setExpandedProcId((prev) => prev ?? bundle.procedures[0].id)
      }
    } catch (err) {
      console.error('Sales Book load error:', err)
      setSetupWarning(
        'Could not load Sales Book tables. Please ensure add_sales_book.sql has been executed in Supabase.'
      )
    } finally {
      setLoading(false)
    }
  }, [supabase, profile.id])

  useEffect(() => {
    loadData()
  }, [loadData])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        searchInputRef.current?.focus()
      } else if (e.key === 'Escape') {
        setAddMenuOpen(false)
      }
    }
    const onPointerDown = (e: MouseEvent) => {
      if (addMenuRef.current && !addMenuRef.current.contains(e.target as Node)) {
        setAddMenuOpen(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('mousedown', onPointerDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('mousedown', onPointerDown)
    }
  }, [])

  const copyText = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedId(id)
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800)
    } catch {
      // ignore clipboard errors
    }
  }

  const projectMap = useMemo(() => {
    const m = new Map<string, Project>()
    for (const p of projects) m.set(p.id, p)
    return m
  }, [projects])

  const projectNoteMap = useMemo(() => {
    const m = new Map<string, SalesBookProjectNote>()
    for (const n of projectNotes) m.set(n.project_id, n)
    return m
  }, [projectNotes])

  const cities = useMemo(() => {
    const set = new Set<string>()
    for (const p of projects) {
      if (p.city_en) set.add(p.city_en)
    }
    return Array.from(set).sort()
  }, [projects])

  const isPinned = (type: 'message' | 'faq' | 'procedure', id: string) =>
    pins.some((p) => p.target_type === type && p.target_id === id)

  const togglePin = async (type: 'message' | 'faq' | 'procedure', id: string) => {
    const existing = pins.find((p) => p.target_type === type && p.target_id === id)
    if (existing) {
      setPins((prev) => prev.filter((p) => p.id !== existing.id))
      await supabase.from('sales_book_pins').delete().eq('id', existing.id)
    } else {
      const { data } = await supabase
        .from('sales_book_pins')
        .insert({ user_id: profile.id, target_type: type, target_id: id })
        .select()
        .single()
      if (data) setPins((prev) => [...prev, data as SalesBookPin])
    }
  }

  const q = searchQuery.trim().toLowerCase()

  const filteredProjects = useMemo(() => {
    return projects.filter((p) => {
      if (projectCityFilter !== 'ALL' && p.city_en !== projectCityFilter) return false
      if (!q) return true
      const note = projectNoteMap.get(p.id)
      const haystack = [
        p.name_en,
        p.name_ar,
        p.developer_en,
        p.city_en,
        p.district_en,
        p.type_en,
        p.starting_price_en,
        note?.payment_summary,
        note?.internal_notes,
        ...(note?.selling_points ?? []),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
      return haystack.includes(q)
    })
  }, [projects, projectCityFilter, q, projectNoteMap])

  const filteredMessages = useMemo(() => {
    return messages.filter((m) => {
      if (msgCategoryFilter !== 'ALL' && m.category !== msgCategoryFilter) return false
      if (msgProjectFilter === 'GENERAL' && m.project_id) return false
      if (
        msgProjectFilter !== 'ALL' &&
        msgProjectFilter !== 'GENERAL' &&
        m.project_id !== msgProjectFilter
      ) {
        return false
      }
      if (!q) return true
      const projName = m.project_id ? projectMap.get(m.project_id)?.name_en : ''
      return `${m.title} ${m.category} ${m.body_en} ${m.body_ar ?? ''} ${projName ?? ''}`
        .toLowerCase()
        .includes(q)
    })
  }, [messages, msgCategoryFilter, msgProjectFilter, q, projectMap])

  const filteredFaqs = useMemo(() => {
    return faqs.filter((f) => {
      if (faqCategoryFilter !== 'ALL' && f.category !== faqCategoryFilter) return false
      if (!q) return true
      const projName = f.project_id ? projectMap.get(f.project_id)?.name_en : ''
      return `${f.question_en} ${f.answer_en} ${f.category} ${f.tags.join(' ')} ${projName ?? ''}`
        .toLowerCase()
        .includes(q)
    })
  }, [faqs, faqCategoryFilter, q, projectMap])

  const filteredProcedures = useMemo(() => {
    return procedures.filter((p) => {
      if (procCategoryFilter !== 'ALL' && p.category !== procCategoryFilter) return false
      if (!q) return true
      const stepsText = p.steps.map((s) => `${s.title} ${s.details} ${s.tip ?? ''}`).join(' ')
      return `${p.title} ${p.description ?? ''} ${p.category} ${stepsText}`
        .toLowerCase()
        .includes(q)
    })
  }, [procedures, procCategoryFilter, q])

  // Reset pagination when search or filters change
  useEffect(() => {
    setProjectsPage(1)
    setMessagesPage(1)
    setFaqsPage(1)
    setProcsPage(1)
  }, [q, projectCityFilter, msgCategoryFilter, msgProjectFilter, faqCategoryFilter, procCategoryFilter])

  const paginatedProjects = useMemo(() => {
    const start = (projectsPage - 1) * projectsPageSize
    return filteredProjects.slice(start, start + projectsPageSize)
  }, [filteredProjects, projectsPage, projectsPageSize])

  const paginatedMessages = useMemo(() => {
    const start = (messagesPage - 1) * messagesPageSize
    return filteredMessages.slice(start, start + messagesPageSize)
  }, [filteredMessages, messagesPage, messagesPageSize])

  const paginatedFaqs = useMemo(() => {
    const start = (faqsPage - 1) * faqsPageSize
    return filteredFaqs.slice(start, start + faqsPageSize)
  }, [filteredFaqs, faqsPage, faqsPageSize])

  const paginatedProcedures = useMemo(() => {
    const start = (procsPage - 1) * procsPageSize
    return filteredProcedures.slice(start, start + procsPageSize)
  }, [filteredProcedures, procsPage, procsPageSize])

  // Save Handlers
  const handleSaveProjectNote = async (payload: {
    project_id: string
    payment_summary: string
    selling_points: string[]
    objections: { objection: string; rebuttal: string }[]
    internal_notes: string
  }) => {
    const { data, error } = await supabase
      .from('sales_book_project_notes')
      .upsert({
        ...payload,
        updated_by: profile.id,
        updated_by_name: profile.name,
        updated_at: new Date().toISOString(),
      })
      .select()
      .single()

    if (!error && data) {
      setProjectNotes((prev) => {
        const filtered = prev.filter((n) => n.project_id !== payload.project_id)
        return [...filtered, data as SalesBookProjectNote]
      })
    }
  }

  const handleSaveMessage = async (payload: {
    id?: string
    title: string
    category: string
    project_id: string | null
    body_en: string
    body_ar: string
  }) => {
    if (payload.id) {
      const { data, error } = await supabase
        .from('sales_book_messages')
        .update({
          title: payload.title,
          category: payload.category,
          project_id: payload.project_id,
          body_en: payload.body_en,
          body_ar: payload.body_ar || null,
          updated_by: profile.id,
          updated_by_name: profile.name,
          updated_at: new Date().toISOString(),
        })
        .eq('id', payload.id)
        .select()
        .single()
      if (!error && data) {
        setMessages((prev) =>
          prev.map((m) => (m.id === payload.id ? (data as SalesBookMessage) : m))
        )
      }
    } else {
      const { data, error } = await supabase
        .from('sales_book_messages')
        .insert({
          title: payload.title,
          category: payload.category,
          project_id: payload.project_id,
          body_en: payload.body_en,
          body_ar: payload.body_ar || null,
          created_by: profile.id,
          updated_by: profile.id,
          updated_by_name: profile.name,
        })
        .select()
        .single()
      if (!error && data) {
        setMessages((prev) => [...prev, data as SalesBookMessage])
      }
    }
  }

  const handleDeleteMessage = async (id: string) => {
    if (!window.confirm('Archive this Quick Message?')) return
    await supabase.from('sales_book_messages').update({ is_active: false }).eq('id', id)
    setMessages((prev) => prev.filter((m) => m.id !== id))
  }

  const handleSaveFaq = async (payload: {
    id?: string
    category: string
    project_id: string | null
    question_en: string
    answer_en: string
    question_ar: string
    answer_ar: string
    tags: string[]
  }) => {
    if (payload.id) {
      const { data, error } = await supabase
        .from('sales_book_faqs')
        .update({
          category: payload.category,
          project_id: payload.project_id,
          question_en: payload.question_en,
          answer_en: payload.answer_en,
          question_ar: payload.question_ar || null,
          answer_ar: payload.answer_ar || null,
          tags: payload.tags,
          updated_by: profile.id,
          updated_by_name: profile.name,
          updated_at: new Date().toISOString(),
        })
        .eq('id', payload.id)
        .select()
        .single()
      if (!error && data) {
        setFaqs((prev) => prev.map((f) => (f.id === payload.id ? (data as SalesBookFaq) : f)))
      }
    } else {
      const { data, error } = await supabase
        .from('sales_book_faqs')
        .insert({
          category: payload.category,
          project_id: payload.project_id,
          question_en: payload.question_en,
          answer_en: payload.answer_en,
          question_ar: payload.question_ar || null,
          answer_ar: payload.answer_ar || null,
          tags: payload.tags,
          created_by: profile.id,
          updated_by: profile.id,
          updated_by_name: profile.name,
        })
        .select()
        .single()
      if (!error && data) {
        setFaqs((prev) => [...prev, data as SalesBookFaq])
      }
    }
  }

  const handleDeleteFaq = async (id: string) => {
    if (!window.confirm('Archive this FAQ?')) return
    await supabase.from('sales_book_faqs').update({ is_active: false }).eq('id', id)
    setFaqs((prev) => prev.filter((f) => f.id !== id))
  }

  const handleSaveProcedure = async (payload: {
    id?: string
    category: string
    title: string
    description: string
    steps: { title: string; details: string; tip: string; crm_link: string }[]
  }) => {
    let procId = payload.id
    if (procId) {
      await supabase
        .from('sales_book_procedures')
        .update({
          category: payload.category,
          title: payload.title,
          description: payload.description || null,
          updated_by: profile.id,
          updated_by_name: profile.name,
          updated_at: new Date().toISOString(),
        })
        .eq('id', procId)
      await supabase.from('sales_book_procedure_steps').delete().eq('procedure_id', procId)
    } else {
      const { data } = await supabase
        .from('sales_book_procedures')
        .insert({
          category: payload.category,
          title: payload.title,
          description: payload.description || null,
          created_by: profile.id,
          updated_by: profile.id,
          updated_by_name: profile.name,
        })
        .select()
        .single()
      procId = data?.id
    }

    if (procId) {
      const stepRows = payload.steps.map((s, idx) => ({
        procedure_id: procId,
        step_number: idx + 1,
        title: s.title.trim(),
        details: s.details.trim(),
        tip: s.tip.trim() || null,
        crm_link: s.crm_link.trim() || null,
      }))
      await supabase.from('sales_book_procedure_steps').insert(stepRows)
      await loadData()
      setExpandedProcId(procId)
    }
  }

  const handleDeleteProcedure = async (id: string) => {
    if (!window.confirm('Archive this Procedure Playbook?')) return
    await supabase.from('sales_book_procedures').update({ is_active: false }).eq('id', id)
    setProcedures((prev) => prev.filter((p) => p.id !== id))
  }

  const handleSubmitFlag = async (note: string) => {
    if (!flagTarget) return
    const { data } = await supabase
      .from('sales_book_flags')
      .insert({
        target_type: flagTarget.type,
        target_id: flagTarget.id,
        target_title: flagTarget.title,
        note,
        status: 'open',
        created_by: profile.id,
        created_by_name: profile.name,
      })
      .select()
      .single()
    if (data) setFlags((prev) => [data as SalesBookFlag, ...prev])
  }

  const handleResolveFlag = async (flagId: string) => {
    await supabase
      .from('sales_book_flags')
      .update({
        status: 'resolved',
        resolved_by: profile.id,
        resolved_at: new Date().toISOString(),
      })
      .eq('id', flagId)
    setFlags((prev) => prev.filter((f) => f.id !== flagId))
  }

  return (
    <div className="sb-wrap">
      {/* Header */}
      <div className="sb-header">
        <div className="sb-title-group">
          <div className="sb-title-icon">
            <BookOpen size={20} />
          </div>
          <div>
            <h1 className="sb-title">Sales Book</h1>
            <p className="sb-subtitle">
              Project cheat sheets, WhatsApp quick messages, editable FAQs & sales playbooks.
            </p>
          </div>
        </div>

        <div className="sb-actions">
          {profile.role === 'ADMIN' && (
            <button
              type="button"
              onClick={() => setEditorsModalOpen(true)}
              className="btn btn-outline btn-sm"
            >
              <ShieldCheck size={14} />
              <span>Manage Editors</span>
            </button>
          )}

          {isEditor && (
            <button
              type="button"
              onClick={() => setFlagsModalOpen(true)}
              className="btn btn-outline btn-sm"
              style={
                flags.length > 0
                  ? {
                      backgroundColor: '#FFFBEB',
                      borderColor: '#FDE68A',
                      color: '#B45309',
                    }
                  : undefined
              }
            >
              <Flag size={14} />
              <span>Needs Review ({flags.length})</span>
            </button>
          )}

          <button
            type="button"
            onClick={loadData}
            disabled={loading}
            className="btn btn-outline btn-sm"
          >
            <RefreshCw size={14} className={loading ? 'spin' : ''} />
            <span>Refresh</span>
          </button>

          {isEditor && (
            <div className="sb-dropdown" ref={addMenuRef}>
              <button
                type="button"
                onClick={() => setAddMenuOpen((o) => !o)}
                className="btn btn-primary btn-sm"
              >
                <Plus size={14} />
                <span>Add Entry</span>
                <ChevronDown size={14} />
              </button>
              {addMenuOpen && (
                <div className="sb-dropdown-menu">
                  <button
                    type="button"
                    onClick={() => {
                      setAddMenuOpen(false)
                      setEditingMessage(null)
                    }}
                    className="sb-dropdown-item"
                  >
                    <MessageSquareText size={15} /> Quick Message
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAddMenuOpen(false)
                      setEditingFaq(null)
                    }}
                    className="sb-dropdown-item"
                  >
                    <HelpCircle size={15} /> FAQ / Objection
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAddMenuOpen(false)
                      setEditingProcedure(null)
                    }}
                    className="sb-dropdown-item"
                  >
                    <ListChecks size={15} /> Procedure Playbook
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {setupWarning && (
        <div
          style={{
            padding: 14,
            borderRadius: 10,
            background: '#FFFBEB',
            border: '1px solid #FDE68A',
            display: 'flex',
            gap: 10,
            fontSize: 13,
            color: '#92400E',
          }}
        >
          <AlertTriangle size={18} color="#D97706" style={{ flexShrink: 0 }} />
          <div>
            <strong>Database Setup Required:</strong> {setupWarning}
          </div>
        </div>
      )}

      {/* Global Search */}
      <div className="sb-search-box">
        <Search size={16} className="sb-search-icon" />
        <input
          ref={searchInputRef}
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search projects, WhatsApp messages, FAQs, or procedure steps... (Ctrl+K)"
          className="sb-search-input"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            className="sb-search-clear"
          >
            <X size={14} /> Clear
          </button>
        )}
      </div>

      {/* Pinned Strip */}
      {pins.length > 0 && (
        <div className="sb-pinned-bar">
          <span className="sb-pinned-label">
            <Pin size={13} /> Pinned:
          </span>
          {pins.map((pin) => {
            if (pin.target_type === 'message') {
              const msg = messages.find((m) => m.id === pin.target_id)
              if (!msg) return null
              const proj = msg.project_id ? projectMap.get(msg.project_id) : null
              const filled = fillMessagePlaceholders(msg.body_en, {
                clientName: quickClientName,
                agentName: profile.name,
                agentPhone: profile.phone ?? '',
                project: proj,
              })
              return (
                <button
                  key={pin.id}
                  type="button"
                  onClick={() => copyText(`pin-${msg.id}`, filled)}
                  className="sb-pin-chip"
                  title="Click to copy message"
                >
                  {copiedId === `pin-${msg.id}` ? (
                    <Check size={12} color="#16A34A" />
                  ) : (
                    <Copy size={12} color="var(--accent)" />
                  )}
                  {msg.title}
                </button>
              )
            }
            if (pin.target_type === 'faq') {
              const faq = faqs.find((f) => f.id === pin.target_id)
              if (!faq) return null
              return (
                <button
                  key={pin.id}
                  type="button"
                  onClick={() => {
                    setActiveTab('faqs')
                    setExpandedFaqIds((prev) => ({ ...prev, [faq.id]: true }))
                  }}
                  className="sb-pin-chip"
                >
                  <HelpCircle size={12} color="var(--accent)" />
                  {faq.question_en.slice(0, 36)}
                  {faq.question_en.length > 36 ? '...' : ''}
                </button>
              )
            }
            const proc = procedures.find((p) => p.id === pin.target_id)
            if (!proc) return null
            return (
              <button
                key={pin.id}
                type="button"
                onClick={() => {
                  setActiveTab('procedures')
                  setExpandedProcId(proc.id)
                }}
                className="sb-pin-chip"
              >
                <ListChecks size={12} color="var(--accent)" />
                {proc.title}
              </button>
            )
          })}
        </div>
      )}

      {/* 4 Main Tabs */}
      <div className="sb-tabs">
        {(
          [
            {
              key: 'projects',
              label: 'Projects Cheat Sheet',
              icon: Building2,
              count: filteredProjects.length,
            },
            {
              key: 'messages',
              label: 'Quick Messages',
              icon: MessageSquareText,
              count: filteredMessages.length,
            },
            {
              key: 'faqs',
              label: 'FAQs & Objections',
              icon: HelpCircle,
              count: filteredFaqs.length,
            },
            {
              key: 'procedures',
              label: 'Procedures & Playbooks',
              icon: ListChecks,
              count: filteredProcedures.length,
            },
            {
              key: 'calculators',
              label: 'Quick Calculators',
              icon: Calculator,
              count: 3,
            },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon
          const active = activeTab === tab.key
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`sb-tab ${active ? 'active' : ''}`}
            >
              <Icon size={16} />
              <span>{tab.label}</span>
              <span className="sb-tab-count">{tab.count}</span>
            </button>
          )
        })}
      </div>

      {/* Content */}
      {loading ? (
        <div className="sb-empty" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 8 }}>
          <Loader2 size={18} className="spin" color="var(--accent)" />
          <span>Loading Sales Book...</span>
        </div>
      ) : (
        <>
          {/* TAB 1: PROJECTS CHEAT SHEET */}
          {activeTab === 'projects' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="sb-pills">
                <button
                  type="button"
                  onClick={() => setProjectCityFilter('ALL')}
                  className={`sb-pill ${projectCityFilter === 'ALL' ? 'active' : ''}`}
                >
                  All Cities
                </button>
                {cities.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setProjectCityFilter(c)}
                    className={`sb-pill ${projectCityFilter === c ? 'active' : ''}`}
                  >
                    {c}
                  </button>
                ))}
              </div>

              {filteredProjects.length === 0 ? (
                <div className="sb-empty">No matching projects found.</div>
              ) : (
                <>
                  <div className="sb-grid-2">
                    {paginatedProjects.map((project) => {
                    const note = projectNoteMap.get(project.id)
                    const isExpanded = expandedProjectId === project.id
                    const brochure = project.brochure_url_en || project.brochure_url
                    const linkedMsgsCount = messages.filter(
                      (m) => m.project_id === project.id
                    ).length

                    return (
                      <div key={project.id} className="sb-card">
                        <div className="sb-card-body">
                          <div className="sb-card-head">
                            <div>
                              <h3 className="sb-card-title">{project.name_en}</h3>
                              <p className="sb-card-sub">
                                {project.developer_en ? `${project.developer_en} • ` : ''}
                                {project.district_en}, {project.city_en}
                              </p>
                            </div>
                            {project.status_en && (
                              <span className="badge badge-success" style={{ flexShrink: 0 }}>
                                {project.status_en}
                              </span>
                            )}
                          </div>

                          <div className="sb-specs-grid">
                            <div>
                              <span className="sb-spec-label">Starting Price</span>
                              <span className="sb-spec-val">
                                {project.starting_price_en ||
                                  project.price_range_en ||
                                  'On Request'}
                              </span>
                            </div>
                            <div>
                              <span className="sb-spec-label">Delivery</span>
                              <span className="sb-spec-val">
                                {project.expected_delivery_en || 'TBA'}
                              </span>
                            </div>
                            <div>
                              <span className="sb-spec-label">Type / Units</span>
                              <span className="sb-spec-val">
                                {project.type_en || 'Residential'}
                                {project.units_count_en
                                  ? ` (${project.units_count_en})`
                                  : ''}
                              </span>
                            </div>
                          </div>

                          {project.foreign_eligibility_en && (
                            <div className="sb-eligibility">
                              <strong>Foreign Eligibility:</strong>{' '}
                              {project.foreign_eligibility_en}
                            </div>
                          )}

                          <div className="sb-card-actions">
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedProjectId(isExpanded ? null : project.id)
                              }
                              className="btn btn-sm"
                              style={{
                                background: 'var(--accent-light)',
                                color: 'var(--accent)',
                                border: '1px solid #C7D2FE',
                              }}
                            >
                              {isExpanded ? (
                                <ChevronDown size={14} />
                              ) : (
                                <ChevronRight size={14} />
                              )}
                              {isExpanded ? 'Hide Sales Notes' : 'Sales Cheat Sheet'}
                            </button>

                            {brochure && (
                              <button
                                type="button"
                                onClick={() =>
                                  copyText(`broch-${project.id}`, brochure)
                                }
                                className="btn btn-outline btn-sm"
                              >
                                {copiedId === `broch-${project.id}` ? (
                                  <Check size={14} color="#16A34A" />
                                ) : (
                                  <FileDown size={14} />
                                )}
                                {copiedId === `broch-${project.id}`
                                  ? 'Brochure Copied'
                                  : 'Copy Brochure'}
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => {
                                setMsgProjectFilter(project.id)
                                setActiveTab('messages')
                              }}
                              className="btn btn-outline btn-sm"
                            >
                              <MessageSquareText size={14} />
                              Quick Msgs ({linkedMsgsCount})
                            </button>

                            <a
                              href={`${WEBSITE_URL}/projects/${project.id}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="btn btn-outline btn-sm"
                              title="Open full project page"
                            >
                              <ExternalLink size={14} />
                              View Project
                            </a>

                            {isEditor && (
                              <button
                                type="button"
                                onClick={() => setEditingProjectNote(project)}
                                className="btn btn-outline btn-sm"
                              >
                                <Edit2 size={14} /> Edit Notes
                              </button>
                            )}
                          </div>
                        </div>

                        {isExpanded && (
                          <div className="sb-expanded-panel">
                            <div>
                              <div className="sb-section-label">
                                Payment Plan Summary
                              </div>
                              <p style={{ fontSize: 12.5, color: 'var(--text-primary)' }}>
                                {note?.payment_summary ||
                                  project.payment_terms_en ||
                                  'No payment summary added yet.'}
                              </p>
                            </div>

                            <div>
                              <div className="sb-section-label">
                                Key Selling Points
                              </div>
                              {note?.selling_points?.length ? (
                                <ul style={{ paddingLeft: 18, fontSize: 12.5, display: 'flex', flexDirection: 'column', gap: 4 }}>
                                  {note.selling_points.map((sp, idx) => (
                                    <li key={idx}>{sp}</li>
                                  ))}
                                </ul>
                              ) : project.highlights_en?.length ? (
                                <ul style={{ paddingLeft: 18, fontSize: 12.5, display: 'flex', flexDirection: 'column', gap: 4 }}>
                                  {project.highlights_en.slice(0, 5).map((h, idx) => (
                                    <li key={idx}>{h}</li>
                                  ))}
                                </ul>
                              ) : (
                                <p style={{ fontSize: 12, color: 'var(--text-tertiary)', fontStyle: 'italic' }}>
                                  No selling points added yet.
                                </p>
                              )}
                            </div>

                            {note?.objections && note.objections.length > 0 && (
                              <div>
                                <div className="sb-section-label">
                                  Common Objections & Rebuttals
                                </div>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                                  {note.objections.map((obj, idx) => (
                                    <div
                                      key={idx}
                                      style={{
                                        padding: 10,
                                        background: '#FFFFFF',
                                        borderRadius: 8,
                                        border: '1px solid var(--border)',
                                        fontSize: 12.5,
                                      }}
                                    >
                                      <strong>“{obj.objection}”</strong>
                                      <p style={{ color: 'var(--text-secondary)', marginTop: 4 }}>
                                        {obj.rebuttal}
                                      </p>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}

                            {(note?.internal_notes || project.expected_commission_en) && (
                              <div
                                style={{
                                  padding: 10,
                                  borderRadius: 8,
                                  background: '#FFFBEB',
                                  border: '1px solid #FDE68A',
                                  fontSize: 12.5,
                                  color: '#92400E',
                                }}
                              >
                                <strong style={{ display: 'block', marginBottom: 2 }}>
                                  Internal Sales Notes:
                                </strong>
                                {project.expected_commission_en && (
                                  <p>Commission: {project.expected_commission_en}</p>
                                )}
                                {note?.internal_notes && <p>{note.internal_notes}</p>}
                              </div>
                            )}

                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11.5, color: 'var(--text-tertiary)' }}>
                              <span>
                                {note?.updated_by_name
                                  ? `Updated by ${note.updated_by_name} • ${new Date(
                                      note.updated_at
                                    ).toLocaleDateString()}`
                                  : 'Synced from Projects CMS'}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  setFlagTarget({
                                    type: 'project_note',
                                    id: project.id,
                                    title: `Project Notes: ${project.name_en}`,
                                  })
                                }
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: 4,
                                  background: 'transparent',
                                  border: 'none',
                                  color: '#B45309',
                                  fontSize: 11.5,
                                }}
                              >
                                <Flag size={12} /> Flag Outdated
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    )
                  })}
                  </div>
                  <Pagination
                    currentPage={projectsPage}
                    totalItems={filteredProjects.length}
                    pageSize={projectsPageSize}
                    onPageChange={setProjectsPage}
                    onPageSizeChange={(size) => {
                      setProjectsPageSize(size)
                      setProjectsPage(1)
                    }}
                    pageSizeOptions={[10, 20, 40, 100]}
                    itemLabel="projects"
                  />
                </>
              )}
            </div>
          )}

          {/* TAB 2: QUICK MESSAGES */}
          {activeTab === 'messages' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div
                className="sb-card"
                style={{ padding: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}
              >
                <div className="sb-pills">
                  <button
                    type="button"
                    onClick={() => setMsgCategoryFilter('ALL')}
                    className={`sb-pill ${msgCategoryFilter === 'ALL' ? 'active' : ''}`}
                  >
                    All Stages
                  </button>
                  {MESSAGE_CATEGORIES.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setMsgCategoryFilter(c)}
                      className={`sb-pill ${msgCategoryFilter === c ? 'active' : ''}`}
                    >
                      {c}
                    </button>
                  ))}
                </div>

                <div className="sb-msg-filters-right">
                  <select
                    value={msgProjectFilter}
                    onChange={(e) => setMsgProjectFilter(e.target.value)}
                    className="sb-select"
                    style={{ width: 185 }}
                  >
                    <option value="ALL">All Projects</option>
                    <option value="GENERAL">General (Non-Project)</option>
                    {projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name_en}
                      </option>
                    ))}
                  </select>

                  <input
                    type="text"
                    value={quickClientName}
                    onChange={(e) => setQuickClientName(e.target.value)}
                    placeholder="Client name (auto-fills)"
                    className="sb-input"
                    style={{ width: 170 }}
                  />
                </div>
              </div>

              {filteredMessages.length === 0 ? (
                <div className="sb-empty">No quick messages match your filter.</div>
              ) : (
                <>
                  <div className="sb-grid-2">
                    {paginatedMessages.map((msg) => {
                    const proj = msg.project_id ? projectMap.get(msg.project_id) : null
                    const showAr = Boolean(showArabicIds[msg.id] && msg.body_ar)
                    const rawText = showAr ? msg.body_ar! : msg.body_en
                    const filledText = fillMessagePlaceholders(rawText, {
                      clientName: quickClientName,
                      agentName: profile.name,
                      agentPhone: profile.phone ?? '',
                      project: proj,
                    })
                    const pinned = isPinned('message', msg.id)

                    return (
                      <div key={msg.id} className="sb-card">
                        <div className="sb-card-body">
                          <div className="sb-card-head">
                            <div>
                              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 6 }}>
                                <span className="badge badge-accent">{msg.category}</span>
                                {proj && (
                                  <span className="badge badge-info">{proj.name_en}</span>
                                )}
                              </div>
                              <h3 style={{ fontSize: 14.5, fontWeight: 700 }}>{msg.title}</h3>
                            </div>

                            {msg.body_ar && (
                              <button
                                type="button"
                                onClick={() =>
                                  setShowArabicIds((prev) => ({
                                    ...prev,
                                    [msg.id]: !prev[msg.id],
                                  }))
                                }
                                className="btn btn-outline btn-sm"
                              >
                                {showAr ? 'EN' : 'AR'}
                              </button>
                            )}
                          </div>

                          <pre dir={showAr ? 'rtl' : 'ltr'} className="sb-pre-msg">
                            {filledText}
                          </pre>

                          <div className="sb-card-footer">
                            <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                              <button
                                type="button"
                                onClick={() => copyText(`msg-${msg.id}`, filledText)}
                                className="btn btn-primary btn-sm"
                              >
                                {copiedId === `msg-${msg.id}` ? (
                                  <Check size={14} />
                                ) : (
                                  <Copy size={14} />
                                )}
                                {copiedId === `msg-${msg.id}` ? 'Copied!' : 'Copy'}
                              </button>

                              <button
                                type="button"
                                onClick={() =>
                                  setWhatsAppTarget({
                                    title: msg.title,
                                    message: filledText,
                                  })
                                }
                                className="btn btn-sm"
                                style={{
                                  background: '#ECFDF5',
                                  color: '#15803D',
                                  border: '1px solid #BBF7D0',
                                }}
                                title="Open in WhatsApp"
                              >
                                <MessageCircle size={14} />
                                WhatsApp
                              </button>

                              <button
                                type="button"
                                onClick={() => togglePin('message', msg.id)}
                                className={`sb-icon-btn ${pinned ? 'pinned' : ''}`}
                                title={pinned ? 'Unpin' : 'Pin to top'}
                              >
                                <Pin size={15} />
                              </button>
                            </div>

                            <div style={{ display: 'flex', gap: 2 }}>
                              <button
                                type="button"
                                onClick={() =>
                                  setFlagTarget({
                                    type: 'message',
                                    id: msg.id,
                                    title: msg.title,
                                  })
                                }
                                className="sb-icon-btn"
                                title="Flag outdated / suggest edit"
                              >
                                <Flag size={14} />
                              </button>
                              {isEditor && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => setEditingMessage(msg)}
                                    className="sb-icon-btn"
                                    title="Edit"
                                  >
                                    <Edit2 size={14} />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteMessage(msg.id)}
                                    className="sb-icon-btn"
                                    title="Archive"
                                  >
                                    <Trash2 size={14} />
                                  </button>
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                  </div>
                  <Pagination
                    currentPage={messagesPage}
                    totalItems={filteredMessages.length}
                    pageSize={messagesPageSize}
                    onPageChange={setMessagesPage}
                    onPageSizeChange={(size) => {
                      setMessagesPageSize(size)
                      setMessagesPage(1)
                    }}
                    pageSizeOptions={[10, 20, 50]}
                    itemLabel="messages"
                  />
                </>
              )}
            </div>
          )}

          {/* TAB 3: FAQs & OBJECTIONS */}
          {activeTab === 'faqs' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="sb-pills">
                <button
                  type="button"
                  onClick={() => setFaqCategoryFilter('ALL')}
                  className={`sb-pill ${faqCategoryFilter === 'ALL' ? 'active' : ''}`}
                >
                  All Topics
                </button>
                {FAQ_CATEGORIES.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setFaqCategoryFilter(c)}
                    className={`sb-pill ${faqCategoryFilter === c ? 'active' : ''}`}
                  >
                    {c}
                  </button>
                ))}
              </div>

              {filteredFaqs.length === 0 ? (
                <div className="sb-empty">No FAQs match your search.</div>
              ) : (
                <>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {paginatedFaqs.map((faq) => {
                    const expanded = Boolean(expandedFaqIds[faq.id])
                    const pinned = isPinned('faq', faq.id)
                    const proj = faq.project_id ? projectMap.get(faq.project_id) : null
                    const showAr = Boolean(
                      showArabicIds[`faq-${faq.id}`] && faq.answer_ar
                    )

                    return (
                      <div key={faq.id} className="sb-card">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedFaqIds((prev) => ({
                              ...prev,
                              [faq.id]: !prev[faq.id],
                            }))
                          }
                          style={{
                            width: '100%',
                            padding: '14px 16px',
                            textAlign: 'left',
                            background: 'transparent',
                            border: 'none',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 12,
                          }}
                        >
                          <div>
                            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 4 }}>
                              <span className="badge badge-default">{faq.category}</span>
                              {proj && (
                                <span className="badge badge-info">{proj.name_en}</span>
                              )}
                            </div>
                            <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>
                              {showAr && faq.question_ar
                                ? faq.question_ar
                                : faq.question_en}
                            </div>
                          </div>
                          {expanded ? (
                            <ChevronDown size={16} color="var(--text-tertiary)" />
                          ) : (
                            <ChevronRight size={16} color="var(--text-tertiary)" />
                          )}
                        </button>

                        {expanded && (
                          <div className="sb-expanded-panel">
                            <p
                              dir={showAr ? 'rtl' : 'ltr'}
                              style={{ fontSize: 13.5, lineHeight: 1.6, whiteSpace: 'pre-line' }}
                            >
                              {showAr ? faq.answer_ar : faq.answer_en}
                            </p>

                            <div className="sb-card-footer">
                              <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                                <button
                                  type="button"
                                  onClick={() =>
                                    copyText(
                                      `faq-${faq.id}`,
                                      showAr ? faq.answer_ar! : faq.answer_en
                                    )
                                  }
                                  className="btn btn-primary btn-sm"
                                >
                                  {copiedId === `faq-${faq.id}` ? (
                                    <Check size={13} />
                                  ) : (
                                    <Copy size={13} />
                                  )}
                                  {copiedId === `faq-${faq.id}`
                                    ? 'Copied!'
                                    : 'Copy Answer'}
                                </button>

                                {faq.answer_ar && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setShowArabicIds((prev) => ({
                                        ...prev,
                                        [`faq-${faq.id}`]: !prev[`faq-${faq.id}`],
                                      }))
                                    }
                                    className="btn btn-outline btn-sm"
                                  >
                                    {showAr ? 'EN' : 'AR'}
                                  </button>
                                )}

                                <button
                                  type="button"
                                  onClick={() => togglePin('faq', faq.id)}
                                  className={`sb-icon-btn ${pinned ? 'pinned' : ''}`}
                                  title="Pin FAQ"
                                >
                                  <Pin size={14} />
                                </button>
                              </div>

                              <div style={{ display: 'flex', gap: 6, alignItems: 'center', fontSize: 11.5, color: 'var(--text-tertiary)' }}>
                                <span>
                                  {faq.updated_by_name
                                    ? `Updated by ${faq.updated_by_name} • ${new Date(
                                        faq.updated_at
                                      ).toLocaleDateString()}`
                                    : ''}
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setFlagTarget({
                                      type: 'faq',
                                      id: faq.id,
                                      title: faq.question_en,
                                    })
                                  }
                                  className="sb-icon-btn"
                                  title="Flag outdated"
                                >
                                  <Flag size={14} />
                                </button>
                                {isEditor && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => setEditingFaq(faq)}
                                      className="sb-icon-btn"
                                      title="Edit FAQ"
                                    >
                                      <Edit2 size={14} />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteFaq(faq.id)}
                                      className="sb-icon-btn"
                                      title="Archive FAQ"
                                    >
                                      <Trash2 size={14} />
                                    </button>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    )
                  })}
                  </div>
                  <Pagination
                    currentPage={faqsPage}
                    totalItems={filteredFaqs.length}
                    pageSize={faqsPageSize}
                    onPageChange={setFaqsPage}
                    onPageSizeChange={(size) => {
                      setFaqsPageSize(size)
                      setFaqsPage(1)
                    }}
                    pageSizeOptions={[10, 20, 50]}
                    itemLabel="FAQs"
                  />
                </>
              )}
            </div>
          )}

          {/* TAB 4: PROCEDURES & PLAYBOOKS */}
          {activeTab === 'procedures' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="sb-pills">
                <button
                  type="button"
                  onClick={() => setProcCategoryFilter('ALL')}
                  className={`sb-pill ${procCategoryFilter === 'ALL' ? 'active' : ''}`}
                >
                  All Workflows
                </button>
                {PROCEDURE_CATEGORIES.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setProcCategoryFilter(c)}
                    className={`sb-pill ${procCategoryFilter === c ? 'active' : ''}`}
                  >
                    {c}
                  </button>
                ))}
              </div>

              {filteredProcedures.length === 0 ? (
                <div className="sb-empty">No procedures match your search.</div>
              ) : (
                <>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    {paginatedProcedures.map((proc) => {
                    const isExpanded = expandedProcId === proc.id
                    const pinned = isPinned('procedure', proc.id)
                    return (
                      <div key={proc.id} className="sb-card">
                        <div
                          style={{
                            padding: '14px 16px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 12,
                          }}
                        >
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedProcId(isExpanded ? null : proc.id)
                            }
                            style={{
                              flex: 1,
                              textAlign: 'left',
                              background: 'transparent',
                              border: 'none',
                              display: 'flex',
                              alignItems: 'center',
                              gap: 12,
                            }}
                          >
                            {isExpanded ? (
                              <ChevronDown size={18} color="var(--accent)" />
                            ) : (
                              <ChevronRight size={18} color="var(--text-tertiary)" />
                            )}
                            <div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 2 }}>
                                <span className="badge badge-accent">{proc.category}</span>
                                <span style={{ fontSize: 12, color: 'var(--text-tertiary)' }}>
                                  {proc.steps.length} steps
                                </span>
                              </div>
                              <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)' }}>
                                {proc.title}
                              </div>
                              {proc.description && (
                                <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginTop: 2 }}>
                                  {proc.description}
                                </div>
                              )}
                            </div>
                          </button>

                          <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
                            <button
                              type="button"
                              onClick={() => togglePin('procedure', proc.id)}
                              className={`sb-icon-btn ${pinned ? 'pinned' : ''}`}
                              title="Pin Procedure"
                            >
                              <Pin size={15} />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setFlagTarget({
                                  type: 'procedure',
                                  id: proc.id,
                                  title: proc.title,
                                })
                              }
                              className="sb-icon-btn"
                              title="Flag outdated"
                            >
                              <Flag size={14} />
                            </button>
                            {isEditor && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => setEditingProcedure(proc)}
                                  className="sb-icon-btn"
                                  title="Edit Procedure"
                                >
                                  <Edit2 size={14} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteProcedure(proc.id)}
                                  className="sb-icon-btn"
                                  title="Archive Procedure"
                                >
                                  <Trash2 size={14} />
                                </button>
                              </>
                            )}
                          </div>
                        </div>

                        {isExpanded && (
                          <div className="sb-expanded-panel">
                            {proc.steps.map((step) => (
                              <div key={step.id} className="sb-proc-step">
                                <div className="sb-step-num">{step.step_number}</div>
                                <div style={{ flex: 1 }}>
                                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                                    <h4 style={{ fontSize: 13.5, fontWeight: 700 }}>
                                      {step.title}
                                    </h4>
                                    {step.crm_link && (
                                      <Link
                                        href={step.crm_link}
                                        className="badge badge-accent"
                                        style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
                                      >
                                        Open {step.crm_link}
                                        <ExternalLink size={11} />
                                      </Link>
                                    )}
                                  </div>
                                  <p style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginTop: 4, lineHeight: 1.55 }}>
                                    {step.details}
                                  </p>
                                  {step.tip && (
                                    <div className="sb-tip-box">
                                      <Sparkles size={14} style={{ flexShrink: 0, marginTop: 1 }} />
                                      <span>
                                        <strong>Tip:</strong> {step.tip}
                                      </span>
                                    </div>
                                  )}
                                </div>
                              </div>
                            ))}
                            {proc.updated_by_name && (
                              <p style={{ fontSize: 11.5, color: 'var(--text-tertiary)', textAlign: 'right' }}>
                                Last updated by {proc.updated_by_name} •{' '}
                                {new Date(proc.updated_at).toLocaleDateString()}
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    )
                  })}
                  </div>
                  <Pagination
                    currentPage={procsPage}
                    totalItems={filteredProcedures.length}
                    pageSize={procsPageSize}
                    onPageChange={setProcsPage}
                    onPageSizeChange={(size) => {
                      setProcsPageSize(size)
                      setProcsPage(1)
                    }}
                    pageSizeOptions={[10, 20, 50]}
                    itemLabel="procedures"
                  />
                </>
              )}
            </div>
          )}

          {/* TAB 5: QUICK CALCULATORS */}
          {activeTab === 'calculators' && <SalesBookCalculators />}
        </>
      )}

      {/* Modals */}
      {editingProjectNote && (
        <ProjectNoteModal
          project={editingProjectNote}
          existingNote={projectNoteMap.get(editingProjectNote.id)}
          onClose={() => setEditingProjectNote(null)}
          onSave={handleSaveProjectNote}
        />
      )}

      {editingMessage !== undefined && (
        <MessageEditorModal
          projects={projects}
          existing={editingMessage}
          onClose={() => setEditingMessage(undefined)}
          onSave={handleSaveMessage}
        />
      )}

      {editingFaq !== undefined && (
        <FaqEditorModal
          projects={projects}
          existing={editingFaq}
          onClose={() => setEditingFaq(undefined)}
          onSave={handleSaveFaq}
        />
      )}

      {editingProcedure !== undefined && (
        <ProcedureEditorModal
          existing={editingProcedure}
          onClose={() => setEditingProcedure(undefined)}
          onSave={handleSaveProcedure}
        />
      )}

      {flagTarget && (
        <FlagModal
          target={flagTarget}
          onClose={() => setFlagTarget(null)}
          onSubmit={handleSubmitFlag}
        />
      )}

      {flagsModalOpen && (
        <FlagsReviewModal
          flags={flags}
          onClose={() => setFlagsModalOpen(false)}
          onResolve={handleResolveFlag}
        />
      )}

      {editorsModalOpen && (
        <AccessDelegationModal
          permissionKey="can_edit_sales_book"
          title="Manage Sales Book Editors"
          description="Admins & Sales Managers always have edit access. Grant direct edit rights to senior reps here."
          onClose={() => setEditorsModalOpen(false)}
        />
      )}

      {whatsAppTarget && (
        <WhatsAppSendModal
          title={whatsAppTarget.title}
          initialMessage={whatsAppTarget.message}
          onClose={() => setWhatsAppTarget(null)}
        />
      )}
    </div>
  )
}
