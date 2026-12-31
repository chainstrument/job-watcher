import { notFound } from 'next/navigation'
import Link from 'next/link'
import { prisma } from '@/lib/prisma'
import { StatusButtons } from '@/components/StatusButtons'
import { NoteEditor } from '@/components/NoteEditor'
import { BackLink } from '@/components/BackLink'
import { companyHref } from '@/lib/company'
import { targetHref } from '@/lib/target'

export default async function JobPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params

  const job = await prisma.job.findUnique({
    where: { id },
    include: {
      source: { select: { name: true, type: true } },
      userStatus: true,
    },
  })

  if (!job) notFound()

  // Mark as SEEN on first visit
  if (!job.userStatus) {
    await prisma.userJobStatus.create({ data: { jobId: id, status: 'SEEN' } })
  }

  const currentStatus = job.userStatus?.status ?? 'SEEN'

  return (
    <div className="max-w-3xl space-y-6">
      <BackLink fallback="/" label="Retour" />

      <div className="bg-panel rounded-lg border border-line p-6 space-y-5">
        <div>
          <p className="text-sm text-muted mb-1">
            {job.source.type === 'ADZUNA' ? (
              <a href="https://www.adzuna.fr" target="_blank" rel="noopener noreferrer" className="hover:underline">
                Jobs by Adzuna
              </a>
            ) : (
              job.source.name
            )}
          </p>
          <h1 className="text-xl font-semibold text-fg">{job.title}</h1>

          <div className="flex flex-wrap gap-3 text-sm text-muted mt-2">
            {job.company && (
              <Link href={companyHref(job.company)} className="text-fg hover:text-accent hover:underline">
                {job.company}
              </Link>
            )}
            {job.location && <><span className="text-subtle">·</span><span>{job.location}</span></>}
            {job.contractType && <><span className="text-subtle">·</span><span>{job.contractType}</span></>}
            {job.publishedAt && (
              <><span className="text-subtle">·</span><span>Publiée le {job.publishedAt.toLocaleDateString('fr-FR', { timeZone: 'Europe/Paris' })}</span></>
            )}
          </div>
        </div>

        {job.stack.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {job.stack.map((tech) => (
              <span key={tech} className="bg-raised text-muted text-xs px-2 py-1 rounded">
                {tech}
              </span>
            ))}
          </div>
        )}

        {job.description && (
          <div className="space-y-1">
            <p className="text-sm text-fg/90 leading-relaxed whitespace-pre-line">
              {job.description}
              {job.source.type === 'ADZUNA' && '…'}
            </p>
            {job.source.type === 'ADZUNA' && (
              <p className="text-xs text-subtle">Extrait — l&apos;annonce complète est sur le site d&apos;origine.</p>
            )}
          </div>
        )}

        <a
          href={job.url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-block bg-accent-strong text-white text-sm px-4 py-2 rounded-md hover:bg-accent transition-colors"
        >
          Voir l&apos;offre →
        </a>
        {job.company && (
          <Link
            href={targetHref({ name: job.company, position: job.title, location: job.location, offerUrl: job.url })}
            className="inline-block ml-2 border border-line text-sm px-4 py-2 rounded-md text-muted hover:text-fg hover:border-line-strong"
          >
            + À postuler
          </Link>
        )}

        <hr className="border-line" />

        <StatusButtons jobId={job.id} initial={currentStatus} />

        <NoteEditor jobId={job.id} initial={job.userStatus?.note ?? null} />
      </div>
    </div>
  )
}
