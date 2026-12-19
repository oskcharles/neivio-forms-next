import { createFileRoute } from '@tanstack/react-router'
import { Download, FileSpreadsheet, ListPlus, Pencil, Plus, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Button } from '#/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '#/components/ui/card'
import { Input } from '#/components/ui/input'
import { Label } from '#/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '#/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '#/components/ui/table'
import {
  DEMO_UNITS,
  can,
  currentPerson,
  roleOf,
  uid,
  useStore,
  type ItemStatus,
  type RegisterDef,
  type RegisterField,
  type RegisterItem,
} from '#/lib/store'
import {
  parseSpreadsheetFile,
  parseTypedList,
  sampleCsv,
  type ParsedLabels,
} from '#/lib/importLots'
import { Textarea } from '#/components/ui/textarea'
import { ItemStatusBadge, NoAccess, PageHeading, formatDate } from '#/lib/ui'

export const Route = createFileRoute('/registers')({
  component: RegistersPage,
  validateSearch: (s: Record<string, unknown>): { editItem?: string; taken?: string } => ({
    editItem: s.editItem != null ? String(s.editItem) : undefined,
    taken: s.taken != null ? String(s.taken) : undefined,
  }),
})

const STATUSES: ItemStatus[] = ['free', 'reserved', 'assigned', 'lost', 'retired']

function RegistersPage() {
  const {
    state,
    saveRegister,
    deleteRegister,
    saveItem,
    staffEditItem,
    deleteItem,
    addItemsBulk,
  } = useStore()
  const search = Route.useSearch()
  const [selectedId, setSelectedId] = useState<string>(
    () =>
      state.items.find((i) => i.id === search.editItem)?.registerId ??
      'reg-bicycle',
  )
  const [editingItem, setEditingItem] = useState<RegisterItem | null>(() => {
    const target = search.editItem
      ? state.items.find((i) => i.id === search.editItem)
      : undefined
    return target ? structuredClone(target) : null
  })
  const [editMode, setEditMode] = useState<'edit' | 'taken' | 'release'>(
    search.taken === '1' ? 'taken' : 'edit',
  )
  const [showRegisterForm, setShowRegisterForm] = useState(false)
  const [notice, setNotice] = useState('')

  const openItem = (item: RegisterItem, mode: 'edit' | 'taken' | 'release') => {
    setSelectedId(item.registerId)
    setEditingItem(structuredClone(item))
    setEditMode(mode)
    setNotice('')
  }

  // Deep link for demos/screenshots: ?editItem=<id>&taken=1 opens the
  // staff editor for that lot once data is present.
  const [deepLinked, setDeepLinked] = useState(false)
  useEffect(() => {
    if (deepLinked || !search.editItem) return
    const target = state.items.find((i) => i.id === search.editItem)
    if (target) {
      setDeepLinked(true)
      openItem(target, search.taken === '1' ? 'taken' : 'edit')
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.items, search.editItem, search.taken, deepLinked])

  const register =
    state.registers.find((r) => r.id === selectedId) ?? state.registers[0]
  const items = register
    ? state.items
        .filter((i) => i.registerId === register.id)
        .sort((a, b) => a.label.localeCompare(b.label))
    : []

  if (!can(state, 'registers.manage')) {
    return (
      <NoAccess
        title="Registers"
        roleName={roleOf(state, currentPerson(state))?.name ?? 'none'}
        needs="Manage registers"
      />
    )
  }

  return (
    <div className="space-y-6">
      <PageHeading
        title="Registers"
        intro="Numbered inventory the office hands out — bicycle lots, carpark lots, access cards. Forms pick from a register; approval assigns the item to a unit. Condo manager / site staff can also correct a record directly — e.g. a lot physically taken but never recorded."
        action={
          <Button onClick={() => setShowRegisterForm((v) => !v)}>
            <Plus /> New register
          </Button>
        }
      />

      {showRegisterForm ? (
        <RegisterForm
          key="new"
          initial={null}
          onSave={(reg) => {
            saveRegister(reg)
            setSelectedId(reg.id)
            setShowRegisterForm(false)
          }}
          onCancel={() => setShowRegisterForm(false)}
        />
      ) : null}

      <div className="grid items-start gap-4 lg:grid-cols-[280px_minmax(0,1fr)]">
        <ul className="space-y-2">
          {state.registers.map((r) => {
            const its = state.items.filter((i) => i.registerId === r.id)
            const free = its.filter((i) => i.status === 'free').length
            const assigned = its.filter((i) => i.status === 'assigned').length
            return (
              <li key={r.id}>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedId(r.id)
                    setEditingItem(null)
                  }}
                  className={`w-full rounded-lg border p-3 text-left ${
                    register?.id === r.id
                      ? 'border-[#1A4F8A] bg-blue-50'
                      : 'border-slate-200 bg-white hover:bg-slate-50'
                  }`}
                >
                  <span className="block font-semibold text-slate-900">{r.name}</span>
                  <span className="mt-0.5 block text-xs text-slate-500">
                    {its.length} {r.itemNoun}s · {free} free · {assigned} assigned
                  </span>
                </button>
              </li>
            )
          })}
          {state.registers.length === 0 ? (
            <li className="rounded-lg border border-dashed border-slate-300 bg-white p-4 text-sm text-slate-600">
              No registers yet. Create one above.
            </li>
          ) : null}
        </ul>

        {register ? (
          <div className="space-y-4">
            <BulkAdd
              key={`bulk-${register.id}`}
              register={register}
              existingLabels={items.map((i) => i.label)}
              onAdd={(labels) => addItemsBulk(register.id, labels)}
            />

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="flex flex-wrap items-center gap-3 text-base">
                  {register.name}
                  <span className="text-xs font-normal text-slate-500">
                    {register.description}
                  </span>
                  <span className="ml-auto flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setEditMode('edit')
                        setEditingItem({
                          id: uid('item'),
                          registerId: register.id,
                          label: '',
                          status: 'free',
                          unit: null,
                          data: {},
                        })
                      }}
                    >
                      <Plus /> Add {register.itemNoun}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label={`Delete register ${register.name}`}
                      onClick={() => {
                        if (
                          window.confirm(
                            `Delete register “${register.name}” and all its items?`,
                          )
                        )
                          deleteRegister(register.id)
                      }}
                    >
                      <Trash2 />
                    </Button>
                  </span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                {items.length === 0 ? (
                  <p className="text-sm text-slate-500">
                    No {register.itemNoun}s yet. Add the first one.
                  </p>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>{register.itemNoun}</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Unit</TableHead>
                        {register.fields.map((f) => (
                          <TableHead key={f.id}>{f.label}</TableHead>
                        ))}
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {items.map((i) => (
                        <TableRow key={i.id}>
                          <TableCell className="font-semibold">{i.label}</TableCell>
                          <TableCell>
                            <ItemStatusBadge status={i.status} />
                          </TableCell>
                          <TableCell>{i.unit ?? '—'}</TableCell>
                          {register.fields.map((f) => (
                            <TableCell key={f.id} className="text-slate-600">
                              {i.data[f.id] || '—'}
                            </TableCell>
                          ))}
                          <TableCell className="text-right">
                            {i.status !== 'assigned' ? (
                              <Button
                                variant="outline"
                                size="sm"
                                className="mr-1"
                                onClick={() => openItem(i, 'taken')}
                              >
                                Record as taken
                              </Button>
                            ) : null}
                            {i.status === 'assigned' ||
                            i.status === 'reserved' ? (
                              <Button
                                variant="outline"
                                size="sm"
                                className="mr-1"
                                onClick={() => openItem(i, 'release')}
                              >
                                Release
                              </Button>
                            ) : null}
                            <Button
                              variant="ghost"
                              size="sm"
                              aria-label={`Edit ${i.label}`}
                              onClick={() => openItem(i, 'edit')}
                            >
                              <Pencil />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              aria-label={`Delete ${i.label}`}
                              onClick={() => {
                                if (window.confirm(`Delete ${i.label}?`))
                                  deleteItem(i.id)
                              }}
                            >
                              <Trash2 />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>

            {notice ? (
              <p className="rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-900">
                {notice}
              </p>
            ) : null}
            {editingItem && editingItem.registerId === register.id ? (
              <ItemForm
                key={`${editingItem.id}-${editMode}`}
                register={register}
                initial={editingItem}
                mode={editMode}
                isNew={!state.items.some((i) => i.id === editingItem.id)}
                onSave={(item, actionLabel) => {
                  if (state.items.some((i) => i.id === item.id)) {
                    const err = staffEditItem(
                      item.id,
                      {
                        label: item.label,
                        status: item.status,
                        unit: item.unit,
                        data: item.data,
                        officeNote: item.officeNote ?? '',
                      },
                      actionLabel,
                    )
                    if (err) return err
                    setNotice(
                      `${item.label} updated by office. The change is in its history.`,
                    )
                  } else {
                    saveItem(item)
                    setNotice(`${item.label} added.`)
                  }
                  setEditingItem(null)
                  return null
                }}
                onCancel={() => setEditingItem(null)}
              />
            ) : null}

            <details className="rounded-lg border border-slate-200 bg-white p-4">
              <summary className="cursor-pointer text-sm font-semibold text-[#0F2D5C]">
                Edit register definition (name &amp; fields)
              </summary>
              <div className="mt-4">
                <RegisterForm
                  key={register.id}
                  initial={register}
                  onSave={saveRegister}
                  onCancel={() => undefined}
                />
              </div>
            </details>
          </div>
        ) : null}
      </div>
    </div>
  )
}

function RegisterForm({
  initial,
  onSave,
  onCancel,
}: {
  initial: RegisterDef | null
  onSave: (r: RegisterDef) => void
  onCancel: () => void
}) {
  const [name, setName] = useState(initial?.name ?? '')
  const [itemNoun, setItemNoun] = useState(initial?.itemNoun ?? 'lot')
  const [description, setDescription] = useState(initial?.description ?? '')
  const [fields, setFields] = useState<RegisterField[]>(
    initial?.fields ?? [{ id: uid('rf'), label: '', type: 'text', options: [] }],
  )
  const [error, setError] = useState('')

  const patchField = (id: string, patch: Partial<RegisterField>) =>
    setFields(fields.map((f) => (f.id === id ? { ...f, ...patch } : f)))

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">
          {initial ? `Edit ${initial.name}` : 'Define a register'}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-4 md:grid-cols-3">
          <div className="space-y-1.5">
            <Label htmlFor="reg-name">Register name</Label>
            <Input
              id="reg-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Access cards"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="reg-noun">Each item is a…</Label>
            <Input
              id="reg-noun"
              value={itemNoun}
              onChange={(e) => setItemNoun(e.target.value)}
              placeholder="lot / card / key"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="reg-desc">Description</Label>
            <Input
              id="reg-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
        </div>

        <div>
          <p className="mb-2 text-sm font-semibold">Fields recorded per item</p>
          <ul className="space-y-2">
            {fields.map((f) => (
              <li key={f.id} className="flex flex-wrap items-center gap-2">
                <Input
                  aria-label="Field label"
                  className="w-48"
                  value={f.label}
                  placeholder="Field label"
                  onChange={(e) => patchField(f.id, { label: e.target.value })}
                />
                <Select
                  value={f.type}
                  onValueChange={(v) =>
                    patchField(f.id, { type: v as RegisterField['type'] })
                  }
                >
                  <SelectTrigger className="w-36" aria-label="Field type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="text">Text</SelectItem>
                    <SelectItem value="number">Number</SelectItem>
                    <SelectItem value="date">Date</SelectItem>
                    <SelectItem value="select">Choice list</SelectItem>
                  </SelectContent>
                </Select>
                {f.type === 'select' ? (
                  <Input
                    aria-label="Options, comma separated"
                    className="w-56"
                    value={f.options.join(', ')}
                    placeholder="Options, comma separated"
                    onChange={(e) =>
                      patchField(f.id, {
                        options: e.target.value.split(',').map((o) => o.trim()),
                      })
                    }
                  />
                ) : null}
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label="Remove field"
                  onClick={() => setFields(fields.filter((x) => x.id !== f.id))}
                >
                  <Trash2 />
                </Button>
              </li>
            ))}
          </ul>
          <Button
            variant="outline"
            size="sm"
            className="mt-2"
            onClick={() =>
              setFields([
                ...fields,
                { id: uid('rf'), label: '', type: 'text', options: [] },
              ])
            }
          >
            <Plus /> Add field
          </Button>
        </div>

        {error ? (
          <p role="alert" className="text-sm font-medium text-red-700">
            {error}
          </p>
        ) : null}
        <div className="flex gap-2">
          <Button
            onClick={() => {
              if (!name.trim()) return setError('Give the register a name.')
              onSave({
                id: initial?.id ?? uid('reg'),
                name: name.trim(),
                itemNoun: itemNoun.trim() || 'item',
                description,
                fields: fields
                  .filter((f) => f.label.trim())
                  .map((f) => ({ ...f, options: f.options.filter(Boolean) })),
              })
            }}
          >
            {initial ? 'Save register' : 'Create register'}
          </Button>
          {initial ? null : (
            <Button variant="outline" onClick={onCancel}>
              Cancel
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

function ItemForm({
  register,
  initial,
  mode,
  isNew,
  onSave,
  onCancel,
}: {
  register: RegisterDef
  initial: RegisterItem
  mode: 'edit' | 'taken' | 'release'
  isNew: boolean
  onSave: (i: RegisterItem, actionLabel: string) => string | null
  onCancel: () => void
}) {
  const [label, setLabel] = useState(initial.label)
  const [status, setStatus] = useState<ItemStatus>(
    mode === 'taken'
      ? 'assigned'
      : mode === 'release'
        ? 'free'
        : initial.status,
  )
  const [unit, setUnit] = useState<string>(initial.unit ?? DEMO_UNITS[0])
  const [data, setData] = useState<Record<string, string>>(initial.data)
  const [officeNote, setOfficeNote] = useState(initial.officeNote ?? '')
  const [confirmedOverride, setConfirmedOverride] = useState(false)
  const [error, setError] = useState('')

  const overriding =
    !isNew &&
    (initial.status === 'assigned' || initial.status === 'reserved') &&
    (status !== initial.status ||
      ((status === 'assigned' || status === 'reserved') &&
        unit !== initial.unit))
  const title = isNew
    ? `Add a ${register.itemNoun}`
    : mode === 'taken'
      ? `Record ${initial.label} as taken (office)`
      : mode === 'release'
        ? `Release ${initial.label} back to free (office)`
        : `Edit ${initial.label} (office)`
  const actionLabel =
    mode === 'taken'
      ? 'Recorded as taken by office'
      : mode === 'release'
        ? 'Released by office'
        : 'Edited by office'

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">{title}</CardTitle>
        <p className="text-sm text-slate-500">
          {mode === 'taken'
            ? `Use this when the ${register.itemNoun} is physically taken but was never recorded. Pick the unit and describe what is there — no resident form needed.`
            : 'Condo manager / site staff correction. Every change is written to this record’s history below.'}
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-4 md:grid-cols-3">
          <div className="space-y-1.5">
            <Label htmlFor="item-label">Label (e.g. B-09)</Label>
            <Input
              id="item-label"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="item-status">Status</Label>
            <Select value={status} onValueChange={(v) => setStatus(v as ItemStatus)}>
              <SelectTrigger id="item-status" className="w-full">
                <SelectValue>{status}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                {STATUSES.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {status === 'assigned' || status === 'reserved' ? (
            <div className="space-y-1.5">
              <Label htmlFor="item-unit">
                {mode === 'taken' ? 'Taken by unit (demo)' : 'Assigned to unit (demo)'}
              </Label>
              <Select value={unit} onValueChange={setUnit}>
                <SelectTrigger id="item-unit" className="w-full">
                  <SelectValue>{unit} (demo)</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {DEMO_UNITS.map((u) => (
                    <SelectItem key={u} value={u}>
                      {u} (demo)
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ) : null}
        </div>
        {register.fields.length ? (
          <div className="grid gap-4 md:grid-cols-3">
            {register.fields.map((f) => (
              <div key={f.id} className="space-y-1.5">
                <Label htmlFor={`item-${f.id}`}>{f.label}</Label>
                {f.type === 'select' ? (
                  <Select
                    value={data[f.id] || undefined}
                    onValueChange={(v) => setData({ ...data, [f.id]: v })}
                  >
                    <SelectTrigger id={`item-${f.id}`} className="w-full">
                      <SelectValue placeholder="Choose">
                        {data[f.id] || undefined}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {f.options.map((o) => (
                        <SelectItem key={o} value={o}>
                          {o}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : (
                  <Input
                    id={`item-${f.id}`}
                    type={f.type === 'number' ? 'number' : f.type === 'date' ? 'date' : 'text'}
                    value={data[f.id] ?? ''}
                    onChange={(e) => setData({ ...data, [f.id]: e.target.value })}
                  />
                )}
              </div>
            ))}
          </div>
        ) : null}
        <div className="space-y-1.5">
          <Label htmlFor="item-office-note">Office note (holder / staff note)</Label>
          <Textarea
            id="item-office-note"
            rows={2}
            placeholder="e.g. Seen at rack 19 Dec, owner confirmed at office counter (demo)."
            value={officeNote}
            onChange={(e) => setOfficeNote(e.target.value)}
          />
        </div>
        {overriding ? (
          <div className="space-y-2 rounded-md border border-amber-300 bg-amber-50 p-3">
            <p className="text-sm font-semibold text-amber-900">
              Warning: {initial.label} is currently {initial.status}
              {initial.unit ? ` for ${initial.unit}` : ''}. Saving will
              override that record
              {status === 'free'
                ? ' and make it free for anyone to pick'
                : (status === 'assigned' || status === 'reserved') &&
                    unit !== initial.unit
                  ? ` and move it to ${unit}`
                  : ''}
              .
            </p>
            <label className="flex items-center gap-2 text-sm text-amber-900">
              <input
                type="checkbox"
                checked={confirmedOverride}
                onChange={(e) => setConfirmedOverride(e.target.checked)}
              />
              Yes, I checked — override the existing record.
            </label>
          </div>
        ) : null}
        {initial.history?.length ? (
          <div className="rounded-md border border-slate-200 bg-slate-50 p-3">
            <p className="text-sm font-semibold text-[#0F2D5C]">
              History of {initial.label}
            </p>
            <ul className="mt-1.5 space-y-1 text-sm text-slate-700">
              {[...initial.history].reverse().map((h, n) => (
                <li key={n}>
                  <span className="text-xs text-slate-500">
                    {formatDate(h.at)}
                  </span>{' '}
                  {h.text}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        {error ? (
          <p role="alert" className="text-sm font-medium text-red-700">
            {error}
          </p>
        ) : null}
        <div className="flex gap-2">
          <Button
            disabled={overriding && !confirmedOverride}
            onClick={() => {
              if (!label.trim())
                return setError(`Give the ${register.itemNoun} a label.`)
              const err = onSave(
                {
                  ...initial,
                  label: label.trim().toUpperCase(),
                  status,
                  unit:
                    status === 'assigned' || status === 'reserved'
                      ? unit
                      : null,
                  data,
                  officeNote,
                },
                actionLabel,
              )
              setError(err ?? '')
            }}
          >
            {mode === 'taken'
              ? `Record ${label || register.itemNoun} as taken`
              : mode === 'release'
                ? `Release ${label || register.itemNoun}`
                : `Save ${register.itemNoun}`}
          </Button>
          <Button variant="outline" onClick={onCancel}>
            Cancel
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

function BulkAdd({
  register,
  existingLabels,
  onAdd,
}: {
  register: RegisterDef
  existingLabels: string[]
  onAdd: (labels: string[]) => { added: string[]; skipped: string[] }
}) {
  const [preview, setPreview] = useState<{
    parsed: ParsedLabels
    source: string
  } | null>(null)
  const [typed, setTyped] = useState('')
  const [summary, setSummary] = useState('')
  const [error, setError] = useState('')

  const existing = new Set(existingLabels.map((l) => l.toUpperCase()))
  const alreadyThere = preview
    ? preview.parsed.labels.filter((l) => existing.has(l))
    : []
  const newOnes = preview
    ? preview.parsed.labels.filter((l) => !existing.has(l))
    : []

  const confirm = () => {
    if (!preview) return
    const { added, skipped } = onAdd(preview.parsed.labels)
    setSummary(
      `Added ${added.length} ${register.itemNoun}${added.length === 1 ? '' : 's'}` +
        (added.length ? ` (${added.join(', ')})` : '') +
        `. Skipped ${skipped.length} already in the register` +
        (skipped.length ? ` (${skipped.join(', ')})` : '') +
        '. New lots start as free.',
    )
    setPreview(null)
    setTyped('')
  }

  const downloadSample = () => {
    const blob = new Blob([sampleCsv(register.itemNoun)], {
      type: 'text/csv',
    })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${register.name.toLowerCase().replace(/\s+/g, '-')}-sample.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">
          Add many {register.itemNoun}s at once
        </CardTitle>
        <p className="text-sm text-slate-500">
          Lots are predefined by the office. Import an Excel file, or type/paste
          the whole list. You preview before anything is added.
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2 rounded-md border border-slate-200 p-3">
            <p className="flex items-center gap-2 text-sm font-semibold text-[#0F2D5C]">
              <FileSpreadsheet className="size-4" /> Import Excel / CSV
            </p>
            <p className="text-xs text-slate-500">
              .xlsx, .xls or .csv. One lot per row — a column headed “lot” (or
              label/id) is used if present, otherwise the first column.
            </p>
            <Input
              type="file"
              accept=".xlsx,.xls,.csv"
              aria-label="Import lots from Excel or CSV"
              onChange={async (e) => {
                const file = e.target.files?.[0]
                e.target.value = ''
                if (!file) return
                setError('')
                setSummary('')
                try {
                  const parsed = await parseSpreadsheetFile(file)
                  if (!parsed.labels.length)
                    setError(`No ${register.itemNoun}s found in ${file.name}.`)
                  else setPreview({ parsed, source: file.name })
                } catch {
                  setError(
                    `Could not read ${file.name}. Check it is a real .xlsx, .xls or .csv file.`,
                  )
                }
              }}
            />
            <Button variant="outline" size="sm" onClick={downloadSample}>
              <Download /> Sample template (CSV)
            </Button>
          </div>

          <div className="space-y-2 rounded-md border border-slate-200 p-3">
            <p className="flex items-center gap-2 text-sm font-semibold text-[#0F2D5C]">
              <ListPlus className="size-4" /> Type or paste a list
            </p>
            <Textarea
              aria-label={`Type ${register.itemNoun}s, one per line`}
              rows={4}
              placeholder={'B-25\nB-26\nB-27'}
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
            />
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={!typed.trim()}
                onClick={() => {
                  setError('')
                  setSummary('')
                  setPreview({
                    parsed: parseTypedList(typed),
                    source: 'typed list',
                  })
                }}
              >
                Preview list
              </Button>
              <span className="text-xs text-slate-500">
                One per line; commas work too.
              </span>
            </div>
          </div>
        </div>

        {error ? (
          <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-800">
            {error}
          </p>
        ) : null}
        {summary ? (
          <p className="rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-900">
            {summary}
          </p>
        ) : null}

        {preview ? (
          <div className="space-y-3 rounded-md border border-[#1A4F8A] bg-blue-50 p-3">
            <p className="text-sm font-semibold text-[#0F2D5C]">
              Preview from {preview.source}: {newOnes.length} new{' '}
              {register.itemNoun}
              {newOnes.length === 1 ? '' : 's'} to add
              {alreadyThere.length
                ? `, ${alreadyThere.length} already in the register (skipped)`
                : ''}
              {preview.parsed.duplicates.length
                ? `, duplicates in input: ${preview.parsed.duplicates.join(', ')}`
                : ''}
              {preview.parsed.blanks
                ? `, ${preview.parsed.blanks} blank row(s) skipped`
                : ''}
              .
            </p>
            <div className="flex max-h-40 flex-wrap gap-1.5 overflow-y-auto">
              {preview.parsed.labels.map((l) => (
                <span
                  key={l}
                  className={`rounded-full border px-3 py-1 text-sm font-semibold ${
                    existing.has(l)
                      ? 'border-slate-300 bg-slate-100 text-slate-400 line-through'
                      : 'border-[#0F2D5C] bg-white text-[#0F2D5C]'
                  }`}
                >
                  {l}
                </span>
              ))}
            </div>
            <div className="flex gap-2">
              <Button onClick={confirm} disabled={newOnes.length === 0}>
                Add {newOnes.length} {register.itemNoun}
                {newOnes.length === 1 ? '' : 's'} as free
              </Button>
              <Button variant="outline" onClick={() => setPreview(null)}>
                Cancel
              </Button>
            </div>
          </div>
        ) : null}
      </CardContent>
    </Card>
  )
}
