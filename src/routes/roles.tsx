import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { Pencil, Plus, ShieldCheck, Trash2, UserPlus } from 'lucide-react'
import { Badge } from '#/components/ui/badge'
import { Button } from '#/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '#/components/ui/card'
import { Input } from '#/components/ui/input'
import { Label } from '#/components/ui/label'
import {
  PERMISSIONS,
  can,
  currentPerson,
  roleOf,
  uid,
  useStore,
  type Permission,
  type Person,
  type Role,
} from '#/lib/store'
import { PageHeading } from '#/lib/ui'

export const Route = createFileRoute('/roles')({ component: RolesPage })

function PermissionBubbles({
  selected,
  onToggle,
  readOnly,
}: {
  selected: Permission[]
  onToggle?: (p: Permission) => void
  readOnly?: boolean
}) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {PERMISSIONS.map((p) => {
        const on = selected.includes(p.key)
        if (readOnly) {
          return on ? (
            <Badge key={p.key} className="bg-[#0F2D5C] text-white">
              {p.label}
            </Badge>
          ) : null
        }
        return (
          <button
            key={p.key}
            type="button"
            aria-pressed={on}
            title={p.help}
            onClick={() => onToggle?.(p.key)}
            className={
              on
                ? 'rounded-full bg-[#0F2D5C] px-3 py-1.5 text-xs font-semibold text-white'
                : 'rounded-full border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-600 hover:border-[#1A4F8A] hover:text-[#0F2D5C]'
            }
          >
            {on ? '✓ ' : '+ '}
            {p.label}
          </button>
        )
      })}
    </div>
  )
}

function RoleEditor({
  initial,
  onDone,
}: {
  initial: Role
  onDone: () => void
}) {
  const { saveRole } = useStore()
  const [role, setRole] = useState<Role>(initial)
  const [error, setError] = useState('')

  const toggle = (p: Permission) =>
    setRole((r) => ({
      ...r,
      permissions: r.permissions.includes(p)
        ? r.permissions.filter((x) => x !== p)
        : [...r.permissions, p],
    }))

  return (
    <div className="space-y-3 rounded-lg border border-[#1A4F8A]/40 bg-blue-50/50 p-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1">
          <Label htmlFor="role-name">Role name</Label>
          <Input
            id="role-name"
            value={role.name}
            placeholder="e.g. Security Guard"
            onChange={(e) => setRole({ ...role, name: e.target.value })}
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="role-desc">What is this role for?</Label>
          <Input
            id="role-desc"
            value={role.description}
            placeholder="e.g. Checks lots at the rack, records taken"
            onChange={(e) =>
              setRole({ ...role, description: e.target.value })
            }
          />
        </div>
      </div>
      <div className="space-y-1.5">
        <p className="text-sm font-medium">
          Permissions — tap bubbles to tick what this role can do
        </p>
        <PermissionBubbles selected={role.permissions} onToggle={toggle} />
        <ul className="pt-1 text-xs leading-5 text-slate-500">
          {PERMISSIONS.filter((p) => role.permissions.includes(p.key)).map(
            (p) => (
              <li key={p.key}>
                <span className="font-medium text-slate-700">{p.label}:</span>{' '}
                {p.help}
              </li>
            ),
          )}
        </ul>
      </div>
      {error ? (
        <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-800">
          {error}
        </p>
      ) : null}
      <div className="flex gap-2">
        <Button
          onClick={() => {
            const err = saveRole(role)
            if (err) setError(err)
            else onDone()
          }}
        >
          <ShieldCheck /> Save role
        </Button>
        <Button variant="outline" onClick={onDone}>
          Cancel
        </Button>
      </div>
    </div>
  )
}

function RolesPage() {
  const { state, deleteRole, savePerson, deletePerson } = useStore()
  const me = currentPerson(state)
  const myRole = roleOf(state, me)
  const canManage = can(state, 'roles.manage')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [creating, setCreating] = useState(false)
  const [error, setError] = useState('')
  const [newName, setNewName] = useState('')
  const [newUnit, setNewUnit] = useState('')
  const [newRoleId, setNewRoleId] = useState('role-resident')

  const selectClass =
    'h-9 rounded-md border border-slate-300 bg-white px-2 text-sm'

  return (
    <div className="space-y-8">
      <PageHeading
        title="Roles (setup first)"
        intro="Step 1 of setup: create roles and tick what each can do, then assign people. Forms, registers and approvals follow these permissions. Use “Viewing as” in the top bar to test each role."
        action={
          canManage ? (
            <Button onClick={() => setCreating(true)}>
              <Plus /> Create role
            </Button>
          ) : undefined
        }
      />

      {!canManage ? (
        <p className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
          You are viewing as {me.name} ({myRole?.name ?? 'no role'}). Your role
          cannot manage roles, so this page is read-only. Switch “Viewing as”
          to Demo Admin to create or edit roles.
        </p>
      ) : null}
      {error ? (
        <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-800">
          {error}
        </p>
      ) : null}

      {creating ? (
        <RoleEditor
          initial={{
            id: uid('role'),
            name: '',
            description: '',
            permissions: ['forms.fill'],
          }}
          onDone={() => setCreating(false)}
        />
      ) : null}

      <section aria-label="Roles" className="space-y-3">
        <h2 className="text-base font-semibold text-[#0F2D5C]">
          Roles ({state.roles.length})
        </h2>
        {state.roles.map((role) => {
          const holders = state.people.filter((p) => p.roleId === role.id)
          return (
            <Card key={role.id}>
              <CardHeader className="pb-2">
                <div className="flex flex-wrap items-center gap-2">
                  <CardTitle className="text-base">{role.name}</CardTitle>
                  {role.system ? (
                    <Badge variant="secondary">built-in</Badge>
                  ) : (
                    <Badge variant="outline">custom</Badge>
                  )}
                  <span className="text-xs text-slate-500">
                    {holders.length}{' '}
                    {holders.length === 1 ? 'person' : 'people'}
                    {holders.length
                      ? `: ${holders.map((p) => p.name).join(', ')}`
                      : ''}
                  </span>
                  {canManage ? (
                    <span className="ml-auto flex gap-1">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          setEditingId(editingId === role.id ? null : role.id)
                        }
                      >
                        <Pencil /> Edit
                      </Button>
                      {!role.system ? (
                        <Button
                          variant="ghost"
                          size="sm"
                          aria-label={`Delete role ${role.name}`}
                          onClick={() => {
                            if (
                              window.confirm(`Delete role “${role.name}”?`)
                            )
                              setError(deleteRole(role.id) ?? '')
                          }}
                        >
                          <Trash2 />
                        </Button>
                      ) : null}
                    </span>
                  ) : null}
                </div>
                <CardDescription>{role.description}</CardDescription>
              </CardHeader>
              <CardContent>
                {editingId === role.id ? (
                  <RoleEditor
                    initial={role}
                    onDone={() => setEditingId(null)}
                  />
                ) : (
                  <PermissionBubbles
                    selected={role.permissions}
                    readOnly
                  />
                )}
              </CardContent>
            </Card>
          )
        })}
      </section>

      <section aria-label="People" className="space-y-3">
        <h2 className="text-base font-semibold text-[#0F2D5C]">
          People &amp; role assignment (demo)
        </h2>
        <p className="text-sm text-slate-600">
          Residents are tied to a unit; manager and staff are not. Changing a
          person’s role changes what they see immediately.
        </p>
        <ul className="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
          {state.people.map((person) => (
            <li
              key={person.id}
              className="flex flex-wrap items-center gap-x-4 gap-y-2 p-4"
            >
              <div className="min-w-44 flex-1">
                <p className="font-medium">
                  {person.name}
                  {person.id === me.id ? (
                    <Badge className="ml-2 bg-[#C8922A] text-white">
                      viewing as
                    </Badge>
                  ) : null}
                </p>
                <p className="text-xs text-slate-500">
                  {person.unit ? `Unit ${person.unit}` : 'No unit (office)'}
                </p>
              </div>
              <label className="flex items-center gap-2 text-sm">
                Role
                <select
                  className={selectClass}
                  value={person.roleId}
                  disabled={!canManage}
                  aria-label={`Role for ${person.name}`}
                  onChange={(e) =>
                    setError(
                      savePerson({ ...person, roleId: e.target.value }) ?? '',
                    )
                  }
                >
                  {state.roles.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
              </label>
              {canManage ? (
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label={`Remove ${person.name}`}
                  onClick={() => {
                    if (window.confirm(`Remove ${person.name} (demo)?`))
                      setError(deletePerson(person.id) ?? '')
                  }}
                >
                  <Trash2 />
                </Button>
              ) : null}
            </li>
          ))}
        </ul>

        {canManage ? (
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Add a person</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-wrap items-end gap-3">
              <div className="space-y-1">
                <Label htmlFor="person-name">Name</Label>
                <Input
                  id="person-name"
                  value={newName}
                  placeholder="e.g. Demo Guard"
                  onChange={(e) => setNewName(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="person-unit">Unit (blank for office)</Label>
                <Input
                  id="person-unit"
                  value={newUnit}
                  placeholder="#08-02"
                  className="w-28"
                  onChange={(e) => setNewUnit(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="person-role">Role</Label>
                <select
                  id="person-role"
                  className={selectClass}
                  value={newRoleId}
                  onChange={(e) => setNewRoleId(e.target.value)}
                >
                  {state.roles.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
              </div>
              <Button
                onClick={() => {
                  const person: Person = {
                    id: uid('person'),
                    name: newName,
                    unit: newUnit.trim() || null,
                    roleId: newRoleId,
                  }
                  const err = savePerson(person)
                  setError(err ?? '')
                  if (!err) {
                    setNewName('')
                    setNewUnit('')
                  }
                }}
              >
                <UserPlus /> Add person
              </Button>
            </CardContent>
          </Card>
        ) : null}
      </section>
    </div>
  )
}
