import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { AdminEmployeesClient } from '@/components/AdminEmployeesClient'

export default async function AdminPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user?.email) redirect('/login')

  const { data: me } = await supabase
    .from('allowed_employees')
    .select('role, is_active')
    .eq('email', user.email.toLowerCase())
    .single()

  if (me?.role !== 'super_admin' || !me.is_active) {
    redirect('/')
  }

  const [{ data: employees }, { data: departments }] = await Promise.all([
    supabase
      .from('allowed_employees')
      .select('id, email, full_name, role, job_title, is_active, department_id')
      .order('created_at', { ascending: false }),
    supabase.from('departments').select('id, slug, name').order('name'),
  ])

  return (
    <AdminEmployeesClient
      initialEmployees={employees ?? []}
      departments={departments ?? []}
    />
  )
}