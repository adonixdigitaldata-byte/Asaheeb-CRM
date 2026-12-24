import { NextRequest, NextResponse } from 'next/server'
import { createClient, createServiceClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

// GET /api/team/permissions — list all active internal employees & their delegated flags (ADMIN only)
export async function GET() {
  try {
    const userClient = await createClient()
    const {
      data: { user },
    } = await userClient.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const serviceClient = await createServiceClient()
    const { data: caller } = await serviceClient
      .from('profiles')
      .select('id, role')
      .eq('id', user.id)
      .single()

    if (caller?.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Only administrators can view delegated permissions' }, { status: 403 })
    }

    const { data: members, error } = await serviceClient
      .from('profiles')
      .select('id, name, email, role, is_active, can_view_sales_admin, can_manage_expenses, can_edit_sales_book, can_view_sales_tv')
      .neq('is_active', false)
      .neq('role', 'CHANNEL_PARTNER')
      .order('name', { ascending: true })

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }

    return NextResponse.json({ members: members || [] })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Server error' }, { status: 500 })
  }
}

// POST /api/team/permissions — grant or revoke delegated access for an employee (ADMIN only)
export async function POST(request: NextRequest) {
  try {
    const userClient = await createClient()
    const {
      data: { user },
    } = await userClient.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const serviceClient = await createServiceClient()
    const { data: caller } = await serviceClient
      .from('profiles')
      .select('id, role')
      .eq('id', user.id)
      .single()

    if (caller?.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Only administrators can update delegated permissions' }, { status: 403 })
    }

    const body = await request.json()
    const { userId, permission, enabled } = body

    if (
      !userId ||
      (permission !== 'can_view_sales_admin' &&
        permission !== 'can_manage_expenses' &&
        permission !== 'can_edit_sales_book' &&
        permission !== 'can_view_sales_tv')
    ) {
      return NextResponse.json({ error: 'Valid userId and permission key are required' }, { status: 400 })
    }

    const { data: target } = await serviceClient
      .from('profiles')
      .select('id, role')
      .eq('id', userId)
      .single()

    if (!target) {
      return NextResponse.json({ error: 'Employee not found' }, { status: 404 })
    }
    if (target.role === 'CHANNEL_PARTNER') {
      return NextResponse.json({ error: 'Channel partners cannot receive internal admin permissions' }, { status: 400 })
    }

    const { data: updated, error } = await serviceClient
      .from('profiles')
      .update({
        [permission]: Boolean(enabled),
        updated_at: new Date().toISOString(),
      })
      .eq('id', userId)
      .select('id, name, email, role, is_active, can_view_sales_admin, can_manage_expenses, can_edit_sales_book, can_view_sales_tv')
      .single()

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }

    return NextResponse.json({ success: true, member: updated })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Server error' }, { status: 500 })
  }
}
