import { FormEvent, useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AlertTriangle, Building2, Mail, Pencil, Phone, Plus, Users } from 'lucide-react'
import { departmentsApi, getErrorMessage } from '@/api'
import type { DepartmentData } from '@/api/campus.api'
import { useAppDispatch } from '@/store/hooks'
import { addToast } from '@/store/uiSlice'
import type { Department } from '@/types'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Textarea } from '@/components/ui/Textarea'
import { Card, CardContent } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Modal } from '@/components/ui/Modal'
import { EmptyState } from '@/components/ui/EmptyState'
import { SkeletonCard } from '@/components/ui/Skeleton'

const CODE_REGEX = /^[A-Z][A-Z0-9_]{1,29}$/
const PHONE_REGEX = /^\+?[0-9][0-9\s-]{6,18}$/
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function AdminDepartmentsPage() {
  const query = useQuery({ queryKey: ['departments', 'admin'], queryFn: departmentsApi.getAll })
  const [editing, setEditing] = useState<Department | null | 'new'>(null)

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-[var(--text-primary)]">Departments</h1>
          <p className="text-[var(--text-secondary)]">
            Each department has its own dashboard and queue. The AI router sends complaints here by department name or code.
          </p>
        </div>
        <Button onClick={() => setEditing('new')}>
          <Plus className="w-4 h-4 mr-2" /> Add department
        </Button>
      </header>

      {query.isLoading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : query.isError ? (
        <EmptyState icon={AlertTriangle} title="Could not load departments" description={getErrorMessage(query.error)} />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {(query.data ?? []).map((d) => (
            <Card key={d.id} className={d.isActive === false ? 'p-5 opacity-60' : 'p-5'}>
              <CardContent className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-primary/10 text-brand-primary">
                      <Building2 className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-[var(--text-primary)]">{d.name}</h3>
                      {d.code && <p className="font-mono text-xs text-[var(--text-tertiary)]">{d.code}</p>}
                    </div>
                  </div>
                  <Button size="sm" variant="ghost" aria-label={`Edit ${d.name}`} onClick={() => setEditing(d)}>
                    <Pencil className="w-4 h-4" />
                  </Button>
                </div>
                {d.description && <p className="text-sm text-[var(--text-secondary)]">{d.description}</p>}
                <div className="flex flex-wrap gap-2">
                  <Badge variant="info">
                    <Users className="mr-1 w-3 h-3" /> {d.officerCount ?? 0} {d.officerCount === 1 ? 'officer' : 'officers'}
                  </Badge>
                  <Badge variant={d.openComplaints ? 'warning' : 'success'}>{d.openComplaints ?? 0} open {d.openComplaints === 1 ? 'complaint' : 'complaints'}</Badge>
                  {d.isActive === false && <Badge>Inactive</Badge>}
                </div>
                <div className="space-y-1 text-xs text-[var(--text-tertiary)]">
                  {d.email && (
                    <p className="flex items-center gap-1">
                      <Mail className="w-3 h-3" /> {d.email}
                    </p>
                  )}
                  {d.phone && (
                    <p className="flex items-center gap-1">
                      <Phone className="w-3 h-3" /> {d.phone}
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {editing && <DepartmentModal department={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />}
    </div>
  )
}

function DepartmentModal({ department, onClose }: { department: Department | null; onClose: () => void }) {
  const dispatch = useAppDispatch()
  const queryClient = useQueryClient()
  const [form, setForm] = useState<Required<Omit<DepartmentData, 'isActive'>> & { isActive: boolean }>({
    name: department?.name ?? '',
    code: department?.code ?? '',
    description: department?.description ?? '',
    email: department?.email ?? '',
    phone: department?.phone ?? '',
    isActive: department?.isActive ?? true,
  })
  const [touched, setTouched] = useState(false)

  const errors = useMemo(() => {
    const e: Record<string, string> = {}
    if (form.name.trim().length < 2) e.name = 'Name must be at least 2 characters'
    if (form.code && !CODE_REGEX.test(form.code)) e.code = '2-30 upper-case letters, digits or underscores'
    if (form.email && !EMAIL_REGEX.test(form.email.trim())) e.email = 'Enter a valid email'
    if (form.phone && !PHONE_REGEX.test(form.phone.trim())) e.phone = 'e.g. 051-1234567'
    return e
  }, [form])

  const mutation = useMutation({
    mutationFn: () => {
      const payload: DepartmentData = {
        name: form.name.trim(),
        ...(form.code ? { code: form.code } : {}),
        ...(form.description.trim() ? { description: form.description.trim() } : {}),
        ...(form.email.trim() ? { email: form.email.trim() } : {}),
        ...(form.phone.trim() ? { phone: form.phone.trim() } : {}),
      }
      return department ? departmentsApi.update(department.id, { ...payload, isActive: form.isActive }) : departmentsApi.create(payload)
    },
    onSuccess: () => {
      dispatch(addToast({ type: 'success', message: department ? 'Department updated' : 'Department created' }))
      queryClient.invalidateQueries({ queryKey: ['departments'] })
      onClose()
    },
    onError: (err) => dispatch(addToast({ type: 'error', message: getErrorMessage(err) })),
  })

  const submit = (e: FormEvent) => {
    e.preventDefault()
    setTouched(true)
    if (!Object.keys(errors).length) mutation.mutate()
  }
  const err = (k: string) => (touched ? errors[k] : undefined)

  return (
    <Modal open onClose={onClose} title={department ? `Edit ${department.name}` : 'New department'} size="md">
      <form className="grid gap-4 sm:grid-cols-2" onSubmit={submit} noValidate>
        <Input label="Name" maxLength={100} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} error={err('name')} />
        <Input
          label="Code (optional)"
          maxLength={30}
          value={form.code}
          onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase().replace(/[^A-Z0-9_]/g, '') })}
          error={err('code')}
          helperText="Stable ID used by workflows, e.g. LIBRARY"
        />
        <Input label="Email (optional)" type="email" maxLength={100} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} error={err('email')} />
        <Input label="Phone (optional)" maxLength={20} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} error={err('phone')} />
        <div className="sm:col-span-2">
          <Textarea label="Description (optional)" rows={3} maxLength={1000} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        </div>
        {department && (
          <label className="flex items-center gap-2 text-sm text-[var(--text-primary)] sm:col-span-2">
            <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} />
            Active (inactive departments receive no new complaints)
          </label>
        )}
        <div className="flex justify-end gap-2 sm:col-span-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={mutation.isPending}>
            Save
          </Button>
        </div>
      </form>
    </Modal>
  )
}
