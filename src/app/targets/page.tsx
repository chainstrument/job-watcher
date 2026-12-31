import Link from 'next/link'
import { prisma } from '@/lib/prisma'
import { toDateInput } from '@/lib/application'
import { normalizeCompanyName } from '@/lib/company'
import { searchKey, TARGET_PRIORITIES } from '@/lib/target'
import type { CompanyTarget } from '@/generated/prisma/client'
import { AddTargetButton, PrefilledTargetForm } from '@/components/TargetForm'
import { TargetRow } from '@/components/TargetRow'

export const dynamic = 'force-dynamic'

type SearchParams = Promise<Record<string, string | string[] | undefined>>

const byPriority = (a: CompanyTarget, b: CompanyTarget) => TARGET_PRIORITIES[a.priority].rank - TARGET_PRIORITIES[b.priority].rank
const byDate = (a: CompanyTarget, b: CompanyTarget) =>
  (a.targetDate?.getTime() ?? Number.MAX_VALUE) - (b.targetDate?.getTime() ?? Number.MAX_VALUE)
const byName = (a: CompanyTarget, b: CompanyTarget) => a.name.localeCompare(b.name, 'fr')

const SORTS = {
  priority: { label: 'Priorité', compare: (a: CompanyTarget, b: CompanyTarget) => byPriority(a, b) || byDate(a, b) || byName(a, b) },
  date: { label: 'Date prévue', compare: (a: CompanyTarget, b: CompanyTarget) => byDate(a, b) || byPriority(a, b) || byName(a, b) },
  added: { label: "Date d'ajout", compare: (a: CompanyTarget, b: CompanyTarget) => b.createdAt.getTime() - a.createdAt.getTime() },
}

type SortKey = keyof typeof SORTS

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() || undefined

export default async function TargetsPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams
  const q = first(params.q)
  const done = first(params.view) === 'done'
  const sortParam = first(params.sort)
  const sort: SortKey = sortParam && Object.hasOwn(SORTS, sortParam) ? (sortParam as SortKey) : 'priority'
  const selected = [...new Set([params.tag ?? []].flat().map(searchKey).filter(Boolean))]

  const all = await prisma.companyTarget.findMany()
  const inView = all.filter((t) => Boolean(t.applicationId) === done)

  const words = searchKey(q ?? '').split(' ').filter(Boolean)
  const targets = inView
    .filter((t) => {
      const keys = t.tags.map(searchKey)
      if (!selected.every((s) => keys.includes(s))) return false
      const haystack = searchKey([t.name, t.position, t.location, t.contact, t.note, ...t.tags].filter(Boolean).join(' '))
      return words.every((w) => haystack.includes(w))
    })
    .sort(SORTS[sort].compare)

  const labels = new Map(all.flatMap((t) => t.tags.map((tag) => [searchKey(tag), tag] as const)))
  const allTags = [...labels.values()].sort((a, b) => a.localeCompare(b, 'fr', { numeric: true }))
  const counts = new Map<string, number>()
  for (const key of targets.flatMap((t) => t.tags.map(searchKey))) counts.set(key, (counts.get(key) ?? 0) + 1)
  const visibleTags = [
    ...selected.map((key) => labels.get(key) ?? key),
    ...allTags.filter((tag) => counts.has(searchKey(tag)) && !selected.includes(searchKey(tag))),
  ]

  const href = (tags: string[], view = done) => {
    const qs = new URLSearchParams({ ...(q && { q }), ...(sort !== 'priority' && { sort }), ...(view && { view: 'done' }) })
    for (const tag of tags) qs.append('tag', tag)
    return qs.size ? `/targets?${qs}` : '/targets'
  }
  const toggleHref = (tag: string) => {
    const key = searchKey(tag)
    return href(selected.includes(key) ? selected.filter((s) => s !== key) : [...selected, key])
  }

  const name = first(params.name)
  const existing = name && all.find((t) => t.normalizedName === (normalizeCompanyName(name) || name.toLowerCase()))
  const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Paris' })
  const due = (t: CompanyTarget) => {
    const date = toDateInput(t.targetDate)
    if (!date || date > today) return null
    return date === today ? 'today' : 'late'
  }

  const tabClass = (active: boolean) =>
    `px-3 py-1.5 rounded-md border ${active ? 'border-accent text-fg' : 'border-line text-muted hover:text-fg'}`
  const doneCount = all.filter((t) => t.applicationId).length

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold">À postuler</h1>
        <p className="text-sm text-muted mt-1">Les entreprises où tu penses postuler, à organiser avec des tags.</p>
      </div>

      {existing && (
        <p className="text-sm bg-amber-400/15 text-amber-300 rounded-md px-4 py-2.5">
          « {existing.name} » est déjà dans ta liste{existing.applicationId ? ', dans la vue « Postulées »' : ''}.
        </p>
      )}
      {name && !existing ? (
        <PrefilledTargetForm
          key={name}
          allTags={allTags}
          prefill={{
            name,
            website: first(params.website),
            location: first(params.location),
            position: first(params.position),
            offerUrl: first(params.offerUrl),
            tags: first(params.tags),
          }}
        />
      ) : (
        <AddTargetButton allTags={allTags} />
      )}

      <div className="flex flex-wrap gap-2 text-sm">
        <Link href={href(selected, false)} className={tabClass(!done)}>
          À postuler <span className="tabular-nums text-subtle">{all.length - doneCount}</span>
        </Link>
        <Link href={href(selected, true)} className={tabClass(done)}>
          Postulées <span className="tabular-nums text-subtle">{doneCount}</span>
        </Link>
      </div>

      <form className="flex flex-wrap gap-2" action="/targets">
        {done && <input type="hidden" name="view" value="done" />}
        {selected.map((tag) => (
          <input key={tag} type="hidden" name="tag" value={tag} />
        ))}
        <input
          key={q}
          name="q"
          type="search"
          defaultValue={q}
          placeholder="Rechercher un tag, une entreprise, un lieu, une note…"
          className="flex-1 min-w-60 bg-panel border border-line rounded-md px-3 py-2 text-sm placeholder:text-subtle focus:outline-none focus:border-accent"
        />
        <select
          name="sort"
          aria-label="Tri"
          defaultValue={sort}
          className="bg-panel border border-line rounded-md px-3 py-2 text-sm focus:outline-none focus:border-accent"
        >
          {Object.entries(SORTS).map(([key, s]) => (
            <option key={key} value={key}>
              Tri : {s.label}
            </option>
          ))}
        </select>
        <button type="submit" className="border border-line text-sm px-4 py-2 rounded-md text-muted hover:text-fg hover:border-line-strong cursor-pointer">
          Rechercher
        </button>
      </form>

      {visibleTags.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="text-subtle mr-1">Tags</span>
          {visibleTags.map((tag) => {
            const active = selected.includes(searchKey(tag))
            return (
              <Link key={tag} href={toggleHref(tag)} className={tabClass(active)}>
                {tag} <span className="tabular-nums text-subtle">{counts.get(searchKey(tag)) ?? 0}</span>
                {active && ' ×'}
              </Link>
            )
          })}
          {selected.length > 0 && (
            <Link href={href([])} className="text-subtle hover:text-fg ml-1">
              Effacer
            </Link>
          )}
        </div>
      )}

      {targets.length === 0 ? (
        <p className="text-center py-16 text-muted">
          {inView.length > 0
            ? 'Aucune entreprise ne correspond.'
            : done
              ? "Aucune entreprise de ta liste n'a encore de candidature."
              : 'Aucune entreprise à postuler pour le moment.'}
        </p>
      ) : (
        <div className="bg-panel border border-line rounded-lg divide-y divide-line">
          {targets.map((t) => (
            <TargetRow
              key={t.id}
              target={t}
              allTags={allTags}
              due={due(t)}
              tagLinks={t.tags.map((tag) => ({ tag, href: toggleHref(tag), active: selected.includes(searchKey(tag)) }))}
            />
          ))}
        </div>
      )}
    </div>
  )
}
