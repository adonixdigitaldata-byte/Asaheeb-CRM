'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  Phone,
  Mail,
  ChevronRight,
  Trash2,
  CheckSquare,
  Square,
  Sparkles,
} from 'lucide-react'
import { getLeadSourceLabel, type Lead, type LeadStage } from '@/types/database'
import { formatCurrency, formatDate } from '@/lib/utils'
import ConfirmModal from '@/components/ConfirmModal'
import Pagination from '@/components/Pagination'

interface Props {
  leads: Lead[]
  stages: LeadStage[]
  agents: { id: string; name: string }[]
  isAdmin: boolean
  canBulkManage?: boolean
  onRefresh: () => void
}

export default function LeadsTable({
  leads,
  stages,
  agents,
  isAdmin,
  canBulkManage,
  onRefresh,
}: Props) {
  const allowBulk = canBulkManage ?? isAdmin
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [bulkAgentId, setBulkAgentId] = useState<string>('')
  const [loadingAction, setLoadingAction] = useState(false)
  const [showBulkDeleteModal, setShowBulkDeleteModal] = useState(false)
  const [leadToDelete, setLeadToDelete] = useState<{ id: string; name: string } | null>(null)

  // Sliced leads for pagination
  const totalPages = Math.ceil(leads.length / pageSize) || 1
  const effectivePage = Math.min(currentPage, totalPages)
  const displayedLeads = leads.slice((effectivePage - 1) * pageSize, effectivePage * pageSize)

  const allSelected = displayedLeads.length > 0 && displayedLeads.every((l) => selectedIds.includes(l.id))

  function toggleSelectAll() {
    if (allSelected) {
      setSelectedIds((prev) => prev.filter((id) => !displayedLeads.some((l) => l.id === id)))
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...displayedLeads.map((l) => l.id)])))
    }
  }

  function toggleSelectOne(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    )
  }

  async function handleBulkAssign() {
    if (!bulkAgentId || selectedIds.length === 0) return
    setLoadingAction(true)

    const res = await fetch('/api/leads/bulk-assign', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        leadIds: selectedIds,
        agentId: bulkAgentId,
      }),
    })

    if (res.ok) {
      setSelectedIds([])
      onRefresh()
    }
    setLoadingAction(false)
  }

  async function executeBulkDelete() {
    if (selectedIds.length === 0) return
    setLoadingAction(true)

    const res = await fetch('/api/leads/bulk-delete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ leadIds: selectedIds }),
    })

    if (res.ok) {
      setSelectedIds([])
      setShowBulkDeleteModal(false)
      onRefresh()
    } else {
      const data = await res.json().catch(() => ({}))
      alert(data.error || 'Failed to delete selected leads')
    }
    setLoadingAction(false)
  }

  async function executeSingleDelete() {
    if (!leadToDelete) return
    const deletedId = leadToDelete.id
    setLoadingAction(true)

    const res = await fetch('/api/leads/delete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ leadId: deletedId }),
    })

    if (res.ok) {
      setSelectedIds((prev) => prev.filter((id) => id !== deletedId))
      setLeadToDelete(null)
      onRefresh()
    } else {
      const data = await res.json().catch(() => ({}))
      alert(data.error || 'Failed to delete lead')
    }
    setLoadingAction(false)
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {/* Bulk Actions Bar */}
      {allowBulk && selectedIds.length > 0 && (
        <div style={{
          backgroundColor: '#EFF6FF',
          border: '1px solid #BFDBFE',
          borderRadius: 8,
          padding: '8px 14px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 10,
        }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: '#1E3A8A' }}>
            {selectedIds.length} lead{selectedIds.length > 1 ? 's' : ''} selected
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <select
              value={bulkAgentId}
              onChange={(e) => setBulkAgentId(e.target.value)}
              className="form-select"
              style={{ width: 'auto', padding: '4px 8px', fontSize: 12.5 }}
            >
              <option value="">Select Agent to Assign</option>
              {agents.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>

            <button
              onClick={handleBulkAssign}
              disabled={!bulkAgentId || loadingAction}
              className="btn btn-primary btn-sm"
            >
              Assign Selected
            </button>

            <button
              onClick={() => setShowBulkDeleteModal(true)}
              disabled={loadingAction}
              className="btn btn-danger btn-sm"
              style={{ display: 'flex', alignItems: 'center', gap: 5 }}
              title="Delete all selected leads"
            >
              <Trash2 size={13} />
              <span>Delete Selected</span>
            </button>
          </div>
        </div>
      )}

      {/* Table Container */}
      <div className="table-container" style={{ width: '100%', overflowX: 'auto' }}>
        <table className="crm-table" style={{ width: '100%', tableLayout: 'auto' }}>
          <thead>
            <tr>
              {allowBulk && (
                <th style={{ width: 32, textAlign: 'center', padding: '8px 6px' }}>
                  <button
                    onClick={toggleSelectAll}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748B', display: 'flex', alignItems: 'center' }}
                  >
                    {allSelected ? <CheckSquare size={16} /> : <Square size={16} />}
                  </button>
                </th>
              )}
              <th style={{ padding: '8px 10px' }}>Lead Name &amp; City</th>
              <th style={{ padding: '8px 10px' }}>Contact Info</th>
              <th style={{ padding: '8px 10px' }}>Stage</th>
              <th style={{ padding: '8px 10px' }}>Source</th>
              <th style={{ padding: '8px 10px' }}>Property</th>
              <th style={{ padding: '8px 10px' }}>Value</th>
              <th style={{ padding: '8px 10px' }}>Assigned Agent</th>
              <th style={{ padding: '8px 10px' }}>Created</th>
              <th style={{ textAlign: 'right', padding: '8px 10px', width: 60 }}>Action</th>
            </tr>
          </thead>

          <tbody>
            {displayedLeads.map((lead) => {
              const isSelected = selectedIds.includes(lead.id)
              return (
                <tr key={lead.id} style={{ backgroundColor: isSelected ? '#EFF6FF' : undefined }}>
                  {allowBulk && (
                    <td style={{ textAlign: 'center', padding: '8px 6px' }}>
                      <button
                        onClick={() => toggleSelectOne(lead.id)}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', color: isSelected ? '#1D4ED8' : '#94A3B8', display: 'flex', alignItems: 'center' }}
                      >
                        {isSelected ? <CheckSquare size={16} /> : <Square size={16} />}
                      </button>
                    </td>
                  )}

                  <td style={{ padding: '8px 10px' }}>
                    <Link
                      href={`/leads/${lead.id}`}
                      style={{ fontWeight: 700, fontSize: 13, color: '#0F172A', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '6px' }}
                      className="hover:text-blue-700 hover:underline"
                    >
                      <span>{lead.name || 'Unnamed Lead'}</span>
                      {lead.client_category === 'VIP' && (
                        <span
                          style={{
                            fontSize: '9.5px',
                            fontWeight: 800,
                            backgroundColor: '#FEF3C7',
                            color: '#B45309',
                            padding: '1px 6px',
                            borderRadius: '4px',
                            border: '1px solid #FCD34D',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '3px',
                          }}
                        >
                          👑 VIP
                        </span>
                      )}
                      {(lead.is_priority || (lead.submission_count ?? 1) > 1) && (
                        <span
                          style={{
                            fontSize: '9.5px',
                            fontWeight: 800,
                            backgroundColor: '#FEF2F2',
                            color: '#DC2626',
                            padding: '1px 6px',
                            borderRadius: '4px',
                            border: '1px solid #FECACA',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '3px',
                          }}
                          title="High Priority / Repeat Client"
                        >
                          🔥 Priority{(lead.submission_count ?? 1) > 1 ? ` (${lead.submission_count}x)` : ''}
                        </span>
                      )}
                    </Link>
                    {lead.city && (
                      <div style={{ fontSize: 11.5, color: '#64748B', marginTop: 1 }}>
                        📍 {lead.city}
                      </div>
                    )}
                    {(lead.investment_purpose || lead.planning_timeline) && (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 3 }}>
                        {lead.investment_purpose && (
                          <span style={{ fontSize: 10.5, fontWeight: 600, backgroundColor: '#EEF2FF', color: '#4338CA', padding: '1px 6px', borderRadius: 4 }}>
                            {lead.investment_purpose}
                          </span>
                        )}
                        {lead.planning_timeline && (
                          <span style={{ fontSize: 10.5, fontWeight: 600, backgroundColor: '#F0FDF4', color: '#15803D', padding: '1px 6px', borderRadius: 4 }}>
                            ⏱ {lead.planning_timeline}
                          </span>
                        )}
                      </div>
                    )}
                  </td>

                  <td style={{ padding: '8px 10px' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 2, fontSize: 12 }}>
                      {lead.phone && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 4, color: '#0F172A', fontWeight: 500 }}>
                          <Phone size={11} style={{ color: '#64748B', flexShrink: 0 }} />
                          <span>{lead.phone}</span>
                        </div>
                      )}
                      {lead.email && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 4, color: '#64748B', fontSize: 11.5 }}>
                          <Mail size={11} style={{ color: '#94A3B8', flexShrink: 0 }} />
                          <span style={{ maxWidth: 160, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{lead.email}</span>
                        </div>
                      )}
                      {!lead.phone && !lead.email && <span style={{ color: '#94A3B8' }}>—</span>}
                    </div>
                  </td>

                  <td style={{ padding: '8px 10px' }}>
                    <span
                      className="badge"
                      style={{
                        backgroundColor: `${lead.stage?.color_hex || '#3B82F6'}15`,
                        color: lead.stage?.color_hex || '#3B82F6',
                        border: `1px solid ${lead.stage?.color_hex || '#3B82F6'}30`,
                        fontSize: 11.5,
                        padding: '2px 8px',
                      }}
                    >
                      {lead.stage?.label || '—'}
                    </span>
                  </td>

                  <td style={{ padding: '8px 10px' }}>
                    {lead.source === 'AI_AGENT' ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '3px',
                            fontSize: '11px',
                            fontWeight: 800,
                            backgroundColor: '#FEF3C7',
                            color: '#92400E',
                            border: '1px solid #FCD34D',
                            padding: '2px 7px',
                            borderRadius: '9999px',
                            width: 'fit-content',
                          }}
                        >
                          <Sparkles size={11} style={{ color: '#D97706' }} />
                          <span>AI Agent</span>
                        </span>
                        {typeof lead.ai_qualification_score === 'number' && lead.ai_qualification_score > 0 && (
                          <span
                            style={{
                              fontSize: '10.5px',
                              fontWeight: 700,
                              color: lead.ai_qualification_score >= 80 ? '#DC2626' : '#15803D',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '2px',
                            }}
                          >
                            <span>{lead.ai_qualification_score >= 80 ? '🔥' : '🎯'}</span>
                            <span>{lead.ai_qualification_score}%</span>
                          </span>
                        )}
                      </div>
                    ) : (
                      <span
                        className="badge badge-source"
                        style={{
                          fontSize: 11,
                          padding: '2px 6px',
                          ...(lead.source === 'EOI_FORM'
                            ? { backgroundColor: '#EFF6FF', color: '#1D4ED8', border: '1px solid #BFDBFE', fontWeight: 700 }
                            : {}),
                        }}
                      >
                        {getLeadSourceLabel(lead.source)}
                      </span>
                    )}
                  </td>

                  <td style={{ padding: '8px 10px' }}>
                    {lead.property ? (
                      <span style={{ fontSize: 12, color: '#D97706', fontWeight: 600 }}>
                        {lead.property.name_en}
                      </span>
                    ) : lead.interest ? (
                      <span style={{ fontSize: 12, color: '#D97706', fontWeight: 500 }}>
                        {lead.interest}
                      </span>
                    ) : (
                      <span style={{ color: '#94A3B8', fontSize: 12 }}>—</span>
                    )}
                  </td>

                  <td style={{ padding: '8px 10px' }}>
                    <span style={{ fontWeight: 700, color: lead.potential_value ? '#10B981' : '#94A3B8', fontSize: 12.5 }}>
                      {formatCurrency(lead.potential_value)}
                    </span>
                  </td>

                  <td style={{ padding: '8px 10px' }}>
                    {lead.assigned_agent ? (
                      <span style={{ fontSize: 12, color: '#1D4ED8', fontWeight: 600 }}>
                        {lead.assigned_agent.name}
                      </span>
                    ) : (
                      <span style={{ color: '#94A3B8', fontSize: 12 }}>Unassigned</span>
                    )}
                  </td>

                  <td style={{ fontSize: 11.5, color: '#64748B', padding: '8px 10px', whiteSpace: 'nowrap' }}>
                    {formatDate(lead.created_at)}
                  </td>

                  <td style={{ textAlign: 'right', padding: '8px 8px', whiteSpace: 'nowrap' }}>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 2 }}>
                      <Link
                        href={`/leads/${lead.id}`}
                        className="btn btn-ghost btn-sm"
                        title="View Details"
                        style={{ color: '#0F172A', padding: '2px 4px' }}
                      >
                        <ChevronRight size={15} />
                      </Link>

                      {allowBulk && (
                        <button
                          onClick={() => setLeadToDelete({ id: lead.id, name: lead.name || 'Unnamed Lead' })}
                          className="btn btn-ghost btn-sm"
                          style={{ color: '#EF4444', padding: '2px 4px' }}
                          title="Delete Lead"
                        >
                          <Trash2 size={13} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              )
            })}

            {leads.length === 0 && (
              <tr>
                <td
                  colSpan={allowBulk ? 11 : 10}
                  style={{ textAlign: 'center', padding: '36px 0', color: '#94A3B8', fontSize: 13 }}
                >
                  No leads found matching current filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>

        {/* Configurable Pagination with Smooth Auto-Scroll to Top */}
        <Pagination
          currentPage={effectivePage}
          totalItems={leads.length}
          pageSize={pageSize}
          onPageChange={(p) => setCurrentPage(p)}
          onPageSizeChange={(s) => setPageSize(s)}
          pageSizeOptions={[20, 50, 100, 500]}
          itemLabel="leads"
        />
      </div>

      {/* On-page Bulk Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={showBulkDeleteModal}
        title={`Delete ${selectedIds.length} Selected Lead${selectedIds.length > 1 ? 's' : ''}`}
        message={
          <>
            Are you sure you want to permanently delete <strong>{selectedIds.length}</strong> selected lead{selectedIds.length > 1 ? 's' : ''}? This will also delete all associated follow-ups, notes, and activity history. This action cannot be undone.
          </>
        }
        confirmLabel={`Delete ${selectedIds.length} Lead${selectedIds.length > 1 ? 's' : ''}`}
        variant="danger"
        loading={loadingAction}
        onConfirm={executeBulkDelete}
        onCancel={() => setShowBulkDeleteModal(false)}
      />

      {/* On-page Single Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={!!leadToDelete}
        title="Delete Lead"
        message={
          <>
            Are you sure you want to permanently delete <strong>"{leadToDelete?.name}"</strong>? All associated notes, activities, and follow-ups will be removed. This action cannot be undone.
          </>
        }
        confirmLabel="Delete Lead"
        variant="danger"
        loading={loadingAction}
        onConfirm={executeSingleDelete}
        onCancel={() => setLeadToDelete(null)}
      />
    </div>
  )
}
