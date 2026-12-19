import {
  createContext,
  useContext,
  useEffect,
  useMemo,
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
export type ItemStatus = 'free' | 'reserved' | 'assigned' | 'lost' | 'retired'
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
  /** register_pick only: max items selectable in one submission (default 1). */
  maxPick?: number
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

export interface HistoryEntry {
  at: string
  text: string
}

export interface RegisterItem {
  id: string
  registerId: string
  label: string
  status: ItemStatus
  unit: string | null
  data: Record<string, string>
  /** Staff note about the holder/item (office only). */
  officeNote?: string
  /** Append-only staff/system events for this item. */
  history?: HistoryEntry[]
}

export type Answer = string | string[]

export interface LotRequest {
  itemId: string
  label: string
  description: string
}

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
  /** Per-lot bicycle descriptions for multi-lot register picks. */
  lotRequests?: LotRequest[]
  /** Staff edits made by condo manager / site staff, oldest first. */
  editLog?: HistoryEntry[]
}

export type Permission =
  | 'roles.manage'
  | 'forms.edit'
  | 'registers.manage'
  | 'submissions.approve'
  | 'submissions.edit'
  | 'forms.fill'
  | 'records.view'

export const PERMISSIONS: Array<{
  key: Permission
  label: string
  help: string
}> = [
  { key: 'roles.manage', label: 'Manage roles & people', help: 'Create roles, tick permissions, assign people.' },
  { key: 'forms.edit', label: 'Create & edit forms', help: 'Use templates, build forms, switch them on/off.' },
  { key: 'registers.manage', label: 'Manage registers', help: 'Import lots, record taken, release, edit items.' },
  { key: 'submissions.approve', label: 'Approve / acknowledge', help: 'Acknowledge, approve, reject submissions.' },
  { key: 'submissions.edit', label: 'Edit submissions (office)', help: 'Correct unit, lots and answers before a decision.' },
  { key: 'forms.fill', label: 'Fill forms', help: 'Submit forms and track own submissions.' },
  { key: 'records.view', label: 'View office records', help: 'Search holdings and submissions by unit.' },
]

export interface Role {
  id: string
  name: string
  description: string
  permissions: Permission[]
  /** Seeded roles can be edited but not deleted. */
  system?: boolean
}

export interface Person {
  id: string
  name: string
  /** Residents are tied to a unit; staff/manager are not. */
  unit: string | null
  roleId: string
}

export interface State {
  forms: FormDef[]
  registers: RegisterDef[]
  items: RegisterItem[]
  submissions: Submission[]
  nextRef: number
  roles: Role[]
  people: Person[]
  currentPersonId: string
}

export function seedRoles(): Role[] {
  const all = PERMISSIONS.map((p) => p.key)
  return [
    { id: 'role-admin', name: 'Admin', description: 'Sets up roles and people. Full access.', permissions: all, system: true },
    { id: 'role-manager', name: 'Condo Manager', description: 'Runs forms, registers and approvals.', permissions: all.filter((p) => p !== 'roles.manage'), system: true },
    { id: 'role-staff', name: 'Site Staff', description: 'Day-to-day: approvals, record taken lots, correct submissions.', permissions: ['registers.manage', 'submissions.approve', 'submissions.edit', 'records.view', 'forms.fill'], system: true },
    { id: 'role-council', name: 'Council Member', description: 'Oversight: view records, fill forms. No approvals.', permissions: ['records.view', 'forms.fill'], system: true },
    { id: 'role-resident', name: 'Resident', description: 'Fill forms for own unit, track own submissions.', permissions: ['forms.fill'], system: true },
  ]
}

export function seedPeople(): Person[] {
  return [
    { id: 'person-admin', name: 'Demo Admin', unit: null, roleId: 'role-admin' },
    { id: 'person-manager', name: 'Demo Manager', unit: null, roleId: 'role-manager' },
    { id: 'person-staff', name: 'Demo Site Staff', unit: null, roleId: 'role-staff' },
    { id: 'person-council', name: 'Demo Council', unit: '#05-04', roleId: 'role-council' },
    { id: 'person-resident', name: 'Demo Resident', unit: '#08-02', roleId: 'role-resident' },
    { id: 'person-neighbour', name: 'Demo Neighbour', unit: '#03-05', roleId: 'role-resident' },
    { id: 'person-owner', name: 'Demo Owner', unit: '#12-01', roleId: 'role-resident' },
  ]
}

export function currentPerson(state: State): Person {
  return (
    state.people.find((p) => p.id === state.currentPersonId) ??
    state.people[0] ??
    seedPeople()[0]
  )
}

export function roleOf(state: State, person: Person): Role | undefined {
  return state.roles.find((r) => r.id === person.roleId)
}

export function can(state: State, permission: Permission): boolean {
  const role = roleOf(state, currentPerson(state))
  return !!role && role.permissions.includes(permission)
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

export function nowIso(): string {
  return new Date().toISOString()
}

function withHistory(item: RegisterItem, text: string): RegisterItem {
  return {
    ...item,
    history: [...(item.history ?? []), { at: nowIso(), text }],
  }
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
  /** Extra search words (synonyms residents/office might type). */
  keywords: string
  /** Demo usage count, for "Popular" sort. Invented demo numbers. */
  uses: number
  /** ISO date added, for "Newest" sort. */
  addedAt: string
  /** Register to create on first use if the demo state lacks it. */
  registerSeed?: { register: RegisterDef; items: RegisterItem[] }
  build: () => FormDef
}

/** Shorthand for a template whose form starts with name + unit. */
function simpleTemplate(t: {
  key: string
  title: string
  description: string
  category: string
  keywords: string
  uses: number
  addedAt: string
  formDescription: string
  fields: FormField[]
}): Template {
  return {
    key: t.key,
    title: t.title,
    description: t.description,
    category: t.category,
    needsRegister: '',
    keywords: t.keywords,
    uses: t.uses,
    addedAt: t.addedAt,
    build: () => ({
      id: uid('form'),
      title: t.title,
      description: t.formDescription,
      category: t.category,
      active: true,
      sourceTemplate: t.title,
      fields: [
        field('requester', 'requester', 'Your name'),
        field('unit', 'unit', 'Your unit'),
        ...t.fields,
      ],
    }),
  }
}

export const TEMPLATES: Template[] = [
  {
    key: 'bicycle-lot',
    title: 'Bicycle lot application',
    description:
      'Resident picks up to 8 free bicycle lots in one go. Lots are reserved on submit; on approval they are assigned to the unit.',
    category: 'Parking & lots',
    needsRegister: 'Bicycle lots',
    keywords: 'bike cycling rack lot register',
    uses: 42,
    addedAt: '2026-11-02',
    build: () => ({
      id: uid('form'),
      title: 'Bicycle lot application',
      description:
        'Register your bicycles. Pick up to 8 free lots, describe each bicycle, and send. The condo manager or site staff approves.',
      category: 'Parking & lots',
      active: true,
      sourceTemplate: 'Bicycle lot application',
      fields: [
        field('requester', 'requester', 'Your name'),
        field('unit', 'unit', 'Your unit'),
        field('lot', 'register_pick', 'Choose your bicycle lots (up to 8)', {
          required: true,
          registerId: 'reg-bicycle',
          onApprove: 'assign',
          maxPick: 8,
          help: 'Only free lots are shown. Pick up to 8 in one submission — they are reserved for your unit while the office decides.',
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
    keywords: 'reno hacking contractor permit works',
    uses: 18,
    addedAt: '2026-11-05',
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
    keywords: 'lift booking move in out shifting',
    uses: 25,
    addedAt: '2026-11-09',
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
    category: 'Admin',
    needsRegister: '',
    keywords: 'complaint compliment suggestion noise cleanliness',
    uses: 57,
    addedAt: '2026-10-20',
    build: () => ({
      id: uid('form'),
      title: 'Feedback',
      description: 'Tell the office what is working and what is not.',
      category: 'Admin',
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
  {
    key: 'carpark-season',
    title: 'Carpark season parking',
    description:
      'Apply for a season carpark lot. Pick a free lot; assigned to your unit on approval.',
    category: 'Parking & lots',
    needsRegister: 'Carpark lots',
    keywords: 'car vehicle season parking lot plate',
    uses: 34,
    addedAt: '2026-11-12',
    build: () => ({
      id: uid('form'),
      title: 'Carpark season parking',
      description: 'Apply for a season carpark lot for your vehicle.',
      category: 'Parking & lots',
      active: true,
      sourceTemplate: 'Carpark season parking',
      fields: [
        field('requester', 'requester', 'Your name'),
        field('unit', 'unit', 'Your unit'),
        field('lot', 'register_pick', 'Choose a free carpark lot', {
          required: true,
          registerId: 'reg-carpark',
          onApprove: 'assign',
          maxPick: 1,
          help: 'Only free lots are shown. Reserved for your unit while the office decides.',
        }),
        field('plate', 'text', 'Vehicle plate number', { required: true }),
        field('vehicle', 'text', 'Vehicle make and colour', { required: true }),
      ],
    }),
  },
  {
    key: 'ev-charging',
    title: 'EV charging bay application',
    description:
      'Apply for an EV charging bay from the EV bays register (created on first use).',
    category: 'Parking & lots',
    needsRegister: 'EV charging bays',
    keywords: 'electric vehicle ev charger charging bay',
    uses: 9,
    addedAt: '2026-12-10',
    registerSeed: {
      register: {
        id: 'reg-ev',
        name: 'EV charging bays',
        itemNoun: 'bay',
        description: 'Numbered EV charging bays (demo).',
        fields: [
          { id: 'level', label: 'Level', type: 'select', options: ['B1', 'B2'] },
          { id: 'plate', label: 'Vehicle plate', type: 'text', options: [] },
        ],
      },
      items: ['EV-01', 'EV-02', 'EV-03', 'EV-04', 'EV-05', 'EV-06'].map(
        (label, n) => ({
          id: `item-ev0${n + 1}`,
          registerId: 'reg-ev',
          label,
          status: n === 0 ? ('assigned' as ItemStatus) : ('free' as ItemStatus),
          unit: n === 0 ? '#05-04' : null,
          data: { level: n < 3 ? 'B1' : 'B2', plate: n === 0 ? 'SEV1234A (demo)' : '' },
        }),
      ),
    },
    build: () => ({
      id: uid('form'),
      title: 'EV charging bay application',
      description: 'Apply for an EV charging bay for your electric vehicle.',
      category: 'Parking & lots',
      active: true,
      sourceTemplate: 'EV charging bay application',
      fields: [
        field('requester', 'requester', 'Your name'),
        field('unit', 'unit', 'Your unit'),
        field('bay', 'register_pick', 'Choose a free EV bay', {
          required: true,
          registerId: 'reg-ev',
          onApprove: 'assign',
          maxPick: 1,
          help: 'Only free bays are shown. Reserved while the office decides.',
        }),
        field('plate', 'text', 'Vehicle plate number', { required: true }),
      ],
    }),
  },
  simpleTemplate({
    key: 'function-room',
    title: 'Function room booking',
    description: 'Book the function room: date, session, expected guests.',
    category: 'Facilities',
    keywords: 'party hall event room booking guests',
    uses: 31,
    addedAt: '2026-11-15',
    formDescription: 'Book the function room for your event.',
    fields: [
      field('date', 'date', 'Date', { required: true }),
      field('session', 'select', 'Session', {
        required: true,
        options: ['Morning 9am–1pm', 'Afternoon 2pm–6pm', 'Evening 7pm–11pm'],
      }),
      field('guests', 'number', 'Expected number of guests', { required: true }),
      field('purpose', 'text', 'Purpose (e.g. birthday)', { required: true }),
    ],
  }),
  simpleTemplate({
    key: 'bbq-pit',
    title: 'BBQ pit booking',
    description: 'Book a BBQ pit: date, session, pit preference.',
    category: 'Facilities',
    keywords: 'barbecue bbq pit grill party',
    uses: 28,
    addedAt: '2026-11-16',
    formDescription: 'Book a BBQ pit.',
    fields: [
      field('date', 'date', 'Date', { required: true }),
      field('session', 'select', 'Session', {
        required: true,
        options: ['Day 10am–4pm', 'Evening 5pm–11pm'],
      }),
      field('pit', 'select', 'Pit preference', {
        required: true,
        options: ['Pit 1', 'Pit 2', 'No preference'],
      }),
      field('guests', 'number', 'Expected number of guests'),
    ],
  }),
  simpleTemplate({
    key: 'tennis-court',
    title: 'Tennis court booking',
    description: 'Book the tennis court by date and hour.',
    category: 'Facilities',
    keywords: 'tennis court sport booking hour',
    uses: 22,
    addedAt: '2026-11-20',
    formDescription: 'Book the tennis court.',
    fields: [
      field('date', 'date', 'Date', { required: true }),
      field('hour', 'select', 'Start time', {
        required: true,
        options: ['7am', '8am', '9am', '5pm', '6pm', '7pm', '8pm'],
      }),
      field('players', 'number', 'Number of players'),
    ],
  }),
  simpleTemplate({
    key: 'gym-induction',
    title: 'Gym induction registration',
    description: 'Register for the compulsory gym induction session.',
    category: 'Facilities',
    keywords: 'gym fitness induction workout exercise',
    uses: 12,
    addedAt: '2026-12-01',
    formDescription: 'Register for a gym induction session.',
    fields: [
      field('date', 'date', 'Preferred date', { required: true }),
      field('session', 'select', 'Session', {
        required: true,
        options: ['Weekday evening', 'Saturday morning'],
      }),
      field('agree', 'checkbox', 'I agree to the gym rules', { required: true }),
    ],
  }),
  simpleTemplate({
    key: 'contractor-registration',
    title: 'Contractor registration',
    description: 'Register your contractor and workers before works begin.',
    category: 'Renovation',
    keywords: 'contractor workers register reno id passes',
    uses: 15,
    addedAt: '2026-11-25',
    formDescription: 'Register your contractor before work starts.',
    fields: [
      field('company', 'text', 'Contractor company', { required: true }),
      field('person', 'text', 'Person in charge', { required: true }),
      field('phone', 'text', 'Contact number', { required: true }),
      field('workers', 'number', 'Number of workers', { required: true }),
      field('start', 'date', 'Start date', { required: true }),
      field('end', 'date', 'End date', { required: true }),
    ],
  }),
  simpleTemplate({
    key: 'bulky-disposal',
    title: 'Bulky item disposal',
    description: 'Book bulky waste collection: item, date, pickup point.',
    category: 'Moving',
    keywords: 'bulky disposal sofa mattress furniture throw collection',
    uses: 19,
    addedAt: '2026-11-28',
    formDescription: 'Book a bulky item disposal slot.',
    fields: [
      field('item', 'text', 'Item to dispose (e.g. 3-seater sofa)', { required: true }),
      field('date', 'date', 'Preferred collection date', { required: true }),
      field('point', 'select', 'Pickup point', {
        required: true,
        options: ['Loading bay', 'Bulky waste area', 'Unit door (fee applies)'],
      }),
    ],
  }),
  simpleTemplate({
    key: 'incident-report',
    title: 'Incident report',
    description: 'Report damage, leaks, or safety incidents to the office.',
    category: 'Admin',
    keywords: 'incident damage leak safety report broken',
    uses: 26,
    addedAt: '2026-11-08',
    formDescription: 'Report an incident to the management office.',
    fields: [
      field('where', 'text', 'Where did it happen?', { required: true }),
      field('when', 'date', 'Date it happened', { required: true }),
      field('what', 'textarea', 'What happened?', { required: true }),
      field('urgent', 'select', 'Is anyone in danger now?', {
        required: true,
        options: ['No', 'Yes — call the office/security now as well'],
      }),
    ],
  }),
  simpleTemplate({
    key: 'access-card',
    title: 'Access card application',
    description: 'Apply for or replace a resident access card / fob.',
    category: 'Admin',
    keywords: 'access card fob key replacement lost',
    uses: 38,
    addedAt: '2026-11-03',
    formDescription: 'Apply for an access card.',
    fields: [
      field('kind', 'select', 'New card or replacement?', {
        required: true,
        options: ['New', 'Replacement (lost)', 'Replacement (faulty)'],
      }),
      field('holder', 'text', 'Card holder name', { required: true }),
      field('relation', 'select', 'Holder is', {
        required: true,
        options: ['Owner', 'Tenant', 'Family member', 'Helper'],
      }),
    ],
  }),
  simpleTemplate({
    key: 'pet-registration',
    title: 'Pet registration',
    description: 'Register your dog or cat with the management office.',
    category: 'Admin',
    keywords: 'pet dog cat register animal licence',
    uses: 14,
    addedAt: '2026-12-05',
    formDescription: 'Register your pet.',
    fields: [
      field('pet', 'select', 'Pet type', {
        required: true,
        options: ['Dog', 'Cat', 'Other'],
      }),
      field('breed', 'text', 'Breed', { required: true }),
      field('licence', 'text', 'Licence number (dogs)'),
      field('agree', 'checkbox', 'I agree to leash and clean up after my pet', {
        required: true,
      }),
    ],
  }),
  simpleTemplate({
    key: 'mailing-address',
    title: 'Mailing address change',
    description: 'Update where maintenance bills and notices are sent.',
    category: 'Admin',
    keywords: 'mailing address change bills notices correspondence',
    uses: 8,
    addedAt: '2026-12-12',
    formDescription: 'Tell the office your new mailing address.',
    fields: [
      field('address', 'textarea', 'New mailing address', { required: true }),
      field('email', 'text', 'Email for e-bills (optional)'),
      field('from', 'date', 'Effective from', { required: true }),
    ],
  }),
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
      id: 'reg-ev',
      name: 'EV charging bays',
      itemNoun: 'bay',
      description: 'Numbered EV charging bays (demo).',
      fields: [
        { id: 'level', label: 'Level', type: 'select', options: ['B1', 'B2'] },
        { id: 'plate', label: 'Vehicle plate', type: 'text', options: [] },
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
    {
      ...item('item-b04', 'reg-bicycle', 'B-04', 'reserved', '#08-02', { zone: 'Basement A', bike: '' }),
      history: [
        { at: '2026-12-18T10:15:00+08:00', text: 'Reserved for #08-02 by submission F-1001.' },
      ],
    },
    item('item-b05', 'reg-bicycle', 'B-05', 'free', null, { zone: 'Basement B', bike: '' }),
    item('item-b06', 'reg-bicycle', 'B-06', 'lost', null, { zone: 'Basement B', bike: '' }),
    item('item-b07', 'reg-bicycle', 'B-07', 'retired', null, { zone: 'Basement B', bike: '' }),
    item('item-b08', 'reg-bicycle', 'B-08', 'assigned', '#08-02', { zone: 'Basement B', bike: 'Black e-bike' }),
    ...Array.from({ length: 16 }, (_, n) => {
      const num = n + 9
      const label = `B-${String(num).padStart(2, '0')}`
      return item(`item-b${String(num).padStart(2, '0')}`, 'reg-bicycle', label, 'free', null, {
        zone: num <= 16 ? 'Basement A' : 'Basement B',
        bike: '',
      })
    }),
    item('item-ev01', 'reg-ev', 'EV-01', 'assigned', '#05-04', { level: 'B1', plate: 'SEV1234A (demo)' }),
    item('item-ev02', 'reg-ev', 'EV-02', 'free', null, { level: 'B1', plate: '' }),
    item('item-ev03', 'reg-ev', 'EV-03', 'free', null, { level: 'B1', plate: '' }),
    item('item-ev04', 'reg-ev', 'EV-04', 'free', null, { level: 'B2', plate: '' }),
    item('item-ev05', 'reg-ev', 'EV-05', 'free', null, { level: 'B2', plate: '' }),
    item('item-ev06', 'reg-ev', 'EV-06', 'free', null, { level: 'B2', plate: '' }),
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
        lot: ['item-b04'],
        bike: 'Silver city bike',
        agree: 'yes',
      },
      fieldsSnapshot: bicycle.fields,
      status: 'acknowledged',
      createdAt: '2026-12-18T10:15:00+08:00',
      officeNote: 'Received — checking the rack this week.',
      registerResult: '',
      lotRequests: [
        { itemId: 'item-b04', label: 'B-04', description: 'Silver city bike' },
      ],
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

  return {
    forms: [bicycle, feedback],
    registers,
    items,
    submissions,
    nextRef: 1004,
    roles: seedRoles(),
    people: seedPeople(),
    currentPersonId: 'person-admin',
  }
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
  /** Add many free items at once. Returns added labels + skipped duplicates. */
  addItemsBulk: (
    registerId: string,
    labels: string[],
  ) => { added: string[]; skipped: string[] }
  deleteItem: (id: string) => void
  submit: (input: {
    form: FormDef
    unit: string
    requester: string
    answers: Record<string, Answer>
    lotRequests?: LotRequest[]
  }) => Submission
  /** Returns an error message, or null on success. */
  transition: (id: string, next: SubmissionStatus, note: string) => string | null
  /**
   * Staff (condo manager / site staff) edit of a pending submission:
   * correct unit, simple answers, and requested lots. Reservations are
   * updated (removed lots released, added lots reserved) and every
   * change is written to the submission's edit log.
   * Returns an error message, or null on success.
   */
  staffEditSubmission: (
    id: string,
    patch: {
      unit: string
      answers: Record<string, Answer>
      lotRequests?: LotRequest[]
    },
  ) => string | null
  /**
   * Staff direct edit of a register item — e.g. record a lot that is
   * physically taken but was never recorded, reassign it, or release
   * it back to free. Appends to the item history.
   * Returns an error message, or null on success.
   */
  staffEditItem: (
    id: string,
    patch: {
      label: string
      status: ItemStatus
      unit: string | null
      data: Record<string, string>
      officeNote: string
    },
    actionLabel: string,
  ) => string | null
  resetDemo: () => void
  saveRole: (role: Role) => string | null
  deleteRole: (id: string) => string | null
  savePerson: (person: Person) => string | null
  deletePerson: (id: string) => string | null
  setCurrentPerson: (id: string) => void
}

const Ctx = createContext<Store | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(seed)
  // State, not a ref: the write effect must not run with the initial seed
  // before the stored state has rendered, or it overwrites localStorage
  // with the seed and a re-run of the read effect then loads that seed —
  // i.e. every refresh reset the demo data.
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY)
      if (raw) {
        const parsed = JSON.parse(raw) as State
        if (parsed && Array.isArray(parsed.forms)) {
          // Guard older demo shapes: missing arrays default to empty,
          // submissions may lack lotRequests (optional), answers may be
          // a single item id string for register picks (handled on read).
          setState({
            forms: parsed.forms,
            registers: Array.isArray(parsed.registers) ? parsed.registers : [],
            items: Array.isArray(parsed.items) ? parsed.items : [],
            submissions: Array.isArray(parsed.submissions) ? parsed.submissions : [],
            nextRef: typeof parsed.nextRef === 'number' ? parsed.nextRef : 1004,
            roles:
              Array.isArray(parsed.roles) && parsed.roles.length
                ? parsed.roles
                : seedRoles(),
            people:
              Array.isArray(parsed.people) && parsed.people.length
                ? parsed.people
                : seedPeople(),
            currentPersonId:
              typeof parsed.currentPersonId === 'string'
                ? parsed.currentPersonId
                : 'person-admin',
          })
        }
      }
    } catch {
      // Corrupt demo storage: keep the seed.
    }
    setHydrated(true)
  }, [])

  useEffect(() => {
    if (!hydrated) return
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      // Storage full/blocked: prototype keeps working in memory.
    }
  }, [state, hydrated])

  const store = useMemo<Store>(
    () => ({
      state,
      useTemplate: (t) => {
        const form = t.build()
        setState((s) => {
          const seedReg =
            t.registerSeed &&
            !s.registers.some((r) => r.id === t.registerSeed!.register.id)
              ? t.registerSeed
              : null
          return {
            ...s,
            forms: [form, ...s.forms],
            registers: seedReg
              ? [...s.registers, seedReg.register]
              : s.registers,
            items: seedReg ? [...s.items, ...seedReg.items] : s.items,
          }
        })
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
            ? s.items.map((i) =>
                i.id === item.id
                  ? withHistory(
                      { ...item, history: i.history },
                      `Edited by office: status ${item.status}` +
                        (item.unit ? `, unit ${item.unit}` : '') +
                        '.',
                    )
                  : i,
              )
            : [...s.items, withHistory(item, 'Created by office.')],
        })),
      deleteItem: (id) =>
        setState((s) => ({ ...s, items: s.items.filter((i) => i.id !== id) })),
      addItemsBulk: (registerId, labels) => {
        const existing = new Set(
          state.items
            .filter((i) => i.registerId === registerId)
            .map((i) => i.label.trim().toUpperCase()),
        )
        const added: string[] = []
        const skipped: string[] = []
        const newItems: RegisterItem[] = []
        for (const raw of labels) {
          const label = raw.trim().toUpperCase()
          if (!label) continue
          if (existing.has(label)) {
            skipped.push(label)
            continue
          }
          existing.add(label)
          added.push(label)
          newItems.push({
            id: uid('item'),
            registerId,
            label,
            status: 'free',
            unit: null,
            data: {},
          })
        }
        if (newItems.length)
          setState((s) => ({ ...s, items: [...s.items, ...newItems] }))
        return { added, skipped }
      },
      submit: ({ form, unit, requester, answers, lotRequests }) => {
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
          lotRequests,
        }
        // Reserve picked register items so no one else can pick them
        // while this submission waits for approval.
        const reserveIds = new Set<string>()
        for (const f of form.fields) {
          if (f.type !== 'register_pick' || f.onApprove !== 'assign') continue
          const v = answers[f.id]
          const ids = Array.isArray(v) ? v : v ? [v] : []
          ids.forEach((x) => reserveIds.add(x))
        }
        setState((s) => ({
          ...s,
          items: s.items.map((i) =>
            reserveIds.has(i.id) && i.status === 'free'
              ? withHistory(
                  { ...i, status: 'reserved' as ItemStatus, unit },
                  `Reserved for ${unit} by submission ${sub.ref}.`,
                )
              : i,
          ),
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
              const v = sub.answers[f.id]
              const ids = Array.isArray(v) ? v : v ? [v] : []
              const assignedLabels: string[] = []
              for (const itemId of ids) {
                const item = items.find((i) => i.id === itemId)
                if (!item) return `${regName}: a picked item no longer exists.`
                if (
                  (item.status === 'assigned' || item.status === 'reserved') &&
                  item.unit !== sub.unit
                ) {
                  return `${regName}: ${item.label} is held by ${item.unit}. Reject this, or ask the resident to pick another.`
                }
                if (item.status === 'lost' || item.status === 'retired') {
                  return `${regName}: ${item.label} is ${item.status} and cannot be assigned.`
                }
                const desc = sub.lotRequests?.find(
                  (r) => r.itemId === item.id,
                )?.description
                items = items.map((i) =>
                  i.id === item.id
                    ? withHistory(
                        {
                          ...i,
                          status: 'assigned' as ItemStatus,
                          unit: sub.unit,
                          data: desc ? { ...i.data, bike: desc } : i.data,
                        },
                        `Assigned to ${sub.unit} — ${sub.ref} approved by office.`,
                      )
                    : i,
                )
                assignedLabels.push(item.label)
              }
              if (assignedLabels.length)
                notes.push(
                  `${regName}: ${assignedLabels.join(', ')} assigned to ${sub.unit}.`,
                )
            }
            if (f.type === 'register_held' && f.onApprove === 'free') {
              const ids = sub.answers[f.id]
              if (!Array.isArray(ids)) continue
              for (const itemId of ids) {
                const item = items.find((i) => i.id === itemId)
                if (!item || item.unit !== sub.unit) continue
                items = items.map((i) =>
                  i.id === item.id
                    ? withHistory(
                        { ...i, status: 'free' as ItemStatus, unit: null },
                        `Freed from ${sub.unit} — ${sub.ref} approved by office.`,
                      )
                    : i,
                )
                notes.push(`${regName}: ${item.label} freed from ${sub.unit}.`)
              }
            }
          }
          if (notes.length) result = notes.join(' ')
        }
        if (next === 'rejected') {
          // Release lots this submission reserved, back to free.
          const releaseIds = new Set<string>()
          for (const f of sub.fieldsSnapshot) {
            if (f.type !== 'register_pick' || f.onApprove !== 'assign') continue
            const v = sub.answers[f.id]
            ;(Array.isArray(v) ? v : v ? [v] : []).forEach((x) =>
              releaseIds.add(x),
            )
          }
          const released = items
            .filter(
              (i) =>
                releaseIds.has(i.id) &&
                i.status === 'reserved' &&
                i.unit === sub.unit,
            )
            .map((i) => i.label)
          if (released.length) {
            items = items.map((i) =>
              releaseIds.has(i.id) &&
              i.status === 'reserved' &&
              i.unit === sub.unit
                ? withHistory(
                    { ...i, status: 'free' as ItemStatus, unit: null },
                    `Released back to free — ${sub.ref} rejected by office.`,
                  )
                : i,
            )
            result = `Released back to free: ${released.join(', ')}.`
          }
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
      staffEditSubmission: (id, patch) => {
        const sub = state.submissions.find((x) => x.id === id)
        if (!sub) return 'Submission not found.'
        if (sub.status !== 'new' && sub.status !== 'acknowledged') {
          return `Only New or Acknowledged submissions can be edited. This one is ${STATUS_LABELS[sub.status]} — correct the register record directly instead.`
        }
        const unit = patch.unit.trim()
        if (!unit) return 'Unit cannot be empty.'
        const changes: string[] = []
        if (unit !== sub.unit) changes.push(`Unit corrected ${sub.unit} → ${unit}.`)
        for (const f of sub.fieldsSnapshot) {
          if (f.type === 'register_pick' || f.type === 'register_held') continue
          if (f.type === 'unit' || f.type === 'requester') continue
          const before = sub.answers[f.id]
          const after = patch.answers[f.id]
          if (JSON.stringify(before ?? '') !== JSON.stringify(after ?? '')) {
            changes.push(
              `${f.label}: “${displayAnswer(state, f, before)}” → “${displayAnswer(state, f, after)}”.`,
            )
          }
        }

        let items = state.items
        const pickField = sub.fieldsSnapshot.find(
          (f) => f.type === 'register_pick' && f.onApprove === 'assign',
        )
        let lotRequests = sub.lotRequests
        const answers: Record<string, Answer> = { ...patch.answers }
        if (pickField && patch.lotRequests) {
          const cap = Math.max(pickField.maxPick ?? 1, sub.lotRequests?.length ?? 0)
          const next = patch.lotRequests
          if (next.length > cap)
            return `At most ${cap} lots in one submission. Remove ${next.length - cap}.`
          if (pickField.required && next.length === 0)
            return 'At least one lot must stay on this submission. Reject it instead if none should be given.'
          const ids = next.map((r) => r.itemId)
          if (new Set(ids).size !== ids.length)
            return 'The same lot is listed twice.'
          const beforeIds = new Set((sub.lotRequests ?? []).map((r) => r.itemId))
          // Validate added lots: must be free (or already reserved for
          // this submission's unit).
          for (const r of next) {
            const item = items.find((i) => i.id === r.itemId)
            if (!item) return `Lot ${r.label} no longer exists in the register.`
            if (beforeIds.has(r.itemId)) continue
            if (item.status !== 'free') {
              return `${item.label} is ${item.status}${item.unit ? ` for ${item.unit}` : ''} — only free lots can be added here. If it is physically taken but not recorded, correct it in Registers first.`
            }
          }
          const beforeById = new Map(
            (sub.lotRequests ?? []).map((r) => [r.itemId, r]),
          )
          for (const r of next) {
            const before = beforeById.get(r.itemId)
            if (!before) changes.push(`Lot ${r.label} added by office.`)
            else if (before.description !== r.description)
              changes.push(
                `${r.label} description: “${before.description || '—'}” → “${r.description || '—'}”.`,
              )
          }
          for (const r of sub.lotRequests ?? []) {
            if (!ids.includes(r.itemId))
              changes.push(`Lot ${r.label} removed by office, released to free.`)
          }
          // Apply reservation moves.
          items = items.map((i) => {
            if (beforeIds.has(i.id) && !ids.includes(i.id)) {
              return i.status === 'reserved' && i.unit === sub.unit
                ? withHistory(
                    { ...i, status: 'free' as ItemStatus, unit: null },
                    `Released to free — office edited ${sub.ref}.`,
                  )
                : i
            }
            if (ids.includes(i.id)) {
              if (i.status === 'free')
                return withHistory(
                  { ...i, status: 'reserved' as ItemStatus, unit },
                  `Reserved for ${unit} — office edited ${sub.ref}.`,
                )
              if (i.status === 'reserved' && i.unit !== unit)
                return withHistory(
                  { ...i, unit },
                  `Reservation moved to ${unit} — office edited ${sub.ref}.`,
                )
            }
            return i
          })
          lotRequests = next.map((r) => ({
            ...r,
            label: items.find((i) => i.id === r.itemId)?.label ?? r.label,
          }))
          answers[pickField.id] = ids
        }
        const unitField = sub.fieldsSnapshot.find((f) => f.type === 'unit')
        if (unitField) answers[unitField.id] = unit
        if (!changes.length) return 'Nothing changed.'
        const at = nowIso()
        setState((s) => ({
          ...s,
          items,
          submissions: s.submissions.map((x) =>
            x.id === id
              ? {
                  ...x,
                  unit,
                  answers,
                  lotRequests,
                  editLog: [
                    ...(x.editLog ?? []),
                    ...changes.map((text) => ({ at, text })),
                  ],
                }
              : x,
          ),
        }))
        return null
      },
      staffEditItem: (id, patch, actionLabel) => {
        const item = state.items.find((i) => i.id === id)
        if (!item) return 'Item not found.'
        const label = patch.label.trim().toUpperCase()
        if (!label) return 'Give the item a label.'
        const clash = state.items.some(
          (i) =>
            i.id !== id &&
            i.registerId === item.registerId &&
            i.label.toUpperCase() === label,
        )
        if (clash) return `${label} already exists in this register.`
        const needsUnit =
          patch.status === 'assigned' || patch.status === 'reserved'
        if (needsUnit && !patch.unit)
          return 'Choose the unit this is recorded for.'
        const parts = [
          `${actionLabel}: ${item.status}${item.unit ? ` (${item.unit})` : ''} → ${patch.status}${needsUnit ? ` (${patch.unit})` : ''}.`,
        ]
        if (label !== item.label) parts.push(`Label ${item.label} → ${label}.`)
        const descBefore = item.data.bike ?? ''
        const descAfter = patch.data.bike ?? ''
        if (descBefore !== descAfter)
          parts.push(`Description: “${descBefore || '—'}” → “${descAfter || '—'}”.`)
        if ((item.officeNote ?? '') !== patch.officeNote)
          parts.push(
            patch.officeNote
              ? `Office note: “${patch.officeNote}”.`
              : 'Office note cleared.',
          )
        setState((s) => ({
          ...s,
          items: s.items.map((i) =>
            i.id === id
              ? withHistory(
                  {
                    ...i,
                    label,
                    status: patch.status,
                    unit: needsUnit ? patch.unit : null,
                    data: patch.data,
                    officeNote: patch.officeNote,
                  },
                  parts.join(' '),
                )
              : i,
          ),
        }))
        return null
      },
      resetDemo: () => setState(seed()),
      saveRole: (role) => {
        const name = role.name.trim()
        if (!name) return 'Give the role a name.'
        if (
          state.roles.some(
            (r) => r.id !== role.id && r.name.toLowerCase() === name.toLowerCase(),
          )
        )
          return `A role called “${name}” already exists.`
        if (!role.permissions.length)
          return 'Tick at least one permission, or the role can do nothing.'
        const clean = { ...role, name }
        setState((s) => ({
          ...s,
          roles: s.roles.some((r) => r.id === role.id)
            ? s.roles.map((r) => (r.id === role.id ? clean : r))
            : [...s.roles, clean],
        }))
        return null
      },
      deleteRole: (id) => {
        const role = state.roles.find((r) => r.id === id)
        if (!role) return 'Role not found.'
        if (role.system)
          return `“${role.name}” is a built-in role — edit its permissions instead of deleting it.`
        const holders = state.people.filter((p) => p.roleId === id)
        if (holders.length)
          return `${holders.length} ${holders.length === 1 ? 'person has' : 'people have'} this role (${holders.map((p) => p.name).join(', ')}). Move them to another role first.`
        setState((s) => ({ ...s, roles: s.roles.filter((r) => r.id !== id) }))
        return null
      },
      savePerson: (person) => {
        const name = person.name.trim()
        if (!name) return 'Give the person a name.'
        if (!state.roles.some((r) => r.id === person.roleId))
          return 'Pick a role for this person.'
        const clean = { ...person, name }
        setState((s) => ({
          ...s,
          people: s.people.some((p) => p.id === person.id)
            ? s.people.map((p) => (p.id === person.id ? clean : p))
            : [...s.people, clean],
        }))
        return null
      },
      deletePerson: (id) => {
        if (id === state.currentPersonId)
          return 'You are viewing as this person. Switch to someone else first.'
        setState((s) => ({
          ...s,
          people: s.people.filter((p) => p.id !== id),
        }))
        return null
      },
      setCurrentPerson: (id) =>
        setState((s) => ({ ...s, currentPersonId: id })),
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
  if (f.type === 'register_pick') {
    const ids = Array.isArray(value) ? value : [value]
    return ids
      .map((id) => state.items.find((i) => i.id === id)?.label ?? id)
      .join(', ')
  }
  if (f.type === 'register_held' && Array.isArray(value)) {
    return value
      .map((id) => state.items.find((i) => i.id === id)?.label ?? id)
      .join(', ')
  }
  return Array.isArray(value) ? value.join(', ') : value
}
