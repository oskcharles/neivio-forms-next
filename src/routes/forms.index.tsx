import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import { CopyPlus, Pencil, PenLine, Plus, Trash2 } from 'lucide-react'
import { Badge } from '#/components/ui/badge'
import { Button } from '#/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '#/components/ui/card'
import { Switch } from '#/components/ui/switch'
import { TEMPLATES, useStore } from '#/lib/store'
import { PageHeading } from '#/lib/ui'

export const Route = createFileRoute('/forms/')({ component: FormsPage })

function FormsPage() {
  const { state, useTemplate, createBlankForm, saveForm, deleteForm } = useStore()
  const navigate = useNavigate()

  const openEditor = (id: string) =>
    navigate({ to: '/forms/$id/edit', params: { id } })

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

      <section aria-label="Template gallery">
        <h2 className="mb-3 text-base font-semibold text-[#0F2D5C]">
          Template gallery
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {TEMPLATES.map((t) => (
            <Card key={t.key} className="flex flex-col">
              <CardHeader>
                <CardTitle className="text-base">{t.title}</CardTitle>
                <CardDescription>{t.description}</CardDescription>
              </CardHeader>
              <CardContent className="mt-auto space-y-3">
                <div className="flex flex-wrap gap-1.5">
                  <Badge variant="secondary">{t.category}</Badge>
                  {t.needsRegister ? (
                    <Badge variant="outline">Uses: {t.needsRegister} register</Badge>
                  ) : null}
                </div>
                <Button
                  className="w-full"
                  onClick={() => openEditor(useTemplate(t))}
                >
                  <CopyPlus /> Use template
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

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
