import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import { useMemo, useState } from 'react'
import { CopyPlus, Pencil, PenLine, Plus, Search, Trash2, X } from 'lucide-react'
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '#/components/ui/select'
import { Switch } from '#/components/ui/switch'
import { TEMPLATES, can, currentPerson, roleOf, useStore } from '#/lib/store'
import { NoAccess, PageHeading } from '#/lib/ui'

export const Route = createFileRoute('/forms/')({
  component: FormsPage,
  validateSearch: (
    s: Record<string, unknown>,
  ): { q?: string; cat?: string } => ({
    q: typeof s.q === 'string' ? s.q : undefined,
    cat: typeof s.cat === 'string' ? s.cat : undefined,
  }),
})

const PAGE_SIZE = 9
type TemplateSort = 'popular' | 'az' | 'newest'

function TemplateGallery({
  onUse,
}: {
  onUse: (t: (typeof TEMPLATES)[number]) => void
}) {
  const { q: qParam, cat: catParam } = Route.useSearch()
  const [query, setQuery] = useState(qParam ?? '')
  const [category, setCategory] = useState(catParam ?? 'All')
  const [sort, setSort] = useState<TemplateSort>('popular')
  const [visible, setVisible] = useState(PAGE_SIZE)

  const categories = useMemo(() => {
    const counts = new Map<string, number>()
    for (const t of TEMPLATES)
      counts.set(t.category, (counts.get(t.category) ?? 0) + 1)
    return [...counts.entries()].sort((a, b) => a[0].localeCompare(b[0]))
  }, [])

  const fieldCounts = useMemo(
    () => new Map(TEMPLATES.map((t) => [t.key, t.build().fields.length])),
    [],
  )

  const filtered = useMemo(() => {
    const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean)
    const matches = TEMPLATES.filter((t) => {
      if (category !== 'All' && t.category !== category) return false
      if (!words.length) return true
      const haystack =
        `${t.title} ${t.description} ${t.category} ${t.keywords}`.toLowerCase()
      return words.every((w) => haystack.includes(w))
    })
    return [...matches].sort((a, b) =>
      sort === 'az'
        ? a.title.localeCompare(b.title)
        : sort === 'newest'
          ? b.addedAt.localeCompare(a.addedAt)
          : b.uses - a.uses,
    )
  }, [query, category, sort])

  const resetVisible = () => setVisible(PAGE_SIZE)
  const clearAll = () => {
    setQuery('')
    setCategory('All')
    resetVisible()
  }
  const shown = filtered.slice(0, visible)

  return (
    <section aria-label="Template gallery">
      <h2 className="mb-3 text-base font-semibold text-[#0F2D5C]">
        Template gallery
      </h2>

      <div className="mb-3 flex flex-wrap items-center gap-2">
        <div className="relative min-w-56 flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-slate-400" />
          <Input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              resetVisible()
            }}
            placeholder="Search templates — try “bbq”, “card”, “lift”…"
            aria-label="Search templates"
            className="bg-white pr-8 pl-8"
          />
          {query ? (
            <button
              type="button"
              aria-label="Clear search"
              className="absolute top-1/2 right-2 -translate-y-1/2 rounded-full p-0.5 text-slate-400 hover:text-slate-700"
              onClick={() => {
                setQuery('')
                resetVisible()
              }}
            >
              <X className="size-4" />
            </button>
          ) : null}
        </div>
        <Select
          value={sort}
          onValueChange={(v) => {
            setSort(v as TemplateSort)
            resetVisible()
          }}
        >
          <SelectTrigger aria-label="Sort templates" className="w-44 bg-white">
            <SelectValue>
              {sort === 'popular'
                ? 'Most used'
                : sort === 'az'
                  ? 'A–Z'
                  : 'Newest'}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="popular">Most used</SelectItem>
            <SelectItem value="az">A–Z</SelectItem>
            <SelectItem value="newest">Newest</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="mb-2 flex flex-wrap gap-1.5" role="group" aria-label="Filter by category">
        {['All', ...categories.map(([c]) => c)].map((c) => {
          const count =
            c === 'All'
              ? TEMPLATES.length
              : (categories.find(([name]) => name === c)?.[1] ?? 0)
          const active = category === c
          return (
            <button
              key={c}
              type="button"
              aria-pressed={active}
              onClick={() => {
                setCategory(c)
                resetVisible()
              }}
              className={
                active
                  ? 'rounded-full bg-[#0F2D5C] px-3 py-1 text-xs font-medium text-white'
                  : 'rounded-full border border-slate-300 bg-white px-3 py-1 text-xs font-medium text-slate-700 hover:border-[#0F2D5C]'
              }
            >
              {c} · {count}
            </button>
          )
        })}
      </div>

      <p className="mb-3 text-xs text-slate-500" aria-live="polite">
        {filtered.length} of {TEMPLATES.length} templates
        {category !== 'All' ? ` in ${category}` : ''}
        {query.trim() ? ` matching “${query.trim()}”` : ''}
      </p>

      {filtered.length === 0 ? (
        <div className="rounded-lg border border-dashed border-slate-300 bg-white p-6 text-sm text-slate-600">
          <p>No templates match that search.</p>
          <Button variant="outline" size="sm" className="mt-3" onClick={clearAll}>
            Clear search and filters
          </Button>
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {shown.map((t) => (
              <Card key={t.key} className="flex flex-col">
                <CardHeader>
                  <CardTitle className="text-base">{t.title}</CardTitle>
                  <CardDescription>{t.description}</CardDescription>
                </CardHeader>
                <CardContent className="mt-auto space-y-3">
                  <div className="flex flex-wrap gap-1.5">
                    <Badge variant="secondary">{t.category}</Badge>
                    <Badge variant="outline">
                      {fieldCounts.get(t.key)} fields
                    </Badge>
                    {t.needsRegister ? (
                      <Badge variant="outline">
                        Uses: {t.needsRegister} register
                      </Badge>
                    ) : null}
                  </div>
                  <Button className="w-full" onClick={() => onUse(t)}>
                    <CopyPlus /> Use template
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
          {visible < filtered.length ? (
            <div className="mt-4 text-center">
              <Button
                variant="outline"
                onClick={() => setVisible((v) => v + PAGE_SIZE)}
              >
                Show more ({filtered.length - visible} remaining)
              </Button>
            </div>
          ) : null}
        </>
      )}
    </section>
  )
}

function FormsPage() {
  const { state, useTemplate, createBlankForm, saveForm, deleteForm } = useStore()
  const navigate = useNavigate()

  const openEditor = (id: string) =>
    navigate({ to: '/forms/$id/edit', params: { id } })
  const canEdit = can(state, 'forms.edit')
  const canFill = can(state, 'forms.fill')
  const me = currentPerson(state)

  if (!canEdit && !canFill) {
    return (
      <NoAccess
        title="Forms"
        roleName={roleOf(state, me)?.name ?? 'none'}
        needs="Fill forms"
      />
    )
  }

  if (!canEdit) {
    // Resident view: only switched-on forms, fill only.
    const open = state.forms.filter((f) => f.active)
    return (
      <div className="mx-auto max-w-3xl space-y-5">
        <PageHeading
          title="Forms"
          intro={`Forms open to you${me.unit ? ` (unit ${me.unit})` : ''}. Pick one to fill in. Creating and editing forms needs the “Create & edit forms” permission — your role (${roleOf(state, me)?.name ?? 'none'}) does not have it.`}
        />
        {open.length === 0 ? (
          <p className="rounded-lg border border-dashed border-slate-300 bg-white p-6 text-sm text-slate-600">
            No forms are switched on right now.
          </p>
        ) : (
          <ul className="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
            {open.map((f) => (
              <li key={f.id} className="flex flex-wrap items-center gap-3 p-4">
                <div className="min-w-56 flex-1">
                  <p className="font-semibold text-slate-900">{f.title}</p>
                  <p className="text-xs text-slate-500">
                    {f.category} · {f.description}
                  </p>
                </div>
                <Button asChild>
                  <Link to="/fill/$id" params={{ id: f.id }}>
                    <PenLine /> Fill in
                  </Link>
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>
    )
  }

  return (
    <div className="space-y-8">
      <PageHeading
        title="Forms"
        intro="Start from a template — it clones into the builder, ready to edit. Residents only see forms that are switched on."
        action={
          <Button
            variant="outline"
            onClick={() => openEditor(createBlankForm())}
          >
            <Plus /> Blank form
          </Button>
        }
      />

      <TemplateGallery onUse={(t) => openEditor(useTemplate(t))} />

      <section aria-label="Your forms">
        <h2 className="mb-3 text-base font-semibold text-[#0F2D5C]">Your forms</h2>
        {state.forms.length === 0 ? (
          <p className="rounded-lg border border-dashed border-slate-300 bg-white p-6 text-sm text-slate-600">
            No forms yet. Use a template above to create your first one.
          </p>
        ) : (
          <ul className="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
            {state.forms.map((f) => {
              const subs = state.submissions.filter((s) => s.formId === f.id)
              const newCount = subs.filter((s) => s.status === 'new').length
              return (
                <li
                  key={f.id}
                  className="flex flex-wrap items-center gap-x-4 gap-y-2 p-4"
                >
                  <div className="min-w-56 flex-1">
                    <p className="font-semibold text-slate-900">{f.title}</p>
                    <p className="text-xs text-slate-500">
                      {f.category} · {f.fields.length} fields · {subs.length}{' '}
                      submissions
                      {newCount ? ` · ${newCount} new` : ''}
                      {f.sourceTemplate
                        ? ` · from template “${f.sourceTemplate}”`
                        : ''}
                    </p>
                  </div>
                  <label className="flex items-center gap-2 text-xs text-slate-600">
                    <Switch
                      checked={f.active}
                      onCheckedChange={(c) => saveForm({ ...f, active: c })}
                      aria-label={`Form ${f.title} on or off`}
                    />
                    {f.active ? 'On' : 'Off'}
                  </label>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" asChild>
                      <Link to="/fill/$id" params={{ id: f.id }}>
                        <PenLine /> Fill (resident)
                      </Link>
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => openEditor(f.id)}
                    >
                      <Pencil /> Edit
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label={`Delete ${f.title}`}
                      onClick={() => {
                        if (window.confirm(`Delete form “${f.title}”?`))
                          deleteForm(f.id)
                      }}
                    >
                      <Trash2 />
                    </Button>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </div>
  )
}
