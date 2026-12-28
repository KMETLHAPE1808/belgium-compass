'use client'

import { useState } from 'react'
import Papa from 'papaparse'
import { ShieldCheck, UserPlus, Upload, UserX, UserCheck } from 'lucide-react'

type Employee = {
  id: string
  email: string
  full_name: string
  role: string
  job_title: string | null
  is_active: boolean
  department_id: string | null
}

type Dept = { id: string; slug: string; name: string }

export function AdminEmployeesClient({
  initialEmployees,
  departments,
}: {
  initialEmployees: Employee[]
  departments: Dept[]
}) {
  const [employees, setEmployees] = useState<Employee[]>(initialEmployees)
  const [email, setEmail] = useState('')
  const [fullName, setFullName] = useState('')
  const [deptSlug, setDeptSlug] = useState('general')
  const [role, setRole] = useState('staff')
  const [jobTitle, setJobTitle] = useState('')
  const [statusMsg, setStatusMsg] = useState<string | null>(null)

  const deptName = (id: string | null) =>
    id ? departments.find((d) => d.id === id)?.name ?? '—' : '—'

  const handleAddSingle = async (e: React.FormEvent) => {
    e.preventDefault()
    setStatusMsg(null)
    const res = await fetch('/api/admin/employees', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email,
        full_name: fullName,
        department_slug: deptSlug,
        role,
        job_title: jobTitle,
      }),
    })
    const data = await res.json()
    if (!res.ok) {
      setStatusMsg(data.error ?? 'Error adding employee')
      return
    }
    setEmployees((prev) => {
      const updated = data.employees[0]
      const filtered = prev.filter((emp) => emp.email !== updated.email)
      return [updated, ...filtered]
    })
    setEmail('')
    setFullName('')
    setJobTitle('')
    setStatusMsg('Employee added/updated.')
  }

  const handleCsvUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setStatusMsg('Importing CSV...')

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: async (results) => {
        const res = await fetch('/api/admin/employees', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ employees: results.data }),
        })
        const data = await res.json()
        if (!res.ok) {
          setStatusMsg(data.error ?? 'CSV import failed.')
          return
        }
        setStatusMsg(`Imported ${data.count} employees. Refresh to view all.`)
      },
    })
  }

  const toggleActive = async (emp: Employee) => {
    const res = await fetch('/api/admin/employees', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: emp.id, is_active: !emp.is_active }),
    })
    if (res.ok) {
      setEmployees((prev) =>
        prev.map((item) =>
          item.id === emp.id ? { ...item, is_active: !item.is_active } : item
        )
      )
    }
  }

  return (
    <div className="max-w-5xl mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="w-6 h-6 text-blue-400" />
          <h1 className="text-2xl font-bold text-white">Employee Access Control</h1>
        </div>
        <label className="cursor-pointer flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-medium">
          <Upload className="w-4 h-4" /> Bulk CSV Import
          <input
            type="file"
            accept=".csv"
            onChange={handleCsvUpload}
            className="hidden"
          />
        </label>
      </div>

      <p className="text-xs text-slate-400">
        CSV columns: <code>email,full_name,department_slug,role,job_title</code> (slugs:{' '}
        <code>general, it, admin, faculty, finance</code>)
      </p>

      {statusMsg && (
        <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/30 text-blue-300 text-sm">
          {statusMsg}
        </div>
      )}

      <form
        onSubmit={handleAddSingle}
        className="bg-slate-900 border border-slate-800 rounded-2xl p-5 grid grid-cols-1 md:grid-cols-6 gap-3"
      >
        <input
          required
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="staff@belgiumcampus.ac.za"
          className="md:col-span-2 px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
        />
        <input
          required
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          placeholder="Full Name"
          className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
        />
        <select
          value={deptSlug}
          onChange={(e) => setDeptSlug(e.target.value)}
          className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
        >
          {departments.map((d) => (
            <option key={d.id} value={d.slug}>
              {d.name}
            </option>
          ))}
        </select>
        <select
          value={role}
          onChange={(e) => setRole(e.target.value)}
          className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
        >
          <option value="staff">Staff</option>
          <option value="dept_admin">Dept Admin</option>
          <option value="super_admin">Super Admin</option>
        </select>
        <button
          type="submit"
          className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium"
        >
          <UserPlus className="w-4 h-4" /> Add
        </button>
      </form>

      <div className="overflow-x-auto bg-slate-900 border border-slate-800 rounded-2xl">
        <table className="w-full text-sm text-left">
          <thead className="border-b border-slate-800 text-slate-400 text-xs uppercase">
            <tr>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Department</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {employees.map((emp) => (
              <tr key={emp.id} className="hover:bg-slate-800/40">
                <td className="px-4 py-3 font-medium text-white">{emp.full_name}</td>
                <td className="px-4 py-3 text-slate-300">{emp.email}</td>
                <td className="px-4 py-3 text-slate-300">{deptName(emp.department_id)}</td>
                <td className="px-4 py-3 capitalize text-slate-300">
                  {emp.role.replace('_', ' ')}
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`text-xs px-2 py-0.5 rounded-full ${
                      emp.is_active
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : 'bg-red-500/20 text-red-300'
                    }`}
                  >
                    {emp.is_active ? 'Active' : 'Revoked'}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  <button
                    onClick={() => toggleActive(emp)}
                    className={`inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-lg transition ${
                      emp.is_active
                        ? 'bg-red-500/10 hover:bg-red-500/20 text-red-300'
                        : 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300'
                    }`}
                  >
                    {emp.is_active ? (
                      <>
                        <UserX className="w-3.5 h-3.5" /> Revoke
                      </>
                    ) : (
                      <>
                        <UserCheck className="w-3.5 h-3.5" /> Restore
                      </>
                    )}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}