import { notFound, redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { DepartmentKbClient } from '@/components/DepartmentKbClient'

export default async function DepartmentPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user?.email) redirect('/login')

  const { data: employee } = await supabase
    .from('allowed_employees')
    .select('department_id, role')
    .eq('email', user.email.toLowerCase())
    .single()

  const { data: department } = await supabase
    .from('departments')
    .select('id, name, slug')
    .eq('slug', slug)
    .single()

  if (!department) notFound()

  const { data: entries } = await supabase
    .from('knowledge_base')
    .select('id, title, content, category, author_email, created_at')
    .eq('department_id', department.id)
    .eq('is_archived', false)
    .order('created_at', { ascending: false })

  const canEdit =
    employee?.role === 'super_admin' || employee?.department_id === department.id

  return (
    <DepartmentKbClient
      departmentId={department.id}
      departmentName={department.name}
      initialEntries={entries ?? []}
      canEdit={canEdit}
      userEmail={user.email}
    />
  )
}