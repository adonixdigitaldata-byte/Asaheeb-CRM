'use client'

import React, { useState } from 'react'
import {
  X,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Flag,
  CheckCircle2,
  Loader2,
  MessageCircle,
  ExternalLink,
} from 'lucide-react'
import type { Project } from '@/types/database'
import {
  FAQ_CATEGORIES,
  MESSAGE_CATEGORIES,
  PROCEDURE_CATEGORIES,
  type ProjectObjection,
  type SalesBookFaq,
  type SalesBookFlag,
  type SalesBookMessage,
  type SalesBookProcedure,
  type SalesBookProjectNote,
  type SalesBookTargetType,
} from '@/types/salesBook'

const PLACEHOLDERS = [
  '{{client_name}}',
  '{{agent_name}}',
  '{{agent_phone}}',
  '{{project_name}}',
  '{{starting_price}}',
  '{{brochure_url}}',
]

// ---------------------------------------------------------------------------
// 1. Project Sales Notes Modal
// ---------------------------------------------------------------------------
export function ProjectNoteModal({
  project,
  existingNote,
  onClose,
  onSave,
}: {
  project: Project
  existingNote?: SalesBookProjectNote
  onClose: () => void
  onSave: (payload: {
    project_id: string
    payment_summary: string
    selling_points: string[]
    objections: ProjectObjection[]
    internal_notes: string
  }) => Promise<void>
}) {
  const [paymentSummary, setPaymentSummary] = useState(
    existingNote?.payment_summary ?? project.payment_terms_en ?? ''
  )
  const [sellingPoints, setSellingPoints] = useState<string[]>(
    existingNote?.selling_points?.length ? existingNote.selling_points : ['']
  )
  const [objections, setObjections] = useState<ProjectObjection[]>(
    existingNote?.objections?.length ? existingNote.objections : []
  )
  const [internalNotes, setInternalNotes] = useState(
    existingNote?.internal_notes ?? ''
  )
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      await onSave({
        project_id: project.id,
        payment_summary: paymentSummary.trim(),
        selling_points: sellingPoints.map((s) => s.trim()).filter(Boolean),
        objections: objections.filter(
          (o) => o.objection.trim() || o.rebuttal.trim()
        ),
        internal_notes: internalNotes.trim(),
      })
      onClose()
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="sb-modal-backdrop">
      <div className="sb-modal">
        <div className="sb-modal-header">
          <div>
            <h3 style={{ fontSize: 16, fontWeight: 700 }}>
              Edit Sales Notes — {project.name_en}
            </h3>
            <p style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
              Internal sales-only cheat sheet layered on top of synced project specs.
            </p>
          </div>
          <button type="button" onClick={onClose} className="sb-icon-btn">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="sb-modal-body">
          <div>
            <label className="sb-section-label" style={{ display: 'block' }}>
              Payment Plan Quick Summary
            </label>
            <textarea
              rows={2}
              value={paymentSummary}
              onChange={(e) => setPaymentSummary(e.target.value)}
              placeholder="e.g., 10% Booking, 40% during construction, 50% on handover"
              className="sb-textarea"
            />
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
              <label className="sb-section-label" style={{ marginBottom: 0 }}>
                Key Selling Points (Call Hooks)
              </label>
              <button
                type="button"
                onClick={() => setSellingPoints([...sellingPoints, ''])}
                className="btn btn-ghost btn-sm"
                style={{ color: 'var(--accent)' }}
              >
                <Plus size={14} /> Add Point
              </button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {sellingPoints.map((pt, idx) => (
                <div key={idx} style={{ display: 'flex', gap: 8 }}>
                  <input
                    type="text"
                    value={pt}
                    onChange={(e) => {
                      const next = [...sellingPoints]
                      next[idx] = e.target.value
                      setSellingPoints(next)
                    }}
                    placeholder={`Selling point #${idx + 1}`}
                    className="sb-input"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setSellingPoints(sellingPoints.filter((_, i) => i !== idx))
                    }
                    className="sb-icon-btn"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
              <label className="sb-section-label" style={{ marginBottom: 0 }}>
                Common Objections & Rebuttals
              </label>
              <button
                type="button"
                onClick={() =>
                  setObjections([...objections, { objection: '', rebuttal: '' }])
                }
                className="btn btn-ghost btn-sm"
                style={{ color: 'var(--accent)' }}
              >
                <Plus size={14} /> Add Objection
              </button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {objections.map((obj, idx) => (
                <div
                  key={idx}
                  style={{
                    padding: 12,
                    borderRadius: 8,
                    border: '1px solid var(--border)',
                    background: '#FAFAFA',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                  }}
                >
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <input
                      type="text"
                      value={obj.objection}
                      onChange={(e) => {
                        const next = [...objections]
                        next[idx] = { ...next[idx], objection: e.target.value }
                        setObjections(next)
                      }}
                      placeholder="Client objection (e.g., Price per sqm is high)"
                      className="sb-input"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setObjections(objections.filter((_, i) => i !== idx))
                      }
                      className="sb-icon-btn"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                  <textarea
                    rows={2}
                    value={obj.rebuttal}
                    onChange={(e) => {
                      const next = [...objections]
                      next[idx] = { ...next[idx], rebuttal: e.target.value }
                      setObjections(next)
                    }}
                    placeholder="Recommended sales rebuttal..."
                    className="sb-textarea"
                  />
                </div>
              ))}
            </div>
          </div>

          <div>
            <label className="sb-section-label" style={{ display: 'block' }}>
              Internal Team Notes (Availability, Target Buyer, Commission Tips)
            </label>
            <textarea
              rows={3}
              value={internalNotes}
              onChange={(e) => setInternalNotes(e.target.value)}
              placeholder="Internal notes visible only to Asaheeb sales staff..."
              className="sb-textarea"
            />
          </div>

          <div className="sb-modal-footer">
            <button type="button" onClick={onClose} className="btn btn-outline">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn btn-primary">
              {saving && <Loader2 size={14} className="spin" />}
              Save Sales Notes
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// 2. Quick Message Editor Modal
// ---------------------------------------------------------------------------
export function MessageEditorModal({
  projects,
  existing,
  onClose,
  onSave,
}: {
  projects: Project[]
  existing?: SalesBookMessage | null
  onClose: () => void
  onSave: (payload: {
    id?: string
    title: string
    category: string
    project_id: string | null
    body_en: string
    body_ar: string
  }) => Promise<void>
}) {
  const [title, setTitle] = useState(existing?.title ?? '')
  const [category, setCategory] = useState(
    existing?.category ?? MESSAGE_CATEGORIES[0]
  )
  const [projectId, setProjectId] = useState<string>(existing?.project_id ?? '')
  const [bodyEn, setBodyEn] = useState(existing?.body_en ?? '')
  const [bodyAr, setBodyAr] = useState(existing?.body_ar ?? '')
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim() || !bodyEn.trim()) return
    setSaving(true)
    try {
      await onSave({
        id: existing?.id,
        title: title.trim(),
        category,
        project_id: projectId || null,
        body_en: bodyEn.trim(),
        body_ar: bodyAr.trim(),
      })
      onClose()
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="sb-modal-backdrop">
      <div className="sb-modal">
        <div className="sb-modal-header">
          <h3 style={{ fontSize: 16, fontWeight: 700 }}>
            {existing ? 'Edit Quick Message' : 'Add Quick Message'}
          </h3>
          <button type="button" onClick={onClose} className="sb-icon-btn">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="sb-modal-body">
          <div className="sb-form-grid-2">
            <div>
              <label className="sb-section-label" style={{ display: 'block' }}>
                Title *
              </label>
              <input
                required
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Itlala Towers Brochure Intro"
                className="sb-input"
              />
            </div>
            <div>
              <label className="sb-section-label" style={{ display: 'block' }}>
                Stage / Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="sb-select"
              >
                {MESSAGE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="sb-section-label" style={{ display: 'block' }}>
              Linked Project (Optional)
            </label>
            <select
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
              className="sb-select"
            >
              <option value="">General (All Projects)</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name_en} ({p.city_en})
                </option>
              ))}
            </select>
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6, marginBottom: 6 }}>
              <label className="sb-section-label" style={{ marginBottom: 0 }}>
                Message (English — Primary) *
              </label>
              <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                {PLACEHOLDERS.map((ph) => (
                  <button
                    key={ph}
                    type="button"
                    onClick={() => setBodyEn((prev) => `${prev}${prev ? ' ' : ''}${ph}`)}
                    style={{
                      padding: '2px 6px',
                      fontSize: 11,
                      fontFamily: 'monospace',
                      background: '#F4F4F5',
                      border: '1px solid var(--border)',
                      borderRadius: 4,
                      color: 'var(--text-primary)',
                    }}
                    title="Click to insert placeholder"
                  >
                    {ph}
                  </button>
                ))}
              </div>
            </div>
            <textarea
              required
              rows={5}
              value={bodyEn}
              onChange={(e) => setBodyEn(e.target.value)}
              placeholder="Write WhatsApp-ready message..."
              className="sb-textarea"
            />
          </div>

          <div>
            <label className="sb-section-label" style={{ display: 'block' }}>
              Message (Arabic — Optional)
            </label>
            <textarea
              rows={4}
              dir="rtl"
              value={bodyAr}
              onChange={(e) => setBodyAr(e.target.value)}
              placeholder="اختياري: اكتب نص الرسالة بالعربية..."
              className="sb-textarea"
            />
          </div>

          <div className="sb-modal-footer">
            <button type="button" onClick={onClose} className="btn btn-outline">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn btn-primary">
              {saving && <Loader2 size={14} className="spin" />}
              {existing ? 'Update Message' : 'Create Message'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// 3. FAQ Editor Modal
// ---------------------------------------------------------------------------
export function FaqEditorModal({
  projects,
  existing,
  onClose,
  onSave,
}: {
  projects: Project[]
  existing?: SalesBookFaq | null
  onClose: () => void
  onSave: (payload: {
    id?: string
    category: string
    project_id: string | null
    question_en: string
    answer_en: string
    question_ar: string
    answer_ar: string
    tags: string[]
  }) => Promise<void>
}) {
  const [category, setCategory] = useState(
    existing?.category ?? FAQ_CATEGORIES[0]
  )
  const [projectId, setProjectId] = useState(existing?.project_id ?? '')
  const [questionEn, setQuestionEn] = useState(existing?.question_en ?? '')
  const [answerEn, setAnswerEn] = useState(existing?.answer_en ?? '')
  const [questionAr, setQuestionAr] = useState(existing?.question_ar ?? '')
  const [answerAr, setAnswerAr] = useState(existing?.answer_ar ?? '')
  const [tagsStr, setTagsStr] = useState((existing?.tags ?? []).join(', '))
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!questionEn.trim() || !answerEn.trim()) return
    setSaving(true)
    try {
      await onSave({
        id: existing?.id,
        category,
        project_id: projectId || null,
        question_en: questionEn.trim(),
        answer_en: answerEn.trim(),
        question_ar: questionAr.trim(),
        answer_ar: answerAr.trim(),
        tags: tagsStr
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
      })
      onClose()
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="sb-modal-backdrop">
      <div className="sb-modal">
        <div className="sb-modal-header">
          <h3 style={{ fontSize: 16, fontWeight: 700 }}>
            {existing ? 'Edit FAQ' : 'Add FAQ'}
          </h3>
          <button type="button" onClick={onClose} className="sb-icon-btn">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="sb-modal-body">
          <div className="sb-form-grid-2">
            <div>
              <label className="sb-section-label" style={{ display: 'block' }}>
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="sb-select"
              >
                {FAQ_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="sb-section-label" style={{ display: 'block' }}>
                Linked Project (Optional)
              </label>
              <select
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                className="sb-select"
              >
                <option value="">General (All Projects)</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name_en}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="sb-section-label" style={{ display: 'block' }}>
              Question (English — Primary) *
            </label>
            <input
              required
              type="text"
              value={questionEn}
              onChange={(e) => setQuestionEn(e.target.value)}
              placeholder="e.g., What is the booking deposit policy?"
              className="sb-input"
            />
          </div>

          <div>
            <label className="sb-section-label" style={{ display: 'block' }}>
              Answer (English — Primary) *
            </label>
            <textarea
              required
              rows={4}
              value={answerEn}
              onChange={(e) => setAnswerEn(e.target.value)}
              placeholder="Clear, accurate answer for sales reps..."
              className="sb-textarea"
            />
          </div>

          <div>
            <label className="sb-section-label" style={{ display: 'block' }}>
              Search Tags (comma separated)
            </label>
            <input
              type="text"
              value={tagsStr}
              onChange={(e) => setTagsStr(e.target.value)}
              placeholder="e.g., booking, deposit, refund"
              className="sb-input"
            />
          </div>

          <div style={{ paddingTop: 10, borderTop: '1px solid var(--border)', display: 'flex', flexDirection: 'column', gap: 10 }}>
            <span className="sb-section-label" style={{ marginBottom: 0 }}>
              Arabic Translation (Optional)
            </span>
            <input
              type="text"
              dir="rtl"
              value={questionAr}
              onChange={(e) => setQuestionAr(e.target.value)}
              placeholder="السؤال بالعربية (اختياري)"
              className="sb-input"
            />
            <textarea
              rows={3}
              dir="rtl"
              value={answerAr}
              onChange={(e) => setAnswerAr(e.target.value)}
              placeholder="الإجابة بالعربية (اختياري)"
              className="sb-textarea"
            />
          </div>

          <div className="sb-modal-footer">
            <button type="button" onClick={onClose} className="btn btn-outline">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn btn-primary">
              {saving && <Loader2 size={14} className="spin" />}
              {existing ? 'Update FAQ' : 'Create FAQ'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// 4. Procedure & Steps Editor Modal
// ---------------------------------------------------------------------------
interface EditableStep {
  title: string
  details: string
  tip: string
  crm_link: string
}

export function ProcedureEditorModal({
  existing,
  onClose,
  onSave,
}: {
  existing?: SalesBookProcedure | null
  onClose: () => void
  onSave: (payload: {
    id?: string
    category: string
    title: string
    description: string
    steps: EditableStep[]
  }) => Promise<void>
}) {
  const [category, setCategory] = useState(
    existing?.category ?? PROCEDURE_CATEGORIES[0]
  )
  const [title, setTitle] = useState(existing?.title ?? '')
  const [description, setDescription] = useState(existing?.description ?? '')
  const [steps, setSteps] = useState<EditableStep[]>(
    existing?.steps?.length
      ? existing.steps.map((s) => ({
          title: s.title,
          details: s.details,
          tip: s.tip ?? '',
          crm_link: s.crm_link ?? '',
        }))
      : [{ title: '', details: '', tip: '', crm_link: '' }]
  )
  const [saving, setSaving] = useState(false)

  const moveStep = (index: number, dir: -1 | 1) => {
    const target = index + dir
    if (target < 0 || target >= steps.length) return
    const next = [...steps]
    const temp = next[index]
    next[index] = next[target]
    next[target] = temp
    setSteps(next)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return
    const validSteps = steps.filter((s) => s.title.trim() && s.details.trim())
    if (validSteps.length === 0) return
    setSaving(true)
    try {
      await onSave({
        id: existing?.id,
        category,
        title: title.trim(),
        description: description.trim(),
        steps: validSteps,
      })
      onClose()
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="sb-modal-backdrop">
      <div className="sb-modal lg">
        <div className="sb-modal-header">
          <h3 style={{ fontSize: 16, fontWeight: 700 }}>
            {existing ? 'Edit Procedure Playbook' : 'Add Procedure Playbook'}
          </h3>
          <button type="button" onClick={onClose} className="sb-icon-btn">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="sb-modal-body">
          <div className="sb-form-grid-2">
            <div>
              <label className="sb-section-label" style={{ display: 'block' }}>
                Playbook Title *
              </label>
              <input
                required
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Unit Reservation & Booking Flow"
                className="sb-input"
              />
            </div>
            <div>
              <label className="sb-section-label" style={{ display: 'block' }}>
                Workflow Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="sb-select"
              >
                {PROCEDURE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="sb-section-label" style={{ display: 'block' }}>
              Short Description
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="When and why reps follow this procedure..."
              className="sb-input"
            />
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <label className="sb-section-label" style={{ marginBottom: 0 }}>
                Procedure Steps *
              </label>
              <button
                type="button"
                onClick={() =>
                  setSteps([
                    ...steps,
                    { title: '', details: '', tip: '', crm_link: '' },
                  ])
                }
                className="btn btn-ghost btn-sm"
                style={{ color: 'var(--accent)' }}
              >
                <Plus size={14} /> Add Step
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {steps.map((step, idx) => (
                <div
                  key={idx}
                  style={{
                    padding: 12,
                    borderRadius: 10,
                    border: '1px solid var(--border)',
                    background: '#FAFAFA',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span className="badge badge-accent">Step {idx + 1}</span>
                    <div style={{ display: 'flex', gap: 4 }}>
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveStep(idx, -1)}
                        className="sb-icon-btn"
                        title="Move up"
                      >
                        <ArrowUp size={15} />
                      </button>
                      <button
                        type="button"
                        disabled={idx === steps.length - 1}
                        onClick={() => moveStep(idx, 1)}
                        className="sb-icon-btn"
                        title="Move down"
                      >
                        <ArrowDown size={15} />
                      </button>
                      {steps.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setSteps(steps.filter((_, i) => i !== idx))
                          }
                          className="sb-icon-btn"
                          title="Remove step"
                        >
                          <Trash2 size={15} />
                        </button>
                      )}
                    </div>
                  </div>

                  <input
                    required
                    type="text"
                    value={step.title}
                    onChange={(e) => {
                      const next = [...steps]
                      next[idx] = { ...next[idx], title: e.target.value }
                      setSteps(next)
                    }}
                    placeholder="Step title (e.g., Verify unit availability)"
                    className="sb-input"
                  />

                  <textarea
                    required
                    rows={2}
                    value={step.details}
                    onChange={(e) => {
                      const next = [...steps]
                      next[idx] = { ...next[idx], details: e.target.value }
                      setSteps(next)
                    }}
                    placeholder="Detailed instructions..."
                    className="sb-textarea"
                  />

                  <div className="sb-form-grid-2" style={{ gap: 8 }}>
                    <input
                      type="text"
                      value={step.tip}
                      onChange={(e) => {
                        const next = [...steps]
                        next[idx] = { ...next[idx], tip: e.target.value }
                        setSteps(next)
                      }}
                      placeholder="Pro tip / watch out (optional)"
                      className="sb-input"
                    />
                    <input
                      type="text"
                      value={step.crm_link}
                      onChange={(e) => {
                        const next = [...steps]
                        next[idx] = { ...next[idx], crm_link: e.target.value }
                        setSteps(next)
                      }}
                      placeholder="CRM shortcut path (e.g., /consultations)"
                      className="sb-input"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="sb-modal-footer">
            <button type="button" onClick={onClose} className="btn btn-outline">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn btn-primary">
              {saving && <Loader2 size={14} className="spin" />}
              {existing ? 'Update Procedure' : 'Create Procedure'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// 5. Flag Outdated / Suggest Edit Modal (All Staff)
// ---------------------------------------------------------------------------
export function FlagModal({
  target,
  onClose,
  onSubmit,
}: {
  target: { type: SalesBookTargetType; id: string; title: string }
  onClose: () => void
  onSubmit: (note: string) => Promise<void>
}) {
  const [note, setNote] = useState('')
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!note.trim()) return
    setSaving(true)
    try {
      await onSubmit(note.trim())
      onClose()
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="sb-modal-backdrop">
      <div className="sb-modal sm">
        <div className="sb-modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Flag size={16} color="#D97706" />
            <h3 style={{ fontSize: 15, fontWeight: 700 }}>
              Flag Outdated / Suggest Edit
            </h3>
          </div>
          <button type="button" onClick={onClose} className="sb-icon-btn">
            <X size={18} />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="sb-modal-body">
          <p style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
            Item: <strong style={{ color: 'var(--text-primary)' }}>{target.title}</strong>
          </p>
          <textarea
            required
            rows={3}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="What needs to be updated or added?"
            className="sb-textarea"
          />
          <div className="sb-modal-footer">
            <button type="button" onClick={onClose} className="btn btn-outline">
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="btn btn-primary"
              style={{ backgroundColor: '#D97706', borderColor: '#D97706' }}
            >
              {saving && <Loader2 size={14} className="spin" />}
              Submit Flag
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// 6. Flags Review Queue Modal (Editors Only)
// ---------------------------------------------------------------------------
export function FlagsReviewModal({
  flags,
  onClose,
  onResolve,
}: {
  flags: SalesBookFlag[]
  onClose: () => void
  onResolve: (flagId: string) => Promise<void>
}) {
  const [resolvingId, setResolvingId] = useState<string | null>(null)

  return (
    <div className="sb-modal-backdrop">
      <div className="sb-modal">
        <div className="sb-modal-header">
          <div>
            <h3 style={{ fontSize: 16, fontWeight: 700 }}>
              Team Suggestions & Outdated Flags ({flags.length})
            </h3>
            <p style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
              Feedback submitted by frontline sales reps.
            </p>
          </div>
          <button type="button" onClick={onClose} className="sb-icon-btn">
            <X size={18} />
          </button>
        </div>

        <div className="sb-modal-body">
          {flags.length === 0 ? (
            <p style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: '24px 0', fontSize: 13 }}>
              All clear! No open flags to review.
            </p>
          ) : (
            flags.map((f) => (
              <div
                key={f.id}
                style={{
                  padding: 14,
                  borderRadius: 10,
                  border: '1px solid #FDE68A',
                  background: '#FFFBEB',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                  <div>
                    <span className="badge badge-warning" style={{ marginRight: 8, textTransform: 'uppercase' }}>
                      {f.target_type.replace('_', ' ')}
                    </span>
                    <strong style={{ fontSize: 13.5 }}>
                      {f.target_title || 'Sales Book Item'}
                    </strong>
                  </div>
                  <button
                    type="button"
                    disabled={resolvingId === f.id}
                    onClick={async () => {
                      setResolvingId(f.id)
                      try {
                        await onResolve(f.id)
                      } finally {
                        setResolvingId(null)
                      }
                    }}
                    className="btn btn-sm"
                    style={{
                      background: '#DCFCE7',
                      color: '#15803D',
                      border: '1px solid #BBF7D0',
                    }}
                  >
                    {resolvingId === f.id ? (
                      <Loader2 size={13} className="spin" />
                    ) : (
                      <CheckCircle2 size={13} />
                    )}
                    Mark Resolved
                  </button>
                </div>
                <p style={{ fontSize: 13, color: 'var(--text-primary)' }}>{f.note}</p>
                <p style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                  Flagged by {f.created_by_name || 'Team Member'} •{' '}
                  {new Date(f.created_at).toLocaleDateString()}
                </p>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// 7. Send on WhatsApp Modal
// ---------------------------------------------------------------------------
function normalizeKsaPhone(raw: string): string {
  const digits = raw.replace(/[^\d]/g, '')
  if (!digits) return ''
  if (digits.startsWith('00')) return digits.slice(2)
  if (digits.startsWith('05') && digits.length === 10) {
    return `966${digits.slice(1)}`
  }
  if (digits.startsWith('5') && digits.length === 9) {
    return `966${digits}`
  }
  return digits
}

export function WhatsAppSendModal({
  title,
  initialMessage,
  onClose,
}: {
  title: string
  initialMessage: string
  onClose: () => void
}) {
  const [phone, setPhone] = useState('')
  const [message, setMessage] = useState(initialMessage)

  const normalized = normalizeKsaPhone(phone)

  const handleOpen = (e: React.FormEvent) => {
    e.preventDefault()
    if (!normalized) return
    const url = `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`
    window.open(url, '_blank', 'noopener,noreferrer')
    onClose()
  }

  return (
    <div className="sb-modal-backdrop" onClick={onClose}>
      <div className="sb-modal sm" onClick={(e) => e.stopPropagation()}>
        <div className="sb-modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <MessageCircle size={18} color="#16A34A" />
            <div>
              <h3 style={{ fontSize: 15, fontWeight: 700 }}>Send via WhatsApp</h3>
              <p style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>{title}</p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="sb-icon-btn">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleOpen} className="sb-modal-body">
          <div>
            <label className="sb-section-label" style={{ display: 'block' }}>
              Client Phone Number *
            </label>
            <input
              required
              autoFocus
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="e.g., 0501234567 or +966501234567"
              className="sb-input"
            />
            {normalized && (
              <p style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 4 }}>
                Will open WhatsApp for: <strong>+{normalized}</strong>
              </p>
            )}
          </div>

          <div>
            <label className="sb-section-label" style={{ display: 'block' }}>
              Message Preview (Editable)
            </label>
            <textarea
              required
              rows={6}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="sb-textarea"
            />
          </div>

          <div className="sb-modal-footer">
            <button type="button" onClick={onClose} className="btn btn-outline">
              Cancel
            </button>
            <button
              type="submit"
              disabled={!normalized}
              className="btn btn-primary"
              style={{ backgroundColor: '#16A34A', borderColor: '#16A34A' }}
            >
              <ExternalLink size={14} />
              Open WhatsApp
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
