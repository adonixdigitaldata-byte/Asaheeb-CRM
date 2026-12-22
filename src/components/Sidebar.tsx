'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import Image from 'next/image'
import {
  LayoutDashboard,
  Users,
  Building2,
  BookOpen,
  BookText,
  LogOut,
  Mail,
  FileSpreadsheet,
  Banknote,
  Receipt,
  UserCheck,
  Laptop,
  WalletCards,
  Clock,
  Megaphone,
  Calculator,
  Award,
  FileCheck,
  Sparkles,
  FolderLock,
} from 'lucide-react'
import { logout } from '@/app/login/actions'
import type { Profile } from '@/types/database'

interface SidebarProps {
  profile: Profile | null
  isOpen?: boolean
  onClose?: () => void
  overdueCount?: number
  newMortgageCount?: number
  pendingConsultationsCount?: number
}

export default function Sidebar({
  profile,
  isOpen,
  onClose,
  overdueCount = 0,
  newMortgageCount = 0,
  pendingConsultationsCount = 0,
}: SidebarProps) {
  const pathname = usePathname()
  const role = profile?.role || 'AGENT'
  const isAdmin = role === 'ADMIN'
  const isManager = role === 'SALES_MANAGER'
  const isChannelPartner = role === 'CHANNEL_PARTNER'

  const channelPartnerNav = [
    {
      section: 'Partner Portal',
      items: [
        { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { href: '/leads', label: 'My Leads', icon: Users },
        { href: '/my-sales', label: 'My Sales', icon: Award },
        { href: '/partner-contract', label: 'Partnership Agreement', icon: FileCheck },
      ],
    },
  ]

  const adminNav = [
    {
      section: 'Pipeline & Leads',
      items: [
        { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { href: '/consultations', label: 'VIP Consultations', icon: Sparkles },
        { href: '/leads', label: 'Leads Pipeline', icon: Users },
        { href: '/mortgage-leads', label: 'Mortgage Leads', icon: Calculator },
        { href: '/my-sales', label: 'Sales & Commissions', icon: Award },
        // { href: '/sales-book', label: 'Sales Book', icon: BookText },
        { href: '/leads/import', label: 'Import Leads', icon: FileSpreadsheet },
      ],
    },
    {
      section: 'Staff & Assets',
      items: [
        { href: '/team', label: 'Team Directory', icon: UserCheck },
        { href: '/attendance', label: 'Attendance & Leaves', icon: Clock },
        { href: '/assets', label: 'Company Assets', icon: Laptop },
        { href: '/payroll', label: 'Payroll & Compensation', icon: Banknote },
        { href: '/expenses', label: 'Expense Tracker', icon: WalletCards },
        { href: '/payslips', label: 'My Payslips', icon: Receipt },
        { href: '/my-documents', label: 'My Documents', icon: FolderLock },
      ],
    },
    {
      section: 'Content & Marketing',
      items: [
        { href: '/projects', label: 'Projects CMS', icon: Building2 },
        { href: '/blogs', label: 'Market Insights', icon: BookOpen },
        // { href: '/marketing-popups', label: 'Marketing Pop-ups', icon: Megaphone },
        { href: '/newsletter', label: 'Subscribers', icon: Mail },
      ],
    },
  ]

  const managerNav = [
    {
      section: 'Pipeline & Leads',
      items: [
        { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { href: '/consultations', label: 'VIP Consultations', icon: Sparkles },
        { href: '/leads', label: 'All Team Leads', icon: Users },
        { href: '/mortgage-leads', label: 'Mortgage Leads', icon: Calculator },
        { href: '/leads?my_leads=true', label: 'My Assigned Leads', icon: UserCheck },
        { href: '/my-sales', label: 'Sales & Commissions', icon: Award },
        // { href: '/sales-book', label: 'Sales Book', icon: BookText },
        { href: '/leads/import', label: 'Import Leads', icon: FileSpreadsheet },
      ],
    },
    {
      section: 'Staff & Assets',
      items: [
        { href: '/team', label: 'Team Overview', icon: UserCheck },
        { href: '/attendance', label: 'Attendance & Leaves', icon: Clock },
        { href: '/assets', label: 'Company Assets', icon: Laptop },
        { href: '/payslips', label: 'My Payslips', icon: Receipt },
        { href: '/my-documents', label: 'My Documents', icon: FolderLock },
      ],
    },
    {
      section: 'Content & Marketing',
      items: [
        { href: '/projects', label: 'Projects CMS', icon: Building2 },
        { href: '/blogs', label: 'Market Insights', icon: BookOpen },
        // { href: '/marketing-popups', label: 'Marketing Pop-ups', icon: Megaphone },
        { href: '/newsletter', label: 'Subscribers', icon: Mail },
      ],
    },
  ]

  const agentNav = [
    {
      section: 'My Pipeline',
      items: [
        { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { href: '/consultations', label: 'VIP Consultations', icon: Sparkles },
        { href: '/leads', label: 'My Leads', icon: Users },
        { href: '/mortgage-leads', label: 'Mortgage Leads', icon: Calculator },
        { href: '/my-sales', label: 'My Sales Ledger', icon: Award },
        // { href: '/sales-book', label: 'Sales Book', icon: BookText },
      ],
    },
    {
      section: 'Staff & Assets',
      items: [
        { href: '/attendance', label: 'Attendance & Leaves', icon: Clock },
        { href: '/assets', label: 'Company Assets', icon: Laptop },
        { href: '/payslips', label: 'My Payslips', icon: Receipt },
        { href: '/my-documents', label: 'My Documents', icon: FolderLock },
      ],
    },
    {
      section: 'Content & Marketing',
      items: [
        { href: '/projects', label: 'Projects CMS', icon: Building2 },
        { href: '/blogs', label: 'Market Insights', icon: BookOpen },
        // { href: '/marketing-popups', label: 'Marketing Pop-ups', icon: Megaphone },
        { href: '/newsletter', label: 'Subscribers', icon: Mail },
      ],
    },
  ]

  const canManageExpenses = isAdmin || (!isChannelPartner && !!profile?.can_manage_expenses)
  const canViewSalesAdmin = isAdmin || (!isChannelPartner && !!profile?.can_view_sales_admin)

  const baseNavSections = isChannelPartner ? channelPartnerNav : isAdmin ? adminNav : isManager ? managerNav : agentNav
  const navSections = baseNavSections.map((sec) => {
    if (!isAdmin && !isChannelPartner && sec.section === 'Staff & Assets' && canManageExpenses) {
      const hasExp = sec.items.some((i) => i.href === '/expenses')
      if (!hasExp) {
        return {
          ...sec,
          items: [...sec.items, { href: '/expenses', label: 'Expense Tracker', icon: WalletCards }],
        }
      }
    }
    if (!isAdmin && !isChannelPartner && sec.section === 'My Pipeline' && canViewSalesAdmin) {
      return {
        ...sec,
        items: sec.items.map((i) =>
          i.href === '/my-sales' ? { ...i, label: 'Sales & Commissions' } : i
        ),
      }
    }
    return sec
  })

  const roleLabel =
    isAdmin ? 'ADMIN' :
      isManager ? 'SALES MANAGER' :
        isChannelPartner ? 'CHANNEL PARTNER' :
          role === 'EMPLOYEE' ? 'EMPLOYEE' : 'SALES AGENT'

  return (
    <>
      {/* Mobile Dark Backdrop */}
      {isOpen && (
        <div className="sidebar-backdrop" onClick={onClose} />
      )}

      <aside className={`sidebar ${isOpen ? 'open' : ''}`}>
        {/* Brand Header */}
        <div className="sidebar-header" style={{ justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{
              width: '36px',
              height: '36px',
              position: 'relative',
              borderRadius: '50%',
              overflow: 'hidden',
              backgroundColor: '#FFFFFF',
              boxShadow: '0 1px 3px rgba(0,0,0,0.08)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '2px',
              flexShrink: 0,
            }}>
              <Image
                src="/Favicon.png"
                alt="Asaheeb Real Estate"
                width={32}
                height={32}
                style={{ objectFit: 'contain', borderRadius: '50%' }}
                priority
              />
            </div>
            <div>
              <div style={{ fontWeight: 800, fontSize: '15px', color: 'var(--text-primary)', letterSpacing: '-0.02em', lineHeight: 1.1 }}>
                Asaheeb
              </div>
              <div style={{ fontSize: '11px', color: 'var(--accent)', fontWeight: 700, letterSpacing: '0.04em' }}>
                العقارية · REAL ESTATE
              </div>
            </div>
          </div>

          {/* Close button for mobile */}
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="mobile-close-btn"
              style={{
                background: 'none',
                border: 'none',
                color: '#64748B',
                padding: '4px',
                display: 'none',
                cursor: 'pointer',
              }}
            >
              ✕
            </button>
          )}
        </div>

        {/* Navigation Links */}
        <div className="sidebar-nav">
          {navSections.map((sec, idx) => (
            <div key={idx} style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
              <div className="sidebar-section-label">{sec.section}</div>
              {sec.items.map((item) => {
                const Icon = item.icon
                const isActive =
                  pathname === item.href ||
                  (item.href === '/leads'
                    ? pathname.startsWith('/leads/') && !pathname.startsWith('/leads/import')
                    : item.href !== '/dashboard' && pathname.startsWith(item.href + '/'))

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onClose}
                    className={`sidebar-item ${isActive ? 'active' : ''}`}
                  >
                    <Icon size={16} />
                    <span style={{ flex: 1 }}>{item.label}</span>
                    {item.href === '/leads' && overdueCount > 0 && (
                      <span
                        className="sidebar-overdue-pill"
                        title={`${overdueCount} overdue follow-up${overdueCount > 1 ? 's' : ''}`}
                      >
                        {overdueCount}
                      </span>
                    )}
                    {item.href === '/consultations' && pendingConsultationsCount > 0 && (
                      <span
                        className="sidebar-overdue-pill"
                        style={{ backgroundColor: '#F59E0B', color: '#0F172A', fontWeight: 800 }}
                        title={`${pendingConsultationsCount} VIP consultation${pendingConsultationsCount > 1 ? 's' : ''} awaiting scheduling`}
                      >
                        {pendingConsultationsCount}
                      </span>
                    )}
                    {item.href === '/mortgage-leads' && newMortgageCount > 0 && (
                      <span
                        className="sidebar-mortgage-pill"
                        title={`${newMortgageCount} new mortgage lead${newMortgageCount > 1 ? 's' : ''}`}
                      >
                        {newMortgageCount}
                      </span>
                    )}
                  </Link>
                )
              })}
            </div>
          ))}
        </div>

        {/* Footer Profile & Logout */}
        <div className="sidebar-footer">
          <Link
            href={isChannelPartner ? '/dashboard' : '/my-documents'}
            className="user-badge"
            style={{ textDecoration: 'none', cursor: isChannelPartner ? 'default' : 'pointer' }}
            title={isChannelPartner ? 'Channel Partner Profile' : 'View My Profile & Documents'}
          >
            <div className="avatar-circle">
              {profile?.name ? profile.name.charAt(0).toUpperCase() : 'A'}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {profile?.name || 'Staff'}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginTop: '2px' }}>
                <span className={`badge ${isAdmin ? 'badge-admin' : isManager ? 'badge-admin' : 'badge-agent'}`}>
                  {roleLabel}
                </span>
              </div>
            </div>
          </Link>

          <form action={logout}>
            <button
              type="submit"
              className="btn btn-outline btn-sm"
              style={{ width: '100%', justifyContent: 'center', color: 'var(--text-secondary)' }}
            >
              <LogOut size={13} />
              <span>Sign Out</span>
            </button>
          </form>
        </div>
      </aside>
    </>
  )
}
