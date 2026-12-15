import { FormEvent, useEffect, useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AlertTriangle, Pencil, Search, UserPlus, Users } from 'lucide-react'
import { departmentsApi, getErrorMessage, usersApi } from '@/api'
import type { CreateUserData } from '@/api/campus.api'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { addToast } from '@/store/uiSlice'
import { useDebounce } from '@/hooks/useDebounce'
import { UserRole } from '@/utils/constants'
import { emailSchema, nameSchema, passwordSchema, registrationIdSchema } from '@/utils/validators'
import { formatDate, formatEnumValue } from '@/utils/format'
import type { User } from '@/types'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Card, CardContent } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Modal } from '@/components/ui/Modal'
import { EmptyState } from '@/components/ui/EmptyState'
import { SkeletonTable } from '@/components/ui/Skeleton'

const ROLE_OPTIONS = Object.values(UserRole).map((r) => ({ value: r, label: formatEnumValue(r) }))
const roleVariant: Record<string, 'primary' | 'info' | 'warning' | 'danger'> = {
  STUDENT: 'primary',
  FACULTY: 'info',
  DEPARTMENT_OFFICER: 'warning',
  ADMIN: 'danger',
}

export function AdminUsersPage() {
  const me = useAppSelector((s) => s.auth.user)
  const [search, setSearch] = useState('')
  const [role, setRole] = useState<UserRole | ''>('')
  const [isActive, setIsActive] = useState<'true' | 'false' | ''>('')
  const [page, setPage] = useState(1)
  const [creating, setCreating] = useState(false)
  const [editing, setEditing] = useState<User | null>(null)
  const debounced = useDebounce(search, 350)
  useEffect(() => setPage(1), [debounced, role, isActive])

  const query = useQuery({
    queryKey: ['admin-users', debounced, role, isActive, page],
    queryFn: () => usersApi.getAll({ search: debounced.trim(), role, isActive, page, limit: 15 }),
    placeholderData: (prev) => prev,
  })
  const departments = useQuery({ queryKey: ['departments'], queryFn: departmentsApi.getAll })
  const users = query.data?.data ?? []
  const meta = query.data?.meta

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-[var(--text-primary)]">Users</h1>
          <p className="text-[var(--text-secondary)]">Create staff accounts, assign officers to departments and deactivate accounts.</p>
        </div>
        <Button onClick={() => setCreating(true)}>
          <UserPlus className="w-4 h-4 mr-2" /> Add user
        </Button>
      </header>

      {meta?.roleCounts && (
        <div className="flex flex-wrap gap-2">
          {Object.entries(meta.roleCounts).map(([r, n]) => (
            <Badge key={r} variant={roleVariant[r]}>
              {formatEnumValue(r)}: {n}
            </Badge>
          ))}
        </div>
      )}

      <Card className="p-4">
        <CardContent className="grid gap-3 md:grid-cols-4">
          <div className="relative md:col-span-2">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-tertiary)]" />
            <Input aria-label="Search users" className="pl-9" placeholder="Name, email or registration ID" maxLength={100} value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <Select aria-label="Role" value={role} onChange={(e) => setRole(e.target.value as UserRole | '')} options={[{ value: '', label: 'All roles' }, ...ROLE_OPTIONS]} />
          <Select
            aria-label="Account status"
            value={isActive}
            onChange={(e) => setIsActive(e.target.value as typeof isActive)}
            options={[
              { value: '', label: 'Active and inactive' },
              { value: 'true', label: 'Active' },
              { value: 'false', label: 'Deactivated' },
            ]}
          />
        </CardContent>
      </Card>

      <Card className="overflow-hidden p-0">
        <CardContent className="overflow-x-auto">
          {query.isLoading ? (
            <div className="p-4">
              <SkeletonTable />
            </div>
          ) : query.isError ? (
            <EmptyState icon={AlertTriangle} title="Could not load users" description={getErrorMessage(query.error)} />
          ) : users.length === 0 ? (
            <EmptyState icon={Users} title="No users match" description="Try a different search or filter." />
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-[var(--bg-secondary)] text-left text-xs text-[var(--text-tertiary)]">
                <tr>
                  <th className="px-4 py-3 font-medium">Name</th>
                  <th className="px-4 py-3 font-medium">Role</th>
                  <th className="px-4 py-3 font-medium">Department</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Joined</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-color)]">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="px-4 py-3">
                      <p className="font-medium text-[var(--text-primary)]">
                        {u.name} {u.id === me?.id && <span className="text-xs text-[var(--text-tertiary)]">(you)</span>}
                      </p>
                      <p className="text-xs text-[var(--text-tertiary)]">
                        {u.email}
                        {u.registrationId && ` · ${u.registrationId}`}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={roleVariant[u.role]}>{formatEnumValue(u.role)}</Badge>
                    </td>
                    <td className="px-4 py-3 text-[var(--text-secondary)]">{u.department?.name ?? '-'}</td>
                    <td className="px-4 py-3">
                      <Badge variant={u.isActive ? 'success' : 'default'}>{u.isActive ? 'Active' : 'Deactivated'}</Badge>
                    </td>
                    <td className="px-4 py-3 text-[var(--text-tertiary)]">{formatDate(u.createdAt)}</td>
                    <td className="px-4 py-3 text-right">
                      <Button size="sm" variant="ghost" onClick={() => setEditing(u)} aria-label={`Edit ${u.name}`}>
                        <Pencil className="w-4 h-4" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>

      {meta && meta.totalPages > 1 && (
        <div className="flex items-center justify-end gap-2 text-sm text-[var(--text-secondary)]">
          <Button size="sm" variant="secondary" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
            Previous
          </Button>
          {meta.page} / {meta.totalPages}
          <Button size="sm" variant="secondary" disabled={page >= meta.totalPages} onClick={() => setPage((p) => p + 1)}>
            Next
          </Button>
        </div>
      )}

      {creating && <CreateUserModal departments={departments.data ?? []} onClose={() => setCreating(false)} />}
      {editing && <EditUserModal user={editing} isSelf={editing.id === me?.id} departments={departments.data ?? []} onClose={() => setEditing(null)} />}
    </div>
  )
}

type Dept = { id: string; name: string; isActive?: boolean }

function CreateUserModal({ departments, onClose }: { departments: Dept[]; onClose: () => void }) {
  const dispatch = useAppDispatch()
  const queryClient = useQueryClient()
  const [form, setForm] = useState<CreateUserData>({ name: '', email: '', password: '', role: UserRole.DEPARTMENT_OFFICER, departmentId: '', registrationId: '' })
  const [touched, setTouched] = useState(false)

  const errors = useMemo(() => {
    const e: Record<string, string> = {}
    const check = (key: string, schema: { safeParse: (v: unknown) => { success: boolean; error?: { issues: { message: string }[] } } }, value: unknown) => {
      const r = schema.safeParse(value)
      if (!r.success) e[key] = r.error!.issues[0].message
    }
    check('name', nameSchema, form.name)
    check('email', emailSchema, form.email.trim())
    check('password', passwordSchema, form.password)
    if (form.registrationId) check('registrationId', registrationIdSchema, form.registrationId)
    if (form.role === UserRole.DEPARTMENT_OFFICER && !form.departmentId) e.departmentId = 'Officers need a department'
    return e
  }, [form])

  const mutation = useMutation({
    mutationFn: () =>
      usersApi.create({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        role: form.role,
        ...(form.departmentId ? { departmentId: form.departmentId } : {}),
        ...(form.registrationId?.trim() ? { registrationId: form.registrationId.trim() } : {}),
      }),
    onSuccess: (u) => {
      dispatch(addToast({ type: 'success', message: `Account created for ${u.name}` }))
      queryClient.invalidateQueries({ queryKey: ['admin-users'] })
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
    <Modal open onClose={onClose} title="Add user" description="Use this for faculty, officers and admins. Students can sign up themselves." size="md">
      <form className="grid gap-4 sm:grid-cols-2" onSubmit={submit} noValidate>
        <Input label="Full name" value={form.name} maxLength={100} onChange={(e) => setForm({ ...form, name: e.target.value })} error={err('name')} />
        <Input label="Email" type="email" value={form.email} maxLength={150} onChange={(e) => setForm({ ...form, email: e.target.value })} error={err('email')} />
        <Select label="Role" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as UserRole, departmentId: e.target.value === UserRole.DEPARTMENT_OFFICER ? form.departmentId : '' })} options={ROLE_OPTIONS} />
        <Select
          label="Department"
          value={form.departmentId}
          disabled={form.role !== UserRole.DEPARTMENT_OFFICER && form.role !== UserRole.FACULTY}
          onChange={(e) => setForm({ ...form, departmentId: e.target.value })}
          error={err('departmentId')}
          options={[{ value: '', label: 'None' }, ...departments.filter((d) => d.isActive !== false).map((d) => ({ value: d.id, label: d.name }))]}
        />
        <Input label="Temporary password" type="password" autoComplete="new-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} error={err('password')} helperText="8+ chars, upper, lower and a number" />
        <Input label="Registration / staff ID (optional)" value={form.registrationId} maxLength={20} onChange={(e) => setForm({ ...form, registrationId: e.target.value })} error={err('registrationId')} />
        <div className="flex justify-end gap-2 sm:col-span-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={mutation.isPending}>
            Create account
          </Button>
        </div>
      </form>
    </Modal>
  )
}

function EditUserModal({ user, isSelf, departments, onClose }: { user: User; isSelf: boolean; departments: Dept[]; onClose: () => void }) {
  const dispatch = useAppDispatch()
  const queryClient = useQueryClient()
  const [role, setRole] = useState<UserRole>(user.role)
  const [departmentId, setDepartmentId] = useState(user.departmentId ?? '')
  const [active, setActive] = useState(user.isActive)
  const needsDept = role === UserRole.DEPARTMENT_OFFICER && !departmentId

  const mutation = useMutation({
    mutationFn: () =>
      usersApi.update(user.id, {
        ...(role !== user.role ? { role } : {}),
        ...((departmentId || null) !== (user.departmentId ?? null) ? { departmentId: departmentId || null } : {}),
        ...(active !== user.isActive ? { isActive: active } : {}),
      }),
    onSuccess: () => {
      dispatch(addToast({ type: 'success', message: 'User updated' }))
      queryClient.invalidateQueries({ queryKey: ['admin-users'] })
      onClose()
    },
    onError: (err) => dispatch(addToast({ type: 'error', message: getErrorMessage(err) })),
  })

  const unchanged = role === user.role && (departmentId || null) === (user.departmentId ?? null) && active === user.isActive

  return (
    <Modal open onClose={onClose} title={user.name} description={user.email} size="sm">
      <div className="space-y-4">
        <Select label="Role" value={role} disabled={isSelf} onChange={(e) => setRole(e.target.value as UserRole)} options={ROLE_OPTIONS} />
        <Select
          label="Department"
          value={departmentId}
          onChange={(e) => setDepartmentId(e.target.value)}
          error={needsDept ? 'Officers need a department' : undefined}
          options={[{ value: '', label: 'None' }, ...departments.map((d) => ({ value: d.id, label: d.name }))]}
        />
        <label className="flex items-center gap-2 text-sm text-[var(--text-primary)]">
          <input type="checkbox" checked={active} disabled={isSelf} onChange={(e) => setActive(e.target.checked)} />
          Account active
        </label>
        {isSelf && <p className="text-xs text-[var(--text-tertiary)]">You cannot change your own role or deactivate yourself.</p>}
        {!active && user.isActive && <p className="text-xs text-amber-600">Deactivating signs the user out everywhere.</p>}
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button disabled={unchanged || needsDept} loading={mutation.isPending} onClick={() => mutation.mutate()}>
            Save
          </Button>
        </div>
      </div>
    </Modal>
  )
}
