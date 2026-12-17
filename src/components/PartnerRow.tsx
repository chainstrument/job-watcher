'use client'

import { useState } from 'react'
import type { Partner } from '@/generated/prisma/client'
import { deletePartner } from '@/app/partners/actions'
import { PartnerForm } from '@/components/PartnerForm'

export function PartnerRow({ partner }: { partner: Partner }) {
  const [editing, setEditing] = useState(false)

  if (editing) {
    return (
      <div className="p-3">
        <PartnerForm partner={partner} onDone={() => setEditing(false)} />
      </div>
    )
  }

  return (
    <div className="flex items-start justify-between gap-4 px-5 py-3.5">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-medium text-fg">{partner.name}</span>
          {partner.lbaSource && (
            <span className="text-[11px] bg-emerald-400/15 text-emerald-300 px-1.5 py-0.5 rounded" title="Ses offres sont reprises par La bonne alternance">
              Source LBA
            </span>
          )}
          {partner.lbaRepublisher && (
            <span className="text-[11px] bg-accent-strong/20 text-accent px-1.5 py-0.5 rounded" title="Rediffuse les offres de La bonne alternance">
              Rediffuse LBA
            </span>
          )}
        </div>
        {partner.website && (
          <a href={partner.website} target="_blank" rel="noopener noreferrer" className="text-xs text-muted hover:text-accent break-all">
            {partner.website.replace(/^https?:\/\/(www\.)?/, '')}
          </a>
        )}
        {partner.note && <p className="text-xs text-subtle mt-1 whitespace-pre-line">{partner.note}</p>}
      </div>
      <div className="flex items-center gap-3 shrink-0 text-xs">
        <button type="button" onClick={() => setEditing(true)} className="text-muted hover:text-fg cursor-pointer">
          Modifier
        </button>
        <form
          action={deletePartner.bind(null, partner.id)}
          onSubmit={(e) => {
            if (!confirm(`Supprimer « ${partner.name} » ?`)) e.preventDefault()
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
