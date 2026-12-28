import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { Sidebar } from '@/components/Sidebar'

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user?.email) redirect('/login')

  const { data: employee } = await supabase
    .from('allowed_employees')
    .select('role, is_active')
    .eq('email', user.email.toLowerCase())
    .single()

  if (!employee || !employee.is_active) redirect('/login?error=unauthorized')

  return (
    <div className="flex h-screen bg-slate-950 text-slate-100 overflow-hidden">
      <Sidebar userEmail={user.email} userRole={employee.role} />
      <main className="flex-1 overflow-y-auto">{children}</main>
    </div>
  )
}