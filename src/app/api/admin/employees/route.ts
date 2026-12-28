import { NextRequest, NextResponse } from 'next/server'
import { createClient as createSupabaseAdmin } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/server'

function getAdminClient() {
  return createSupabaseAdmin(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )
}

async function requireSuperAdmin() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user?.email) return null

  const { data: emp } = await supabase
    .from('allowed_employees')
    .select('role, is_active')
    .eq('email', user.email.toLowerCase())
    .single()

  return emp?.role === 'super_admin' && emp.is_active ? user : null
}

// POST: Add one employee OR bulk import array of employees
export async function POST(req: NextRequest) {
  const adminUser = await requireSuperAdmin()
  if (!adminUser) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const body = await req.json()
  const rows = Array.isArray(body.employees) ? body.employees : [body]
  const adminDb = getAdminClient()

  const { data: depts } = await adminDb.from('departments').select('id, slug')
  const deptMap = new Map((depts ?? []).map((d) => [d.slug.toLowerCase(), d.id]))

  const payload = rows
    .filter((r: { email?: string; full_name?: string }) => r.email && r.full_name)
    .map(
      (r: {
        email: string
        full_name: string
        department_slug?: string
        role?: string
        job_title?: string
      }) => ({
        email: r.email.trim().toLowerCase(),
        full_name: r.full_name.trim(),
        department_id: r.department_slug
          ? deptMap.get(r.department_slug.trim().toLowerCase()) ?? null
          : null,
        role: ['super_admin', 'dept_admin', 'staff'].includes(r.role ?? '')
          ? r.role
          : 'staff',
        job_title: r.job_title?.trim() ?? null,
        is_active: true,
      })
    )

  if (payload.length === 0) {
    return NextResponse.json({ error: 'No valid employee rows provided.' }, { status: 400 })
  }

  const { data, error } = await adminDb
    .from('allowed_employees')
    .upsert(payload, { onConflict: 'email' })
    .select('id, email, full_name, role, job_title, is_active, department_id')

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ employees: data, count: data?.length ?? 0 })
}

// PATCH: Activate or deactivate an employee immediately
export async function PATCH(req: NextRequest) {
  const adminUser = await requireSuperAdmin()
  if (!adminUser) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const { id, is_active } = await req.json()
  if (!id || typeof is_active !== 'boolean') {
    return NextResponse.json({ error: 'id and is_active required' }, { status: 400 })
  }

  const adminDb = getAdminClient()
  const { error } = await adminDb
    .from('allowed_employees')
    .update({ is_active, updated_at: new Date().toISOString() })
    .eq('id', id)

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ ok: true })
}