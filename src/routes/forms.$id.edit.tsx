import { Link, createFileRoute } from '@tanstack/react-router'
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  Copy,
  Plus,
  Save,
  Trash2,
  X,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Badge } from '#/components/ui/badge'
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
import { Switch } from '#/components/ui/switch'
import { Textarea } from '#/components/ui/textarea'
import {
  DEMO_REQUESTER,
  can,
  currentPerson,
  roleOf,
  DEMO_UNITS,
  FIELD_LABELS,
  uid,
  useStore,
  type Answer,
  type FieldType,
  type FormDef,
  type FormField,
  type OnApprove,
} from '#/lib/store'
import { FieldInput, NoAccess } from '#/lib/ui'

export const Route = createFileRoute('/forms/$id/edit')({
  component: Builder,
  // ?field=<id> opens the builder with that field selected.
  validateSearch: (search: Record<string, unknown>): { field?: string } =>
    typeof search.field === 'string' ? { field: search.field } : {},
})

const BASIC: FieldType[] = ['text', 'textarea', 'number', 'date', 'select', 'checkbox']
const SMART: FieldType[] = ['requester', 'unit', 'register_pick', 'register_held']

function newField(type: FieldType): FormField {
  return {
    id: uid('field'),
    type,
    label:
      type === 'register_pick'
        ? 'Choose from register'
        : type === 'register_held'
          ? 'Items to return'
          : type === 'requester'
            ? 'Your name'
            : type === 'unit'
              ? 'Your unit'
              : 'New question',
    help: '',
    required: false,
    options: type === 'select' ? ['Option 1', 'Option 2'] : [],
    registerId: '',
    onApprove:
      type === 'register_pick' ? 'assign' : type === 'register_held' ? 'free' : 'none',
  }
}

function Builder() {
  const { id } = Route.useParams()
  const { field: fieldParam } = Route.useSearch()
  const { state, saveForm } = useStore()
  const form = state.forms.find((f) => f.id === id)
  const [draftState, setDraft] = useState<FormDef | null>(null)
  // Synchronous draft so first paint (and SSR) shows the builder, not a flash.
  const draft =
    draftState && form && draftState.id === form.id
      ? draftState
      : form
        ? structuredClone(form)
        : null
  const [selectedId, setSelectedId] = useState<string>(fieldParam ?? '')
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set())
  const [previewAnswers, setPreviewAnswers] = useState<Record<string, Answer>>({})
  const [savedTick, setSavedTick] = useState(false)

  // Load the form into a local draft; re-load if we navigate to another form
  // or if localStorage hydration delivers a form that was not in the seed.
  useEffect(() => {
    if (!form) return
    // Check the DRAFT, not the saved form: a just-added field exists only in
    // the draft until Save. Checking the saved form reset the selection to
    // the first field, so Choice list / Tick box properties (options, label)
    // could never be edited.
    const knownFields =
      draftState && draftState.id === form.id ? draftState.fields : form.fields
    if (!knownFields.some((f) => f.id === selectedId)) {
      const wanted = knownFields.find((f) => f.id === fieldParam)
      setSelectedId(wanted?.id ?? knownFields[0]?.id ?? '')
    }
  }, [form, draftState, selectedId, fieldParam])

  if (!can(state, 'forms.edit')) {
    return (
      <NoAccess
        title="Form builder"
        roleName={roleOf(state, currentPerson(state))?.name ?? 'none'}
        needs="Create & edit forms"
      />
    )
  }

  if (!form || !draft) {
    return (
      <div className="space-y-3">
        <h1 className="text-xl font-bold text-[#0F2D5C]">Form not found</h1>
        <p className="text-sm text-slate-600">
          It may have been deleted, or demo data was reset.
        </p>
        <Button asChild variant="outline">
          <Link to="/forms">Back to forms</Link>
        </Button>
      </div>
    )
  }

  const dirty = JSON.stringify(draft) !== JSON.stringify(form)
  const selected = draft.fields.find((f) => f.id === selectedId) ?? null

  const patchDraft = (patch: Partial<FormDef>) =>
    setDraft({ ...draft, ...patch })
  const patchField = (fid: string, patch: Partial<FormField>) =>
    patchDraft({
      fields: draft.fields.map((f) => (f.id === fid ? { ...f, ...patch } : f)),
    })
  const addField = (type: FieldType) => {
    const f = newField(type)
    if ((type === 'register_pick' || type === 'register_held') && state.registers[0])
      f.registerId = state.registers[0].id
    patchDraft({ fields: [...draft.fields, f] })
    setSelectedId(f.id)
  }
  const move = (index: number, dir: -1 | 1) => {
    const fields = [...draft.fields]
    const j = index + dir
    if (j < 0 || j >= fields.length) return
    ;[fields[index], fields[j]] = [fields[j], fields[index]]
    patchDraft({ fields })
  }
  const duplicate = (index: number) => {
    const copy = structuredClone(draft.fields[index])
    copy.id = uid('field')
    copy.label = `${copy.label} (copy)`
    const fields = [...draft.fields]
    fields.splice(index + 1, 0, copy)
    patchDraft({ fields })
    setSelectedId(copy.id)
  }
  const remove = (fid: string) =>
    patchDraft({ fields: draft.fields.filter((f) => f.id !== fid) })
  const toggleCollapsed = (fid: string) =>
    setCollapsed((prev) => {
      const next = new Set(prev)
      if (next.has(fid)) next.delete(fid)
      else next.add(fid)
      return next
    })

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Link to="/forms" className="text-xs font-medium text-[#1A4F8A] underline">
            ← All forms
          </Link>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#0F2D5C]">
            Form builder
          </h1>
          <p className="text-sm text-slate-600">
            Click a field to edit it. The resident preview updates as you type.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-slate-500" role="status">
            {dirty ? 'Unsaved changes' : savedTick ? 'Saved' : 'No changes'}
          </span>
          <Button
            disabled={!dirty}
            onClick={() => {
              saveForm(draft)
              setSavedTick(true)
            }}
          >
            <Save /> Save form
          </Button>
        </div>
      </div>

      <Card>
        <CardContent className="grid gap-4 pt-6 md:grid-cols-[2fr_2fr_1fr_auto]">
          <div className="space-y-1.5">
            <Label htmlFor="form-title">Form title</Label>
            <Input
              id="form-title"
              value={draft.title}
              onChange={(e) => patchDraft({ title: e.target.value })}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="form-desc">What it is for</Label>
            <Input
              id="form-desc"
              value={draft.description}
              onChange={(e) => patchDraft({ description: e.target.value })}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="form-cat">Category</Label>
            <Input
              id="form-cat"
              value={draft.category}
              onChange={(e) => patchDraft({ category: e.target.value })}
            />
          </div>
          <label className="flex items-center gap-2 self-end pb-2 text-sm">
            <Switch
              checked={draft.active}
              onCheckedChange={(c) => patchDraft({ active: c })}
            />
            On for residents
          </label>
        </CardContent>
      </Card>

      <div className="grid items-start gap-4 xl:grid-cols-[380px_320px_minmax(320px,1fr)]">
        {/* Left: palette + field list */}
        <div className="space-y-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Add a field</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <p className="mb-1.5 text-xs font-semibold text-slate-500">Basic</p>
                <div className="flex flex-wrap gap-1.5">
                  {BASIC.map((t) => (
                    <Button
                      key={t}
                      variant="outline"
                      size="sm"
                      onClick={() => addField(t)}
                    >
                      {FIELD_LABELS[t]}
                    </Button>
                  ))}
                </div>
              </div>
              <div>
                <p className="mb-1.5 text-xs font-semibold text-slate-500">
                  Smart (unit &amp; registers)
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {SMART.map((t) => (
                    <Button
                      key={t}
                      variant="secondary"
                      size="sm"
                      onClick={() => addField(t)}
                    >
                      {FIELD_LABELS[t]}
                    </Button>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">
                Fields ({draft.fields.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {draft.fields.length === 0 ? (
                <p className="text-sm text-slate-500">
                  No fields yet. Add one from the palette above.
                </p>
              ) : (
                <ul className="space-y-1.5">
                  {draft.fields.map((f, i) => {
                    const isCollapsed = collapsed.has(f.id)
                    const isSelected = f.id === selectedId
                    return (
                      <li
                        key={f.id}
                        className={`rounded-md border ${
                          isSelected
                            ? 'border-[#1A4F8A] bg-blue-50'
                            : 'border-slate-200 bg-white'
                        }`}
                      >
                        <div className="flex items-center gap-1 px-2 py-1.5">
                          <button
                            type="button"
                            aria-label={isCollapsed ? 'Expand field' : 'Collapse field'}
                            onClick={() => toggleCollapsed(f.id)}
                            className="rounded p-0.5 text-slate-500 hover:bg-slate-100"
                          >
                            {isCollapsed ? (
                              <ChevronRight className="size-4" />
                            ) : (
                              <ChevronDown className="size-4" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => setSelectedId(f.id)}
                            className="min-w-0 flex-1 text-left"
                          >
                            <span className="block truncate text-sm font-medium">
                              {f.label || '(no label)'}
                              {f.required ? (
                                <span className="text-red-700"> *</span>
                              ) : null}
                            </span>
                            <span className="block text-xs text-slate-500">
                              {FIELD_LABELS[f.type]}
                              {f.registerId
                                ? ` · ${state.registers.find((r) => r.id === f.registerId)?.name ?? 'missing register'}`
                                : ''}
                              {f.onApprove !== 'none'
                                ? ` · on approve: ${f.onApprove}`
                                : ''}
                            </span>
                          </button>
                          <div className="flex shrink-0">
                            <IconBtn label="Move up" onClick={() => move(i, -1)}>
                              <ArrowUp className="size-3.5" />
                            </IconBtn>
                            <IconBtn label="Move down" onClick={() => move(i, 1)}>
                              <ArrowDown className="size-3.5" />
                            </IconBtn>
                            <IconBtn label="Duplicate" onClick={() => duplicate(i)}>
                              <Copy className="size-3.5" />
                            </IconBtn>
                            <IconBtn label="Delete" onClick={() => remove(f.id)}>
                              <Trash2 className="size-3.5" />
                            </IconBtn>
                          </div>
                        </div>
                        {!isCollapsed && f.help ? (
                          <p className="px-9 pb-2 text-xs text-slate-500">{f.help}</p>
                        ) : null}
                      </li>
                    )
                  })}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Middle: properties */}
        <Card className="xl:sticky xl:top-4">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Field properties</CardTitle>
          </CardHeader>
          <CardContent>
            {!selected ? (
              <p className="text-sm text-slate-500">
                Select a field on the left to edit its properties.
              </p>
            ) : (
              <div className="space-y-4">
                <Badge variant="secondary">{FIELD_LABELS[selected.type]}</Badge>
                <div className="space-y-1.5">
                  <Label htmlFor="prop-label">Label</Label>
                  <Input
                    id="prop-label"
                    value={selected.label}
                    onChange={(e) =>
                      patchField(selected.id, { label: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="prop-help">Help text</Label>
                  <Textarea
                    id="prop-help"
                    rows={2}
                    value={selected.help}
                    onChange={(e) =>
                      patchField(selected.id, { help: e.target.value })
                    }
                  />
                </div>
                <label className="flex items-center gap-2 text-sm">
                  <Switch
                    checked={selected.required}
                    onCheckedChange={(c) =>
                      patchField(selected.id, { required: c })
                    }
                  />
                  Must be answered
                </label>
                {selected.type === 'select' ? (
                  <ChoiceOptionsEditor
                    key={selected.id}
                    options={selected.options}
                    onChange={(options) => patchField(selected.id, { options })}
                  />
                ) : null}
                {selected.type === 'register_pick' ||
                selected.type === 'register_held' ? (
                  <>
                    <div className="space-y-1.5">
                      <Label htmlFor="prop-register">Register</Label>
                      <Select
                        value={selected.registerId || undefined}
                        onValueChange={(v) =>
                          patchField(selected.id, { registerId: v })
                        }
                      >
                        <SelectTrigger id="prop-register" className="w-full">
                          <SelectValue placeholder="Choose a register" />
                        </SelectTrigger>
                        <SelectContent>
                          {state.registers.map((r) => (
                            <SelectItem key={r.id} value={r.id}>
                              {r.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {state.registers.length === 0 ? (
                        <p className="text-xs text-amber-800">
                          No registers yet — create one on the Registers page.
                        </p>
                      ) : null}
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="prop-onapprove">When office approves</Label>
                      <Select
                        value={selected.onApprove}
                        onValueChange={(v) =>
                          patchField(selected.id, { onApprove: v as OnApprove })
                        }
                      >
                        <SelectTrigger id="prop-onapprove" className="w-full">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {selected.type === 'register_pick' ? (
                            <SelectItem value="assign">
                              Assign picked item to unit
                            </SelectItem>
                          ) : (
                            <SelectItem value="free">
                              Free ticked items from unit
                            </SelectItem>
                          )}
                          <SelectItem value="none">Do nothing</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    {selected.type === 'register_pick' ? (
                      <div className="space-y-1.5">
                        <Label htmlFor="prop-maxpick">
                          Max picks in one submission
                        </Label>
                        <Input
                          id="prop-maxpick"
                          type="number"
                          min={1}
                          max={50}
                          value={selected.maxPick ?? 1}
                          onChange={(e) =>
                            patchField(selected.id, {
                              maxPick: Math.max(
                                1,
                                Math.min(50, Number(e.target.value) || 1),
                              ),
                            })
                          }
                        />
                        <p className="text-xs text-slate-500">
                          e.g. 8 for bicycle lots. Picks are reserved on
                          submit, assigned on approval.
                        </p>
                      </div>
                    ) : null}
                  </>
                ) : null}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Right: live resident preview */}
        <Card className="xl:sticky xl:top-4">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">
              Resident preview{' '}
              <span className="font-normal text-slate-500">
                (demo unit {DEMO_UNITS[0]})
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <h2 className="text-lg font-bold text-[#0F2D5C]">
                {draft.title || 'Untitled form'}
              </h2>
              {draft.description ? (
                <p className="text-sm text-slate-600">{draft.description}</p>
              ) : null}
            </div>
            {draft.fields.map((f) => (
              <FieldInput
                key={f.id}
                field={f}
                state={state}
                unit={DEMO_UNITS[0]}
                requester={DEMO_REQUESTER}
                value={previewAnswers[f.id] ?? (f.type === 'register_held' || f.type === 'register_pick' ? [] : '')}
                onChange={(v) =>
                  setPreviewAnswers((a) => ({ ...a, [f.id]: v }))
                }
                preview
              />
            ))}
            <Button className="w-full" disabled>
              Send to office (preview)
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

/**
 * Choice-list options as bubbles, like filter chips. Type an option in the
 * box at the bottom and press Add (or Enter): a new bubble appears at the
 * end of the list. Tap the × on a bubble to remove it.
 */
function ChoiceOptionsEditor({
  options,
  onChange,
}: {
  options: string[]
  onChange: (options: string[]) => void
}) {
  const [draft, setDraft] = useState('')
  const [note, setNote] = useState('')
  // Cleaned view: forms saved by the old one-per-line editor may hold blank
  // lines or duplicates. Editing writes the cleaned list back.
  const clean = [...new Set(options.map((o) => o.trim()).filter(Boolean))]

  const add = () => {
    const value = draft.trim()
    if (!value) {
      setNote('Type an option first, then press Add.')
      return
    }
    if (clean.some((o) => o.toLowerCase() === value.toLowerCase())) {
      setNote(`“${value}” is already in the list.`)
      return
    }
    onChange([...clean, value])
    setDraft('')
    setNote('')
  }

  return (
    <div className="space-y-2">
      <Label htmlFor="prop-add-option">Options</Label>
      {clean.length === 0 ? (
        <p className="text-sm text-slate-500">
          No options yet. Add the first one below.
        </p>
      ) : (
        <ul className="flex flex-wrap gap-1.5" aria-label="Current options">
          {clean.map((o) => (
            <li
              key={o}
              className="inline-flex items-center gap-1 rounded-full border border-[#1A4F8A] bg-blue-50 py-1 pr-1.5 pl-3.5 text-sm font-medium text-[#0F2D5C]"
            >
              {o}
              <button
                type="button"
                aria-label={`Remove option ${o}`}
                title={`Remove ${o}`}
                onClick={() => {
                  onChange(clean.filter((x) => x !== o))
                  setNote('')
                }}
                className="rounded-full p-0.5 text-[#1A4F8A] hover:bg-blue-100 hover:text-[#0F2D5C]"
              >
                <X className="size-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex gap-1.5">
        <Input
          id="prop-add-option"
          value={draft}
          placeholder="Type a new option…"
          onChange={(e) => {
            setDraft(e.target.value)
            if (note) setNote('')
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              add()
            }
          }}
        />
        <Button type="button" variant="outline" onClick={add}>
          <Plus /> Add
        </Button>
      </div>
      {note ? (
        <p role="status" className="text-xs text-amber-800">
          {note}
        </p>
      ) : (
        <p className="text-xs text-slate-500">
          New options are added as a bubble at the end of the list. Residents
          tap one bubble to answer.
        </p>
      )}
    </div>
  )
}

function IconBtn({
  label,
  onClick,
  children,
}: {
  label: string
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className="rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
    >
      {children}
    </button>
  )
}
