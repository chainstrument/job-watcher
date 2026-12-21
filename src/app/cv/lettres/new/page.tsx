import Link from 'next/link'
import { prisma } from '@/lib/prisma'
import { getProfile } from '@/lib/cv/profile'
import { createLetter } from '@/app/cv/lettres/actions'
import { buttonClass, ghostButtonClass, inputClass } from '@/components/cv/fields'

export const dynamic = 'force-dynamic'

type SearchParams = Promise<{ from?: string; applicationId?: string; jobId?: string; template?: string }>

export default async function NewLetterPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams
  const isTemplate = params.template === '1'
  const profile = await getProfile()

  const [templates, application, job] = await Promise.all([
    isTemplate ? [] : prisma.coverLetter.findMany({ where: { profileId: profile.id, isTemplate: true }, orderBy: { title: 'asc' } }),
    params.applicationId ? prisma.application.findUnique({ where: { id: params.applicationId } }) : null,
    params.jobId ? prisma.job.findUnique({ where: { id: params.jobId } }) : null,
  ])
  const context = application ?? (job && { company: job.company, position: job.title })

  return (
    <form action={createLetter} className="bg-panel border border-line rounded-lg p-5 space-y-4 max-w-2xl">
      <div>
        <h3 className="font-medium text-fg">{isTemplate ? 'Nouvelle lettre type' : 'Nouvelle lettre de motivation'}</h3>
        {context && (
          <p className="text-sm text-muted mt-1">
            Pour {[context.company, context.position].filter(Boolean).join(' — ')} : l&apos;entreprise et le poste seront
            pré-remplis.
          </p>
        )}
      </div>
      {isTemplate && <input type="hidden" name="isTemplate" value="on" />}
      {application && <input type="hidden" name="applicationId" value={application.id} />}
      {job && <input type="hidden" name="jobId" value={job.id} />}

      <label className="block text-xs font-medium text-muted">
        Titre (pour toi)
        <input
          name="title"
          autoFocus
          placeholder={isTemplate ? 'ex : Lettre type développeur' : 'Laisser vide pour « Entreprise — Poste »'}
          className={inputClass}
        />
      </label>

      {!isTemplate && (
        <label className="block text-xs font-medium text-muted">
          Partir de
          <select name="fromId" defaultValue={params.from ?? ''} className={inputClass}>
            <option value="">Une lettre vierge</option>
            {templates.map((t) => (
              <option key={t.id} value={t.id}>
                La lettre type « {t.title} »
              </option>
            ))}
          </select>
        </label>
      )}

      <div className="flex gap-2">
        <button type="submit" className={buttonClass}>Créer</button>
        <Link href="/cv/lettres" className={ghostButtonClass}>Annuler</Link>
      </div>
    </form>
  )
}
