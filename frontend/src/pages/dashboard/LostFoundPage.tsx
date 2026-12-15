import { ChangeEvent, FormEvent, useEffect, useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { format, subYears } from 'date-fns'
import { AlertTriangle, Calendar, Check, ImagePlus, MapPin, PackageSearch, Plus, Search, X } from 'lucide-react'
import { getErrorMessage, lostFoundApi } from '@/api'
import type { CreateLostFoundData } from '@/api/campus.api'
import { useAppDispatch } from '@/store/hooks'
import { addToast } from '@/store/uiSlice'
import { useDebounce } from '@/hooks/useDebounce'
import { formatDate, formatEnumValue, formatRelative } from '@/utils/format'
import type { LostFoundCategory, LostFoundItem, LostFoundType } from '@/types'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Textarea } from '@/components/ui/Textarea'
import { Select } from '@/components/ui/Select'
import { Card, CardContent } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Modal } from '@/components/ui/Modal'
import { EmptyState } from '@/components/ui/EmptyState'
import { SkeletonCard } from '@/components/ui/Skeleton'
import { cn } from '@/lib/cn'

const CATEGORIES: LostFoundCategory[] = ['ELECTRONICS', 'DOCUMENTS', 'ID_CARD', 'KEYS', 'BAGS', 'CLOTHING', 'BOOKS', 'ACCESSORIES', 'OTHER']
const MAX_IMAGE_BYTES = 2 * 1024 * 1024
const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/gif', 'image/webp']

const statusVariant: Record<string, 'success' | 'warning' | 'default' | 'info'> = {
  OPEN: 'info',
  CLAIMED: 'warning',
  RETURNED: 'success',
  CLOSED: 'default',
}

// Local calendar dates (toISOString would give yesterday before 05:00 in PKT).
const todayIso = () => format(new Date(), 'yyyy-MM-dd')
const yearAgoIso = () => format(subYears(new Date(), 1), 'yyyy-MM-dd')

export function LostFoundPage() {
  const [tab, setTab] = useState<'board' | 'mine'>('board')
  const [type, setType] = useState<LostFoundType | ''>('')
  const [category, setCategory] = useState<LostFoundCategory | ''>('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [showCreate, setShowCreate] = useState(false)
  const [selected, setSelected] = useState<LostFoundItem | null>(null)
  const debouncedSearch = useDebounce(search, 350)

  useEffect(() => setPage(1), [tab, type, category, debouncedSearch])

  const query = useQuery({
    queryKey: ['lost-found', tab, type, category, debouncedSearch, page],
    queryFn: () =>
      lostFoundApi.getAll({
        page,
        limit: 12,
        type,
        category,
        search: debouncedSearch.trim(),
        mine: tab === 'mine',
      }),
    placeholderData: (prev) => prev,
  })

  const items = query.data?.data ?? []
  const meta = query.data?.meta

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">Lost & Found</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Report lost items or things you found on campus. Claims are verified by the owner or campus Security.
          </p>
        </div>
        <Button onClick={() => setShowCreate(true)}>
          <Plus className="w-4 h-4 mr-2" /> Report item
        </Button>
      </header>

      <div className="flex gap-2" role="tablist">
        {(['board', 'mine'] as const).map((t) => (
          <button
            key={t}
            role="tab"
            aria-selected={tab === t}
            onClick={() => setTab(t)}
            className={cn(
              'rounded-lg px-4 py-2 text-sm font-medium transition',
              tab === t ? 'bg-brand-primary text-white' : 'text-[var(--text-secondary)] hover:bg-[var(--bg-tertiary)]'
            )}
          >
            {t === 'board' ? 'Campus board' : 'My reports & claims'}
          </button>
        ))}
      </div>

      <Card className="p-4">
        <CardContent className="grid gap-3 md:grid-cols-4">
          <div className="relative md:col-span-2">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-tertiary)]" />
            <Input aria-label="Search items" className="pl-9" placeholder="Search title, description or place" value={search} maxLength={100} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <Select
            aria-label="Type"
            value={type}
            onChange={(e) => setType(e.target.value as LostFoundType | '')}
            options={[
              { value: '', label: 'Lost and found' },
              { value: 'LOST', label: 'Lost items' },
              { value: 'FOUND', label: 'Found items' },
            ]}
          />
          <Select
            aria-label="Category"
            value={category}
            onChange={(e) => setCategory(e.target.value as LostFoundCategory | '')}
            options={[{ value: '', label: 'All categories' }, ...CATEGORIES.map((c) => ({ value: c, label: formatEnumValue(c) }))]}
          />
        </CardContent>
      </Card>

      {query.isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : query.isError ? (
        <EmptyState icon={AlertTriangle} title="Could not load items" description={getErrorMessage(query.error)} action={{ label: 'Retry', onClick: () => query.refetch() }} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={PackageSearch}
          title={tab === 'mine' ? 'You have no reports or claims' : 'Nothing on the board'}
          description="Lost something or found something? Post it so others can help."
          action={{ label: 'Report item', onClick: () => setShowCreate(true) }}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <button
              type="button"
              key={item.id}
              onClick={() => setSelected(item)}
              className="overflow-hidden rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] text-left transition hover:border-brand-primary/60 hover:shadow-sm"
            >
              <div className="relative h-36 bg-[var(--bg-tertiary)]">
                {item.imageUrl ? (
                  <img src={item.imageUrl} alt={item.title} className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full items-center justify-center text-[var(--text-tertiary)]">
                    <PackageSearch className="w-10 h-10" />
                  </div>
                )}
                <span
                  className={cn(
                    'absolute left-3 top-3 rounded-full px-2.5 py-0.5 text-xs font-semibold text-white',
                    item.type === 'LOST' ? 'bg-red-500' : 'bg-green-600'
                  )}
                >
                  {item.type === 'LOST' ? 'Lost' : 'Found'}
                </span>
              </div>
              <div className="space-y-2 p-4">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-semibold text-[var(--text-primary)] line-clamp-1">{item.title}</h3>
                  <Badge variant={statusVariant[item.status]}>{formatEnumValue(item.status)}</Badge>
                </div>
                <p className="text-sm text-[var(--text-secondary)] line-clamp-2">{item.description}</p>
                <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-[var(--text-tertiary)]">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3 h-3" /> {item.location}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="w-3 h-3" /> {formatDate(item.occurredOn)}
                  </span>
                </div>
              </div>
            </button>
          ))}
        </div>
      )}

      {meta && meta.totalPages > 1 && (
        <div className="flex justify-center gap-2">
          <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
            Previous
          </Button>
          <span className="self-center text-sm text-[var(--text-secondary)]">
            {meta.page} / {meta.totalPages}
          </span>
          <Button variant="secondary" size="sm" disabled={page >= meta.totalPages} onClick={() => setPage((p) => p + 1)}>
            Next
          </Button>
        </div>
      )}

      <CreateItemModal open={showCreate} onClose={() => setShowCreate(false)} />
      {selected && <ItemDetailModal item={selected} onClose={() => setSelected(null)} onChanged={setSelected} />}
    </div>
  )
}

function CreateItemModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const dispatch = useAppDispatch()
  const queryClient = useQueryClient()
  const empty: CreateLostFoundData = { type: 'LOST', title: '', description: '', category: 'OTHER', location: '', occurredOn: todayIso() }
  const [form, setForm] = useState<CreateLostFoundData>(empty)
  const [touched, setTouched] = useState(false)

  const errors = useMemo(() => {
    const e: Record<string, string> = {}
    if (form.title.trim().length < 3) e.title = 'Title must be at least 3 characters'
    if (form.description.trim().length < 10) e.description = 'Add a few details (at least 10 characters)'
    if (form.location.trim().length < 2) e.location = 'Where was it lost or found?'
    if (!form.occurredOn || form.occurredOn > todayIso() || form.occurredOn < yearAgoIso()) e.occurredOn = 'Pick a date within the past year'
    return e
  }, [form])

  const onImage = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (!IMAGE_TYPES.includes(file.type)) {
      dispatch(addToast({ type: 'error', message: 'Use a PNG, JPG, GIF or WEBP image' }))
      return
    }
    if (file.size > MAX_IMAGE_BYTES) {
      dispatch(addToast({ type: 'error', message: 'Image must be 2 MB or smaller' }))
      return
    }
    const reader = new FileReader()
    reader.onload = () => setForm((f) => ({ ...f, imageUrl: String(reader.result) }))
    reader.readAsDataURL(file)
  }

  const mutation = useMutation({
    mutationFn: () =>
      lostFoundApi.create({
        ...form,
        title: form.title.trim(),
        description: form.description.trim(),
        location: form.location.trim(),
      }),
    onSuccess: () => {
      dispatch(addToast({ type: 'success', message: 'Item posted to the board' }))
      queryClient.invalidateQueries({ queryKey: ['lost-found'] })
      setForm(empty)
      setTouched(false)
      onClose()
    },
    onError: (err) => dispatch(addToast({ type: 'error', message: getErrorMessage(err) })),
  })

  const submit = (e: FormEvent) => {
    e.preventDefault()
    setTouched(true)
    if (!Object.keys(errors).length) mutation.mutate()
  }

  return (
    <Modal open={open} onClose={onClose} title="Report an item" size="md">
      <form className="space-y-4" onSubmit={submit} noValidate>
        <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Lost or found">
          {(['LOST', 'FOUND'] as const).map((t) => (
            <button
              key={t}
              type="button"
              role="radio"
              aria-checked={form.type === t}
              onClick={() => setForm({ ...form, type: t })}
              className={cn(
                'rounded-lg border-2 p-3 text-sm font-semibold transition',
                form.type === t ? 'border-brand-primary bg-brand-primary/10 text-brand-primary' : 'border-[var(--border-color)] text-[var(--text-secondary)]'
              )}
            >
              {t === 'LOST' ? 'I lost something' : 'I found something'}
            </button>
          ))}
        </div>
        <Input label="What is it?" maxLength={150} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} error={touched ? errors.title : undefined} placeholder="Black HP laptop charger" />
        <Textarea
          label="Description"
          rows={3}
          maxLength={2000}
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          error={touched ? errors.description : undefined}
          helperText="Mention colour, brand and anything distinctive. Keep one detail secret to verify the owner."
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Select label="Category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as LostFoundCategory })} options={CATEGORIES.map((c) => ({ value: c, label: formatEnumValue(c) }))} />
          <Input
            type="date"
            label={form.type === 'LOST' ? 'Date lost' : 'Date found'}
            min={yearAgoIso()}
            max={todayIso()}
            value={form.occurredOn}
            onChange={(e) => setForm({ ...form, occurredOn: e.target.value })}
            error={touched ? errors.occurredOn : undefined}
          />
        </div>
        <Input label="Location" maxLength={200} value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} error={touched ? errors.location : undefined} placeholder="Library, 2nd floor" />
        <div>
          <p className="mb-2 text-sm font-medium text-[var(--text-primary)]">Photo (optional)</p>
          {form.imageUrl ? (
            <div className="relative w-40">
              <img src={form.imageUrl} alt="Preview" className="h-28 w-40 rounded-lg object-cover" />
              <button type="button" aria-label="Remove photo" onClick={() => setForm({ ...form, imageUrl: undefined })} className="absolute -right-2 -top-2 rounded-full bg-red-500 p-1 text-white">
                <X className="w-3 h-3" />
              </button>
            </div>
          ) : (
            <label className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-dashed border-[var(--border-color)] p-4 text-sm text-[var(--text-secondary)] hover:border-brand-primary">
              <ImagePlus className="w-4 h-4" /> Upload a photo (max 2 MB)
              <input type="file" accept={IMAGE_TYPES.join(',')} className="hidden" onChange={onImage} />
            </label>
          )}
        </div>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={mutation.isPending}>
            Post
          </Button>
        </div>
      </form>
    </Modal>
  )
}

function ItemDetailModal({ item, onClose, onChanged }: { item: LostFoundItem; onClose: () => void; onChanged: (i: LostFoundItem) => void }) {
  const dispatch = useAppDispatch()
  const queryClient = useQueryClient()
  const [message, setMessage] = useState('')

  const done = (updated: LostFoundItem, msg: string) => {
    dispatch(addToast({ type: 'success', message: msg }))
    queryClient.invalidateQueries({ queryKey: ['lost-found'] })
    onChanged(updated)
    setMessage('')
  }
  const onError = (err: unknown) => dispatch(addToast({ type: 'error', message: getErrorMessage(err) }))

  const claim = useMutation({ mutationFn: () => lostFoundApi.claim(item.id, message.trim()), onSuccess: (u) => done(u, 'Claim sent. The reporter and Security have been notified.'), onError })
  const resolve = useMutation({
    mutationFn: (decision: 'APPROVE' | 'REJECT') => lostFoundApi.resolveClaim(item.id, decision),
    onSuccess: (u) => done(u, u.status === 'RETURNED' ? 'Marked as returned' : 'Claim rejected, item is back on the board'),
    onError,
  })
  const close = useMutation({ mutationFn: () => lostFoundApi.close(item.id), onSuccess: (u) => done(u, 'Listing closed'), onError })

  const p = item.permissions
  const active = item.status === 'OPEN' || item.status === 'CLAIMED'

  return (
    <Modal open onClose={onClose} title={item.title} size="md">
      <div className="space-y-4">
        {item.imageUrl && <img src={item.imageUrl} alt={item.title} className="max-h-64 w-full rounded-lg object-cover" />}
        <div className="flex flex-wrap gap-2">
          <Badge variant={item.type === 'LOST' ? 'danger' : 'success'}>{item.type === 'LOST' ? 'Lost' : 'Found'}</Badge>
          <Badge variant={statusVariant[item.status]}>{formatEnumValue(item.status)}</Badge>
          <Badge>{formatEnumValue(item.category)}</Badge>
        </div>
        <p className="whitespace-pre-wrap text-sm text-[var(--text-secondary)]">{item.description}</p>
        <dl className="grid grid-cols-2 gap-3 text-sm">
          <div>
            <dt className="text-xs text-[var(--text-tertiary)]">Location</dt>
            <dd className="text-[var(--text-primary)]">{item.location}</dd>
          </div>
          <div>
            <dt className="text-xs text-[var(--text-tertiary)]">Date</dt>
            <dd className="text-[var(--text-primary)]">{formatDate(item.occurredOn)}</dd>
          </div>
          <div>
            <dt className="text-xs text-[var(--text-tertiary)]">Reported by</dt>
            <dd className="text-[var(--text-primary)]">
              {item.reportedBy?.name ?? '-'}
              {item.reportedBy?.email && <span className="block text-xs text-[var(--text-tertiary)]">{item.reportedBy.email}</span>}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[var(--text-tertiary)]">Posted</dt>
            <dd className="text-[var(--text-primary)]">{formatRelative(item.createdAt)}</dd>
          </div>
        </dl>

        {item.status === 'CLAIMED' && item.claimMessage && (
          <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm dark:border-amber-700 dark:bg-amber-900/20">
            <p className="font-medium text-[var(--text-primary)]">
              Claim by {item.claimedBy?.name}
              {item.claimedBy?.email && <span className="font-normal text-[var(--text-tertiary)]"> · {item.claimedBy.email}</span>}
            </p>
            <p className="mt-1 text-[var(--text-secondary)]">“{item.claimMessage}”</p>
          </div>
        )}
        {item.status === 'CLAIMED' && !item.claimMessage && <p className="text-sm text-[var(--text-tertiary)]">Someone has claimed this item and it is being verified.</p>}

        {p.canClaim && (
          <div className="space-y-2">
            <Textarea
              label={item.type === 'FOUND' ? 'Prove it is yours' : 'Tell the owner where you found it'}
              rows={3}
              maxLength={1000}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              helperText={`${message.trim().length}/15 characters minimum`}
            />
            <Button disabled={message.trim().length < 15} loading={claim.isPending} onClick={() => claim.mutate()}>
              {item.type === 'FOUND' ? 'This is mine' : 'I found it'}
            </Button>
          </div>
        )}

        {p.canResolve && item.status === 'CLAIMED' && (
          <div className="flex flex-wrap gap-2">
            <Button variant="success" loading={resolve.isPending && resolve.variables === 'APPROVE'} onClick={() => resolve.mutate('APPROVE')}>
              <Check className="w-4 h-4 mr-2" /> Verify & mark returned
            </Button>
            <Button variant="secondary" loading={resolve.isPending && resolve.variables === 'REJECT'} onClick={() => resolve.mutate('REJECT')}>
              Reject claim
            </Button>
          </div>
        )}
        {p.canResolve && active && (
          <Button variant="ghost" size="sm" loading={close.isPending} onClick={() => close.mutate()}>
            Close listing
          </Button>
        )}
      </div>
    </Modal>
  )
}
