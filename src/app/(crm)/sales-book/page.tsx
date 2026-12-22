import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import type { Metadata } from 'next'
import SalesBookView from '@/components/sales-book/SalesBookView'
import type { Profile } from '@/types/database'

export const metadata: Metadata = {
  title: 'Sales Book | Asaheeb CRM',
  description:
    'Centralized sales reference hub: project cheat sheets, WhatsApp quick messages, editable FAQs, and sales procedures.',
}

export default async function SalesBookPage() {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single()

  if (profile?.role === 'CHANNEL_PARTNER') {
    redirect('/dashboard')
  }

  return <SalesBookView profile={profile as Profile} />
}
