'use client'

import Link from 'next/link'
import { useState } from 'react'
import type { Application } from '@/generated/prisma/client'
import { deleteApplication } from '@/app/applications/actions'
import { ApplicationForm } from '@/components/ApplicationForm'
import { APPLICATION_STATUSES, formatDate } from '@/lib/application'

export function ApplicationRow({ application, followUpDue }: { application: Application; followUpDue: boolean }) {
  const [editing, setEditing] = useState(false)

  if (editing) {
    return (
      <div className="p-3">
        <ApplicationForm application={application} onDone={() => setEditing(false)} />
      </div>
    )
  }

  const status = APPLICATION_STATUSES[application.status]
  const details = [application.location, application.contact].filter(Boolean)

  return (
    <div className="flex items-start justify-between gap-4 px-5 py-3.5">
      <div className="min-w-0 space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-medium text-fg">{application.company}</span>
          <span className="text-muted">·</span>
          <span className="text-fg">{application.position}</span>
          <span className={`text-[11px] px-1.5 py-0.5 rounded ${status.className}`}>{status.label}</span>
          {application.followUpAt && (
            <span
              className={`text-[11px] px-1.5 py-0.5 rounded ${followUpDue ? 'bg-amber-400/15 text-amber-300' : 'bg-raised text-subtle'}`}
            >
              {followUpDue ? 'À relancer' : 'Relance'} · {formatDate(application.followUpAt)}
            </span>
          )}
        </div>
        <div className="text-xs text-subtle">
          Postulé le {formatDate(application.appliedAt)}
          {details.length > 0 && ` · ${details.join(' · ')}`}
        </div>
        {application.offerUrl && (
          <a href={application.offerUrl} target="_blank" rel="noopener noreferrer" className="block text-xs text-muted hover:text-accent break-all">
            {application.offerUrl.replace(/^https?:\/\/(www\.)?/, '')}
          </a>
        )}
        {application.note && <p className="text-sm text-muted whitespace-pre-line">{application.note}</p>}
      </div>
      <div className="flex items-center gap-3 shrink-0 text-xs">
        <Link href={`/cv/lettres/new?applicationId=${application.id}`} className="text-muted hover:text-fg">
          Lettre
        </Link>
        <button type="button" onClick={() => setEditing(true)} className="text-muted hover:text-fg cursor-pointer">
          Modifier
        </button>
        <form
          action={deleteApplication.bind(null, application.id)}
          onSubmit={(e) => {
            if (!confirm(`Supprimer la candidature chez « ${application.company} » ?`)) e.preventDefault()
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
