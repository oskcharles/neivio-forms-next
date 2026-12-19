import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'

export type FieldType =
  | 'text'
  | 'textarea'
  | 'number'
  | 'date'
  | 'select'
  | 'checkbox'
  | 'requester'
  | 'unit'
  | 'register_pick'
  | 'register_held'

export type OnApprove = 'assign' | 'free' | 'none'
export type ItemStatus = 'free' | 'assigned' | 'lost' | 'retired'
export type SubmissionStatus =
  | 'new'
  | 'acknowledged'
  | 'approved'
  | 'rejected'
  | 'done'

export interface FormField {
  id: string
  type: FieldType
  label: string
  help: string
  required: boolean
  options: string[]
  registerId: string
  onApprove: OnApprove
}

export interface FormDef {
  id: string
  title: string
  description: string
  category: string
  active: boolean
  fields: FormField[]
  sourceTemplate: string
}

export interface RegisterField {
  id: string
  label: string
  type: 'text' | 'number' | 'date' | 'select'
  options: string[]
}

export interface RegisterDef {
  id: string
  name: string
  itemNoun: string
  description: string
  fields: RegisterField[]
}

export interface RegisterItem {
  id: string
  registerId: string
  label: string
  status: ItemStatus
  unit: string | null
  data: Record<string, string>
}

export type Answer = string | string[]

export interface Submission {
  id: string
  ref: string
  formId: string
  formTitle: string
  unit: string
  requester: string
  answers: Record<string, Answer>
  fieldsSnapshot: FormField[]
  status: SubmissionStatus
  createdAt: string
  officeNote: string
  registerResult: string
}

export interface State {
  forms: FormDef[]
  registers: RegisterDef[]
  items: RegisterItem[]
  submissions: Submission[]
  nextRef: number
}

export const DEMO_UNITS = ['#08-02', '#03-05', '#12-01', '#05-04', '#10-03']
export const DEMO_REQUESTER = 'Demo Resident'

export const FIELD_LABELS: Record<FieldType, string> = {
  text: 'Short text',
  textarea: 'Long text',
  number: 'Number',
  date: 'Date',
  select: 'Choice list',
  checkbox: 'Tick box',
  requester: 'Requester (auto)',
  unit: 'Unit (auto)',
  register_pick: 'Pick from register',
  register_held: 'Items unit holds',
}

export const STATUS_LABELS: Record<SubmissionStatus, string> = {
  new: 'New',
  acknowledged: 'Acknowledged',
  approved: 'Approved',
  rejected: 'Rejected',
  done: 'Done',
}

/** The only allowed moves. No free-form status toggle. */
export const NEXT_STATUSES: Record<SubmissionStatus, SubmissionStatus[]> = {
  new: ['acknowledged'],
  acknowledged: ['approved', 'rejected'],
  approved: ['done'],
  rejected: ['done'],
  done: [],
}

let uidCounter = 0
export function uid(prefix: string): string {
  uidCounter += 1
  return `${prefix}-${Date.now().toString(36)}-${uidCounter}`
}

function field(
  id: string,
  type: FieldType,
  label: string,
  extra: Partial<FormField> = {},
): FormField {
  return {
    id,
    type,
    label,
    help: '',
    required: false,
    options: [],
    registerId: '',
    onApprove: 'none',
    ...extra,
  }
}

export interface Template {
  key: string
  title: string
  description: string
  category: string
  needsRegister: string
  build: () => FormDef
}

export const TEMPLATES: Template[] = [
  {
    key: 'bicycle-lot',
    title: 'Bicycle lot application',
    description:
      'Resident picks a free bicycle lot. On approval the lot is assigned to their unit.',
    category: 'Parking & lots',
    needsRegister: 'Bicycle lots',
    build: () => ({
      id: uid('form'),
      title: 'Bicycle lot application',
      description: 'Apply for a bicycle lot. Pick a free lot below.',
      category: 'Parking & lots',
      active: true,
      sourceTemplate: 'Bicycle lot application',
      fields: [
        field('requester', 'requester', 'Your name'),
        field('unit', 'unit', 'Your unit'),
        field('lot', 'register_pick', 'Choose a free bicycle lot', {
          required: true,
          registerId: 'reg-bicycle',
          onApprove: 'assign',
          help: 'Only free lots are shown. The lot is yours once the office approves.',
        }),
        field('bike', 'text', 'Bicycle description', {
          required: true,
          help: 'Colour and type, e.g. black foldable.',
        }),
        field('agree', 'checkbox', 'I will remove the bicycle when I move out', {
          required: true,
        }),
      ],
    }),
  },
  {
    key: 'renovation',
    title: 'Renovation request',
    description:
      'Scope, contractor and dates for office approval before work starts.',
    category: 'Renovation',
    needsRegister: '',
    build: () => ({
      id: uid('form'),
      title: 'Renovation request',
      description: 'Tell the office what work you plan, and when.',
      category: 'Renovation',
      active: true,
      sourceTemplate: 'Renovation request',
      fields: [
        field('requester', 'requester', 'Your name'),
        field('unit', 'unit', 'Your unit'),
        field('scope', 'textarea', 'Scope of work', { required: true }),
        field('contractor', 'text', 'Contractor company', { required: true }),
        field('start', 'date', 'Start date', { required: true }),
        field('end', 'date', 'End date', { required: true }),
        field('noisy', 'select', 'Does the work involve hacking or drilling?', {
          required: true,
          options: ['Yes', 'No'],
        }),
      ],
    }),
  },
  {
    key: 'move-booking',
    title: 'Move-in / move-out booking',
    description:
      'Book the service lift. Move-out can free register items the unit holds.',
    category: 'Moving',
    needsRegister: 'Bicycle lots',
    build: () => ({
      id: uid('form'),
      title: 'Move-in / move-out booking',
      description: 'Book a lift slot for moving.',
      category: 'Moving',
      active: true,
      sourceTemplate: 'Move-in / move-out booking',
      fields: [
        field('requester', 'requester', 'Your name'),
        field('unit', 'unit', 'Your unit'),
        field('kind', 'select', 'Moving in or out?', {
          required: true,
          options: ['Moving in', 'Moving out'],
        }),
        field('date', 'date', 'Date', { required: true }),
        field('slot', 'select', 'Time slot', {
          required: true,
          options: ['9am–12pm', '12pm–3pm', '3pm–6pm'],
        }),
        field('return-lots', 'register_held', 'Bicycle lots to return', {
          registerId: 'reg-bicycle',
          onApprove: 'free',
          help: 'Tick lots you are giving back. They are freed on approval.',
        }),
      ],
    }),
  },
  {
    key: 'feedback',
    title: 'Feedback',
    description: 'General feedback to the management office.',
    category: 'General',
    needsRegister: '',
    build: () => ({
      id: uid('form'),
      title: 'Feedback',
      description: 'Tell the office what is working and what is not.',
      category: 'General',
      active: true,
      sourceTemplate: 'Feedback',
      fields: [
        field('requester', 'requester', 'Your name'),
        field('unit', 'unit', 'Your unit'),
        field('topic', 'select', 'Topic', {
          required: true,
          options: ['Cleanliness', 'Security', 'Facilities', 'Noise', 'Other'],
        }),
        field('details', 'textarea', 'Details', { required: true }),
        field('rating', 'number', 'Rating out of 5', {
          help: 'Optional. 1 is poor, 5 is excellent.',
        }),
      ],
    }),
  },
]

function seed(): State {
  const bicycle = TEMPLATES[0].build()
  bicycle.id = 'form-bicycle'
  const feedback = TEMPLATES[3].build()
  feedback.id = 'form-feedback'

  const registers: RegisterDef[] = [
    {
      id: 'reg-bicycle',
      name: 'Bicycle lots',
      itemNoun: 'lot',
      description: 'Numbered bicycle lots at the basement rack (demo).',
      fields: [
        { id: 'zone', label: 'Zone', type: 'select', options: ['Basement A', 'Basement B'] },
        { id: 'bike', label: 'Bicycle description', type: 'text', options: [] },
      ],
    },
    {
      id: 'reg-carpark',
      name: 'Carpark lots',
      itemNoun: 'lot',
      description: 'Numbered carpark lots (demo).',
      fields: [
        { id: 'level', label: 'Level', type: 'select', options: ['B1', 'B2'] },
        { id: 'plate', label: 'Vehicle plate', type: 'text', options: [] },
      ],
    },
  ]

  const item = (
    id: string,
    registerId: string,
    label: string,
    status: ItemStatus,
    unit: string | null,
    data: Record<string, string>,
  ): RegisterItem => ({ id, registerId, label, status, unit, data })

  const items: RegisterItem[] = [
    item('item-b01', 'reg-bicycle', 'B-01', 'assigned', '#03-05', { zone: 'Basement A', bike: 'Red road bike' }),
    item('item-b02', 'reg-bicycle', 'B-02', 'assigned', '#12-01', { zone: 'Basement A', bike: 'Blue foldable' }),
    item('item-b03', 'reg-bicycle', 'B-03', 'free', null, { zone: 'Basement A', bike: '' }),
    item('item-b04', 'reg-bicycle', 'B-04', 'free', null, { zone: 'Basement A', bike: '' }),
    item('item-b05', 'reg-bicycle', 'B-05', 'free', null, { zone: 'Basement B', bike: '' }),
    item('item-b06', 'reg-bicycle', 'B-06', 'lost', null, { zone: 'Basement B', bike: '' }),
    item('item-b07', 'reg-bicycle', 'B-07', 'retired', null, { zone: 'Basement B', bike: '' }),
    item('item-b08', 'reg-bicycle', 'B-08', 'assigned', '#08-02', { zone: 'Basement B', bike: 'Black e-bike' }),
    item('item-p01', 'reg-carpark', 'P1-01', 'assigned', '#08-02', { level: 'B1', plate: 'SXX1234A (demo)' }),
    item('item-p02', 'reg-carpark', 'P1-02', 'free', null, { level: 'B1', plate: '' }),
    item('item-p03', 'reg-carpark', 'P1-03', 'free', null, { level: 'B1', plate: '' }),
    item('item-p04', 'reg-carpark', 'P2-01', 'assigned', '#05-04', { level: 'B2', plate: 'SYY5678B (demo)' }),
  ]

  const submissions: Submission[] = [
    {
      id: 'sub-1',
      ref: 'F-1001',
      formId: bicycle.id,
      formTitle: bicycle.title,
      unit: '#08-02',
      requester: 'Demo Resident',
      answers: {
        requester: 'Demo Resident',
        unit: '#08-02',
        lot: 'item-b04',
        bike: 'Silver city bike',
        agree: 'yes',
      },
      fieldsSnapshot: bicycle.fields,
      status: 'acknowledged',
      createdAt: '2026-12-18T10:15:00+08:00',
      officeNote: 'Received — checking the rack this week.',
      registerResult: '',
    },
    {
      id: 'sub-2',
      ref: 'F-1002',
      formId: feedback.id,
      formTitle: feedback.title,
      unit: '#03-05',
      requester: 'Demo Neighbour',
      answers: {
        requester: 'Demo Neighbour',
        unit: '#03-05',
        topic: 'Facilities',
        details: 'Pool deck lights flicker after 8pm (demo).',
        rating: '3',
      },
      fieldsSnapshot: feedback.fields,
      status: 'new',
      createdAt: '2026-12-19T08:40:00+08:00',
      officeNote: '',
      registerResult: '',
    },
    {
      id: 'sub-3',
      ref: 'F-1003',
      formId: bicycle.id,
      formTitle: bicycle.title,
      unit: '#12-01',
      requester: 'Demo Owner',
      answers: {
        requester: 'Demo Owner',
        unit: '#12-01',
        lot: 'item-b02',
        bike: 'Blue foldable',
        agree: 'yes',
      },
      fieldsSnapshot: bicycle.fields,
      status: 'done',
      createdAt: '2026-12-10T14:05:00+08:00',
      officeNote: 'Approved. Lot B-02 is yours.',
      registerResult: 'Bicycle lots: B-02 assigned to #12-01.',
    },
  ]

  return { forms: [bicycle, feedback], registers, items, submissions, nextRef: 1004 }
}

const STORAGE_KEY = 'neivio-forms-next-v1'

export interface Store {
  state: State
  useTemplate: (t: Template) => string
  createBlankForm: () => string
  saveForm: (form: FormDef) => void
  deleteForm: (id: string) => void
  saveRegister: (reg: RegisterDef) => void
  deleteRegister: (id: string) => void
  saveItem: (item: RegisterItem) => void
  deleteItem: (id: string) => void
  submit: (input: {
    form: FormDef
    unit: string
    requester: string
    answers: Record<string, Answer>
  }) => Submission
  /** Returns an error message, or null on success. */
  transition: (id: string, next: SubmissionStatus, note: string) => string | null
  resetDemo: () => void
}

const Ctx = createContext<Store | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(seed)
  const hydrated = useRef(false)

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY)
      if (raw) {
        const parsed = JSON.parse(raw) as State
        if (parsed && Array.isArray(parsed.forms)) setState(parsed)
      }
    } catch {
      // Corrupt demo storage: keep the seed.
    }
    hydrated.current = true
  }, [])

  useEffect(() => {
    if (!hydrated.current) return
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      // Storage full/blocked: prototype keeps working in memory.
    }
  }, [state])

  const store = useMemo<Store>(
    () => ({
      state,
      useTemplate: (t) => {
        const form = t.build()
        setState((s) => ({ ...s, forms: [form, ...s.forms] }))
        return form.id
      },
      createBlankForm: () => {
        const form: FormDef = {
          id: uid('form'),
          title: 'Untitled form',
          description: '',
          category: 'General',
          active: false,
          sourceTemplate: '',
          fields: [
            field('requester', 'requester', 'Your name'),
            field('unit', 'unit', 'Your unit'),
          ],
        }
        setState((s) => ({ ...s, forms: [form, ...s.forms] }))
        return form.id
      },
      saveForm: (form) =>
        setState((s) => ({
          ...s,
          forms: s.forms.map((f) => (f.id === form.id ? form : f)),
        })),
      deleteForm: (id) =>
        setState((s) => ({ ...s, forms: s.forms.filter((f) => f.id !== id) })),
      saveRegister: (reg) =>
        setState((s) => ({
          ...s,
          registers: s.registers.some((r) => r.id === reg.id)
            ? s.registers.map((r) => (r.id === reg.id ? reg : r))
            : [...s.registers, reg],
        })),
      deleteRegister: (id) =>
        setState((s) => ({
          ...s,
          registers: s.registers.filter((r) => r.id !== id),
          items: s.items.filter((i) => i.registerId !== id),
        })),
      saveItem: (item) =>
        setState((s) => ({
          ...s,
          items: s.items.some((i) => i.id === item.id)
            ? s.items.map((i) => (i.id === item.id ? item : i))
            : [...s.items, item],
        })),
      deleteItem: (id) =>
        setState((s) => ({ ...s, items: s.items.filter((i) => i.id !== id) })),
      submit: ({ form, unit, requester, answers }) => {
        const sub: Submission = {
          id: uid('sub'),
          ref: `F-${state.nextRef}`,
          formId: form.id,
          formTitle: form.title,
          unit,
          requester,
          answers,
          fieldsSnapshot: form.fields,
          status: 'new',
          createdAt: new Date().toISOString(),
          officeNote: '',
          registerResult: '',
        }
        setState((s) => ({
          ...s,
          submissions: [sub, ...s.submissions],
          nextRef: s.nextRef + 1,
        }))
        return sub
      },
      transition: (id, next, note) => {
        const sub = state.submissions.find((x) => x.id === id)
        if (!sub) return 'Submission not found.'
        if (!NEXT_STATUSES[sub.status].includes(next)) {
          return `Cannot move from ${STATUS_LABELS[sub.status]} to ${STATUS_LABELS[next]}.`
        }
        let items = state.items
        let result = sub.registerResult
        if (next === 'approved') {
          const notes: string[] = []
          for (const f of sub.fieldsSnapshot) {
            if (f.onApprove === 'none' || !f.registerId) continue
            const reg = state.registers.find((r) => r.id === f.registerId)
            const regName = reg ? reg.name : 'Register'
            if (f.type === 'register_pick' && f.onApprove === 'assign') {
              const itemId = sub.answers[f.id]
              if (typeof itemId !== 'string' || !itemId) continue
              const item = items.find((i) => i.id === itemId)
              if (!item) return `${regName}: the picked item no longer exists.`
              if (item.status === 'assigned' && item.unit !== sub.unit) {
                return `${regName}: ${item.label} was already assigned to ${item.unit}. Reject this, or ask the resident to pick another.`
              }
              if (item.status === 'lost' || item.status === 'retired') {
                return `${regName}: ${item.label} is ${item.status} and cannot be assigned.`
              }
              items = items.map((i) =>
                i.id === item.id
                  ? { ...i, status: 'assigned' as ItemStatus, unit: sub.unit }
                  : i,
              )
              notes.push(`${regName}: ${item.label} assigned to ${sub.unit}.`)
            }
            if (f.type === 'register_held' && f.onApprove === 'free') {
              const ids = sub.answers[f.id]
              if (!Array.isArray(ids)) continue
              for (const itemId of ids) {
                const item = items.find((i) => i.id === itemId)
                if (!item || item.unit !== sub.unit) continue
                items = items.map((i) =>
                  i.id === item.id
                    ? { ...i, status: 'free' as ItemStatus, unit: null }
                    : i,
                )
                notes.push(`${regName}: ${item.label} freed from ${sub.unit}.`)
              }
            }
          }
          if (notes.length) result = notes.join(' ')
        }
        setState((s) => ({
          ...s,
          items,
          submissions: s.submissions.map((x) =>
            x.id === id
              ? { ...x, status: next, officeNote: note, registerResult: result }
              : x,
          ),
        }))
        return null
      },
      resetDemo: () => setState(seed()),
    }),
    [state],
  )

  return <Ctx.Provider value={store}>{children}</Ctx.Provider>
}

export function useStore(): Store {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useStore outside StoreProvider')
  return ctx
}

/** Human-readable answer for office views (resolves register item ids). */
export function displayAnswer(
  state: State,
  f: FormField,
  value: Answer | undefined,
): string {
  if (value === undefined || value === '' || (Array.isArray(value) && !value.length))
    return '—'
  if (f.type === 'checkbox') return value === 'yes' ? 'Yes' : 'No'
  if (f.type === 'register_pick' && typeof value === 'string') {
    return state.items.find((i) => i.id === value)?.label ?? value
  }
  if (f.type === 'register_held' && Array.isArray(value)) {
    return value
      .map((id) => state.items.find((i) => i.id === id)?.label ?? id)
      .join(', ')
  }
  return Array.isArray(value) ? value.join(', ') : value
}
