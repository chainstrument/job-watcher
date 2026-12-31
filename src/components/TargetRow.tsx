'use client'

import Link from 'next/link'
import { useState } from 'react'
import type { CompanyTarget } from '@/generated/prisma/client'
import { deleteTarget, reopenTarget } from '@/app/targets/actions'
import { ApplicationForm } from '@/components/ApplicationForm'
import { TargetForm } from '@/components/TargetForm'
import { formatDate } from '@/lib/application'
import { TARGET_PRIORITIES } from '@/lib/target'

type Props = {
  target: CompanyTarget
  allTags: string[]
  tagLinks: { tag: string; href: string; active: boolean }[]
  due: 'late' | 'today' | null
}

const DUE_LABELS = { late: 'En retard', today: "Aujourd'hui" }

export function TargetRow({ target, allTags, tagLinks, due }: Props) {
  const [mode, setMode] = useState<'view' | 'edit' | 'apply'>('view')
  const close = () => setMode('view')

  if (mode !== 'view') {
    return (
      <div className="p-3">
        {mode === 'edit' ? (
          <TargetForm target={target} allTags={allTags} onDone={close} />
        ) : (
          <ApplicationForm target={target} onDone={close} />
        )}
      </div>
    )
  }

  const applied = Boolean(target.applicationId)
  const priority = TARGET_PRIORITIES[target.priority]
  const details = [target.location, target.contact].filter(Boolean)
  const links = [target.website, target.offerUrl].filter((l): l is string => Boolean(l))

  return (
    <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 px-5 py-3.5">
      <div className="min-w-0 flex-1 basis-72 space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-medium text-fg">{target.name}</span>
          {target.position && (
            <>
              <span className="text-muted">·</span>
              <span className="text-fg">{target.position}</span>
            </>
          )}
          <span className={`text-[11px] px-1.5 py-0.5 rounded ${priority.className}`} title="Priorité">
            {priority.label}
          </span>
          {target.targetDate && !applied && (
            <span className={`text-[11px] px-1.5 py-0.5 rounded ${due ? 'bg-amber-400/15 text-amber-300' : 'bg-raised text-subtle'}`}>
              {due ? DUE_LABELS[due] : 'Avant le'} · {formatDate(target.targetDate)}
            </span>
          )}
        </div>
        {details.length > 0 && <div className="text-xs text-subtle">{details.join(' · ')}</div>}
        {links.map((href) => (
          <a key={href} href={href} target="_blank" rel="noopener noreferrer" className="block text-xs text-muted hover:text-accent break-all">
            {href.replace(/^https?:\/\/(www\.)?/, '')}
          </a>
        ))}
        {target.note && <p className="text-sm text-muted whitespace-pre-line">{target.note}</p>}
        {tagLinks.length > 0 && (
          <div className="flex flex-wrap gap-1 pt-1">
            {tagLinks.map(({ tag, href, active }) => (
              <Link
                key={tag}
                href={href}
                className={`text-xs px-2 py-0.5 rounded ${active ? 'bg-accent-strong/20 text-accent' : 'bg-raised text-muted hover:text-fg'}`}
              >
                #{tag}
              </Link>
            ))}
          </div>
        )}
      </div>
      <div className="flex items-center gap-3 shrink-0 text-xs">
        {applied ? (
          <form action={reopenTarget.bind(null, target.id)}>
            <button type="submit" className="text-muted hover:text-fg cursor-pointer">
              Remettre à postuler
            </button>
          </form>
        ) : (
          <button type="button" onClick={() => setMode('apply')} className="text-accent hover:text-fg cursor-pointer">
            J&apos;ai postulé
          </button>
        )}
        <button type="button" onClick={() => setMode('edit')} className="text-muted hover:text-fg cursor-pointer">
          Modifier
        </button>
        <form
          action={deleteTarget.bind(null, target.id)}
          onSubmit={(e) => {
            if (!confirm(`Supprimer « ${target.name} » de la liste ?`)) e.preventDefault()
          }}
        >
          <button type="submit" className="text-subtle hover:text-red-300 cursor-pointer">
            Supprimer
          </button>
        </form>
      </div>
    </div>
  )
}
