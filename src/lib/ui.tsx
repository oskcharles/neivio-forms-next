import { useState } from 'react'
import { Badge } from '#/components/ui/badge'
import { Checkbox } from '#/components/ui/checkbox'
import { Input } from '#/components/ui/input'
import { Label } from '#/components/ui/label'
import { Textarea } from '#/components/ui/textarea'
import {
  STATUS_LABELS,
  type Answer,
  type FormField,
  type ItemStatus,
  type State,
  type SubmissionStatus,
} from './store'

export function PageHeading({
  title,
  intro,
  action,
}: {
  title: string
  intro: string
  action?: React.ReactNode
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div className="max-w-2xl">
        <h1 className="text-2xl font-bold tracking-tight text-[#0F2D5C]">{title}</h1>
        <p className="mt-1 text-sm leading-6 text-slate-600">{intro}</p>
      </div>
      {action}
    </div>
  )
}

/** Plain note when the current role cannot use a page/action. */
export function NoAccess({
  title,
  roleName,
  needs,
}: {
  title: string
  roleName: string
  needs: string
}) {
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <PageHeading title={title} intro="" />
      <div className="rounded-lg border border-amber-300 bg-amber-50 p-5 text-sm leading-6 text-amber-950">
        <p className="font-semibold">
          Your role ({roleName}) cannot use this.
        </p>
        <p className="mt-1">
          This needs the “{needs}” permission. Switch “Viewing as” in the top
          bar to a person whose role has it, or ask an Admin to tick it for
          your role under Roles (setup).
        </p>
      </div>
    </div>
  )
}

const STATUS_STYLES: Record<SubmissionStatus, string> = {
  new: 'bg-[#C8922A] text-white',
  acknowledged: 'bg-[#1A4F8A] text-white',
  approved: 'bg-emerald-700 text-white',
  rejected: 'bg-red-700 text-white',
  done: 'bg-slate-600 text-white',
}

export function StatusBadge({ status }: { status: SubmissionStatus }) {
  return <Badge className={STATUS_STYLES[status]}>{STATUS_LABELS[status]}</Badge>
}

const ITEM_STYLES: Record<ItemStatus, string> = {
  free: 'bg-emerald-100 text-emerald-900',
  reserved: 'bg-amber-100 text-amber-900',
  assigned: 'bg-blue-100 text-[#0F2D5C]',
  lost: 'bg-amber-100 text-amber-900',
  retired: 'bg-slate-200 text-slate-700',
}

export function ItemStatusBadge({ status }: { status: ItemStatus }) {
  return (
    <Badge variant="secondary" className={ITEM_STYLES[status]}>
      {status}
    </Badge>
  )
}

/**
 * One resident-facing field. Used by the builder preview and the fill page,
 * so what the office previews is what the resident gets.
 */
export function FieldInput({
  field,
  state,
  unit,
  requester,
  value,
  onChange,
  preview,
}: {
  field: FormField
  state: State
  unit: string
  requester: string
  value: Answer
  onChange: (v: Answer) => void
  preview?: boolean
}) {
  const id = `field-${field.id}`
  const str = typeof value === 'string' ? value : ''
  const arr = Array.isArray(value) ? value : []
  const [lotSearch, setLotSearch] = useState('')
  const [capNote, setCapNote] = useState('')

  let control: React.ReactNode
  switch (field.type) {
    case 'requester':
    case 'unit':
      control = (
        <div className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700">
          {field.type === 'requester' ? requester : unit}{' '}
          <span className="text-slate-500">(filled in automatically)</span>
        </div>
      )
      break
    case 'textarea':
      control = (
        <Textarea
          id={id}
          value={str}
          onChange={(e) => onChange(e.target.value)}
          rows={4}
        />
      )
      break
    case 'number':
      control = (
        <Input
          id={id}
          type="number"
          inputMode="numeric"
          value={str}
          onChange={(e) => onChange(e.target.value)}
        />
      )
      break
    case 'date':
      control = (
        <Input
          id={id}
          type="date"
          value={str}
          onChange={(e) => onChange(e.target.value)}
        />
      )
      break
    case 'select': {
      // Filter-style bubbles: tap one to select it. Options are cleaned
      // (trimmed, blanks and duplicates dropped) so forms saved by the old
      // one-per-line editor still render sensibly.
      const options = [...new Set(field.options.map((o) => o.trim()).filter(Boolean))]
      control =
        options.length === 0 ? (
          <p className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900">
            The office has not added any options yet.
          </p>
        ) : (
          <div
            id={id}
            role="radiogroup"
            aria-label={field.label}
            className="flex flex-wrap gap-1.5"
          >
            {options.map((o) => {
              const isSelected = str === o
              return (
                <button
                  key={o}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => onChange(isSelected && !field.required ? '' : o)}
                  className={`rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1A4F8A] ${
                    isSelected
                      ? 'border-[#0F2D5C] bg-[#0F2D5C] text-white'
                      : 'border-slate-300 bg-white text-slate-700 hover:border-[#1A4F8A] hover:text-[#0F2D5C]'
                  }`}
                >
                  {o}
                </button>
              )
            })}
          </div>
        )
      break
    }
    case 'checkbox':
      control = (
        <label className="flex cursor-pointer items-start gap-2 text-sm text-slate-800">
          <Checkbox
            checked={str === 'yes'}
            onCheckedChange={(c) => onChange(c === true ? 'yes' : '')}
            className="mt-0.5"
          />
          <span>{field.label}</span>
        </label>
      )
      break
    case 'register_pick': {
      const maxPick = Math.max(1, field.maxPick ?? 1)
      const selected: string[] = Array.isArray(value)
        ? value
        : value
          ? [value]
          : []
      const free = state.items
        .filter((i) => i.registerId === field.registerId && i.status === 'free')
        .sort((a, b) => a.label.localeCompare(b.label, undefined, { numeric: true }))
      const reg = state.registers.find((r) => r.id === field.registerId)
      const q = lotSearch.trim().toLowerCase()
      const shown = q
        ? free.filter(
            (i) =>
              i.label.toLowerCase().includes(q) ||
              Object.values(i.data).join(' ').toLowerCase().includes(q),
          )
        : free
      const toggle = (itemId: string) => {
        if (selected.includes(itemId)) {
          setCapNote('')
          onChange(selected.filter((x) => x !== itemId))
        } else if (selected.length >= maxPick) {
          setCapNote(
            `You can pick at most ${maxPick} ${reg?.itemNoun ?? 'item'}s in one submission. Remove one first, or send a second form after this is approved.`,
          )
        } else {
          setCapNote('')
          onChange([...selected, itemId])
        }
      }
      control = !reg ? (
        <p className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900">
          The office has not set up this register yet.
        </p>
      ) : free.length === 0 ? (
        <p className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900">
          No free {reg.itemNoun}s right now. Please check with the office.
        </p>
      ) : (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-[#0F2D5C] px-3 py-1 text-xs font-semibold text-white">
              {selected.length} of {maxPick} picked
            </span>
            <span className="text-xs text-slate-500">
              {free.length} free {reg.itemNoun}
              {free.length === 1 ? '' : 's'} — tap bubbles to pick, tap again to
              remove.
            </span>
          </div>
          {free.length > 12 ? (
            <Input
              aria-label={`Search free ${reg.itemNoun}s`}
              placeholder={`Search ${reg.itemNoun}s, e.g. B-1 or Basement B`}
              value={lotSearch}
              onChange={(e) => setLotSearch(e.target.value)}
            />
          ) : null}
          <div
            id={id}
            role="group"
            aria-label={field.label}
            className="flex max-h-56 flex-wrap gap-1.5 overflow-y-auto rounded-md border border-slate-200 bg-slate-50 p-2"
          >
            {shown.length === 0 ? (
              <p className="px-1 py-2 text-sm text-slate-500">
                No free {reg.itemNoun}s match “{lotSearch}”.
              </p>
            ) : (
              shown.map((i) => {
                const isSelected = selected.includes(i.id)
                const zone = Object.values(i.data).filter(Boolean)[0]
                return (
                  <button
                    key={i.id}
                    type="button"
                    aria-pressed={isSelected}
                    title={zone ? `${i.label} — ${zone}` : i.label}
                    onClick={() => toggle(i.id)}
                    className={`rounded-full border px-3.5 py-1.5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1A4F8A] ${
                      isSelected
                        ? 'border-[#0F2D5C] bg-[#0F2D5C] text-white'
                        : 'border-slate-300 bg-white text-slate-700 hover:border-[#1A4F8A] hover:text-[#0F2D5C]'
                    }`}
                  >
                    {i.label}
                  </button>
                )
              })
            )}
          </div>
          {capNote ? (
            <p role="alert" className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900">
              {capNote}
            </p>
          ) : null}
        </div>
      )
      break
    }
    case 'register_held': {
      const held = state.items.filter(
        (i) =>
          i.registerId === field.registerId &&
          i.status === 'assigned' &&
          i.unit === unit,
      )
      control =
        held.length === 0 ? (
          <p className="rounded-md bg-slate-50 px-3 py-2 text-sm text-slate-600">
            {preview
              ? `Unit ${unit} holds nothing in this register (demo preview).`
              : `Your unit holds nothing in this register.`}
          </p>
        ) : (
          <div className="space-y-2">
            {held.map((i) => (
              <label
                key={i.id}
                className="flex cursor-pointer items-center gap-2 text-sm text-slate-800"
              >
                <Checkbox
                  checked={arr.includes(i.id)}
                  onCheckedChange={(c) =>
                    onChange(
                      c === true
                        ? [...arr, i.id]
                        : arr.filter((x) => x !== i.id),
                    )
                  }
                />
                {i.label}
              </label>
            ))}
          </div>
        )
      break
    }
    default:
      control = (
        <Input id={id} value={str} onChange={(e) => onChange(e.target.value)} />
      )
  }

  if (field.type === 'checkbox') {
    return (
      <div>
        {control}
        {field.help ? (
          <p className="mt-1 pl-6 text-xs text-slate-500">{field.help}</p>
        ) : null}
      </div>
    )
  }
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>
        {field.label}
        {field.required ? <span className="text-red-700"> *</span> : null}
      </Label>
      {field.help ? <p className="text-xs text-slate-500">{field.help}</p> : null}
      {control}
    </div>
  )
}

export function formatDate(iso: string): string {
  const d = new Date(iso)
  return d.toLocaleString('en-SG', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  })
}
