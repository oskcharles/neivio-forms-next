import { createFileRoute } from '@tanstack/react-router'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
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
  uid,
  useStore,
  type ItemStatus,
  type RegisterDef,
  type RegisterField,
  type RegisterItem,
} from '#/lib/store'
import { ItemStatusBadge, PageHeading } from '#/lib/ui'

export const Route = createFileRoute('/registers')({ component: RegistersPage })

const STATUSES: ItemStatus[] = ['free', 'assigned', 'lost', 'retired']

function RegistersPage() {
  const { state, saveRegister, deleteRegister, saveItem, deleteItem } = useStore()
  const [selectedId, setSelectedId] = useState<string>('reg-bicycle')
  const [editingItem, setEditingItem] = useState<RegisterItem | null>(null)
  const [showRegisterForm, setShowRegisterForm] = useState(false)

  const register =
    state.registers.find((r) => r.id === selectedId) ?? state.registers[0]
  const items = register
    ? state.items
        .filter((i) => i.registerId === register.id)
        .sort((a, b) => a.label.localeCompare(b.label))
    : []

  return (
    <div className="space-y-6">
      <PageHeading
        title="Registers"
        intro="Numbered inventory the office hands out — bicycle lots, carpark lots, access cards. Forms pick from a register; approval assigns the item to a unit."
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
                      onClick={() =>
                        setEditingItem({
                          id: uid('item'),
                          registerId: register.id,
                          label: '',
                          status: 'free',
                          unit: null,
                          data: {},
                        })
                      }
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
                            <Button
                              variant="ghost"
                              size="sm"
                              aria-label={`Edit ${i.label}`}
                              onClick={() => setEditingItem(structuredClone(i))}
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

            {editingItem && editingItem.registerId === register.id ? (
              <ItemForm
                key={editingItem.id}
                register={register}
                initial={editingItem}
                onSave={(item) => {
                  saveItem(item)
                  setEditingItem(null)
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
  onSave,
  onCancel,
}: {
  register: RegisterDef
  initial: RegisterItem
  onSave: (i: RegisterItem) => void
  onCancel: () => void
}) {
  const [label, setLabel] = useState(initial.label)
  const [status, setStatus] = useState<ItemStatus>(initial.status)
  const [unit, setUnit] = useState<string>(initial.unit ?? DEMO_UNITS[0])
  const [data, setData] = useState<Record<string, string>>(initial.data)
  const [error, setError] = useState('')

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">
          {initial.label ? `Edit ${initial.label}` : `Add a ${register.itemNoun}`}
        </CardTitle>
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
                <SelectValue />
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
          {status === 'assigned' ? (
            <div className="space-y-1.5">
              <Label htmlFor="item-unit">Assigned to unit (demo)</Label>
              <Select value={unit} onValueChange={setUnit}>
                <SelectTrigger id="item-unit" className="w-full">
                  <SelectValue />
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
                      <SelectValue placeholder="Choose" />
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
        {error ? (
          <p role="alert" className="text-sm font-medium text-red-700">
            {error}
          </p>
        ) : null}
        <div className="flex gap-2">
          <Button
            onClick={() => {
              if (!label.trim())
                return setError(`Give the ${register.itemNoun} a label.`)
              onSave({
                ...initial,
                label: label.trim().toUpperCase(),
                status,
                unit: status === 'assigned' ? unit : null,
                data,
              })
            }}
          >
            Save {register.itemNoun}
          </Button>
          <Button variant="outline" onClick={onCancel}>
            Cancel
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
