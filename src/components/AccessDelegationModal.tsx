'use client'

import React, { useState, useEffect, useMemo } from 'react'
import { X, Search, ShieldCheck, CheckCircle2, Loader2, Users } from 'lucide-react'

interface PermissionMember {
  id: string
  name: string
  email: string
  role: string
  can_view_sales_admin?: boolean
  can_manage_expenses?: boolean
  can_edit_sales_book?: boolean
  can_view_sales_tv?: boolean
}

interface Props {
  permissionKey: 'can_view_sales_admin' | 'can_manage_expenses' | 'can_edit_sales_book' | 'can_view_sales_tv'
  title: string
  description: string
  onClose: () => void
  onChanged?: () => void
}

export default function AccessDelegationModal({
  permissionKey,
  title,
  description,
  onClose,
  onChanged,
}: Props) {
  const [members, setMembers] = useState<PermissionMember[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [savingId, setSavingId] = useState<string | null>(null)
  const [errorMsg, setErrorMsg] = useState('')

  useEffect(() => {
    async function load() {
      setLoading(true)
      try {
        const res = await fetch('/api/team/permissions', { cache: 'no-store' })
        const data = await res.json()
        if (!res.ok) throw new Error(data.error || 'Failed to load employees')
        setMembers(data.members || [])
      } catch (err: any) {
        setErrorMsg(err.message || 'Error loading employees')
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return members.filter((m) => {
      if (m.role === 'ADMIN') return false // Admins already have full access
      if (permissionKey === 'can_edit_sales_book' && m.role === 'SALES_MANAGER') return false // Managers already have full edit access
      if (!q) return true
    return (
      (m.name || '').toLowerCase().includes(q) ||
      (m.email || '').toLowerCase().includes(q) ||
      (m.role || '').toLowerCase().includes(q)
    )
    })
  }, [members, search, permissionKey])

  const grantedCount = filtered.filter((m) => Boolean(m[permissionKey])).length

  async function togglePermission(member: PermissionMember) {
    const nextVal = !Boolean(member[permissionKey])
    setSavingId(member.id)
    setErrorMsg('')
    try {
      const res = await fetch('/api/team/permissions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: member.id,
          permission: permissionKey,
          enabled: nextVal,
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to update permission')
      setMembers((prev) =>
        prev.map((m) => (m.id === member.id ? { ...m, ...data.member } : m))
      )
      onChanged?.()
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to update permission')
    } finally {
      setSavingId(null)
    }
  }

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.55)',
        backdropFilter: 'blur(3px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 9999,
        padding: 16,
      }}
      onClick={onClose}
    >
      <div
        className="card"
        style={{
          width: '100%',
          maxWidth: 560,
          maxHeight: '85vh',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          padding: 0,
          backgroundColor: '#FFFFFF',
          borderRadius: 16,
          boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          style={{
            padding: '16px 20px',
            borderBottom: '1px solid #E2E8F0',
            backgroundColor: '#F8FAFC',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: 10,
                backgroundColor: '#EFF6FF',
                color: '#1D4ED8',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <ShieldCheck size={18} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: 15.5, fontWeight: 800, color: '#0F172A' }}>{title}</h3>
              <div style={{ fontSize: 11.5, color: '#64748B', marginTop: 2 }}>{description}</div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748B', padding: 4 }}
          >
            <X size={20} />
          </button>
        </div>

        {/* Search & Summary */}
        <div style={{ padding: '12px 20px', borderBottom: '1px solid #F1F5F9', display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ position: 'relative', flex: 1 }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }} />
            <input
              type="text"
              placeholder="Search employee by name, email, or role..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="form-input"
              style={{ width: '100%', height: 34, fontSize: 12.5, paddingLeft: 32 }}
            />
          </div>
          <span
            style={{
              fontSize: 11.5,
              fontWeight: 700,
              padding: '4px 10px',
              borderRadius: 999,
              backgroundColor: '#ECFDF5',
              color: '#059669',
              whiteSpace: 'nowrap',
            }}
          >
            {grantedCount} Granted
          </span>
        </div>

        {errorMsg && (
          <div style={{ padding: '8px 20px', background: '#FEF2F2', color: '#DC2626', fontSize: 12, fontWeight: 600 }}>
            {errorMsg}
          </div>
        )}

        {/* List */}
        <div style={{ padding: '12px 20px', overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
          {loading ? (
            <div style={{ padding: 36, textAlign: 'center', color: '#64748B', fontSize: 13 }}>
              <Loader2 size={20} className="animate-spin" style={{ margin: '0 auto 8px' }} />
              Loading employees...
            </div>
          ) : filtered.length === 0 ? (
            <div style={{ padding: 36, textAlign: 'center', color: '#64748B', fontSize: 13 }}>
              <Users size={26} color="#CBD5E1" style={{ margin: '0 auto 8px' }} />
              No matching employees found.
            </div>
          ) : (
            filtered.map((m) => {
              const hasAccess = Boolean(m[permissionKey])
              const isSaving = savingId === m.id
              return (
                <div
                  key={m.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12,
                    padding: '10px 14px',
                    borderRadius: 10,
                    border: hasAccess ? '1.5px solid #86EFAC' : '1px solid #E2E8F0',
                    backgroundColor: hasAccess ? '#F0FDF4' : '#FFFFFF',
                  }}
                >
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ fontWeight: 700, fontSize: 13.5, color: '#0F172A' }}>{m.name}</span>
                      <span
                        style={{
                          fontSize: 10,
                          fontWeight: 700,
                          padding: '1px 6px',
                          borderRadius: 4,
                          backgroundColor: '#F1F5F9',
                          color: '#475569',
                        }}
                      >
                        {m.role.replace('_', ' ')}
                      </span>
                    </div>
                    <div style={{ fontSize: 11.5, color: '#64748B', marginTop: 1 }}>{m.email}</div>
                  </div>

                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={() => togglePermission(m)}
                    className={hasAccess ? 'btn btn-sm' : 'btn btn-outline btn-sm'}
                    style={{
                      minWidth: 118,
                      height: 32,
                      fontSize: 11.5,
                      fontWeight: 700,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 5,
                      backgroundColor: hasAccess ? '#059669' : '#FFFFFF',
                      borderColor: hasAccess ? '#059669' : '#CBD5E1',
                      color: hasAccess ? '#FFFFFF' : '#334155',
                    }}
                  >
                    {isSaving ? (
                      <Loader2 size={13} className="animate-spin" />
                    ) : hasAccess ? (
                      <>
                        <CheckCircle2 size={13} /> Full Access ✓
                      </>
                    ) : (
                      'Grant Access'
                    )}
                  </button>
                </div>
              )
            })
          )}
        </div>
      </div>
    </div>
  )
}
