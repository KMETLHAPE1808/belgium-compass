import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { AnnouncementsClient } from '@/components/AnnouncementsClient'

export default async function AnnouncementsPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user?.email) redirect('/login')

  const { data: employee } = await supabase
    .from('allowed_employees')
    .select('role')
    .eq('email', user.email.toLowerCase())
    .single()

  const [{ data: announcements }, { data: departments }] = await Promise.all([
    supabase
      .from('announcements')
      .select('*')
      .order('is_pinned', { ascending: false })
      .order('created_at', { ascending: false }),
    supabase.from('departments').select('id, name').order('name'),
  ])

  const canPost =
    employee?.role === 'super_admin' || employee?.role === 'dept_admin'

  return (
    <AnnouncementsClient
      initialAnnouncements={announcements ?? []}
      departments={departments ?? []}
      canPost={canPost}
      userEmail={user.email}
    />
  )
}