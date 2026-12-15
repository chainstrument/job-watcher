import Link from 'next/link'
import type { Job, Source, UserJobStatus } from '@/generated/prisma/client'
import { companyHref } from '@/lib/company'
import { timeAgo } from '@/lib/time-ago'

type JobWithRelations = Job & {
  source: Pick<Source, 'name' | 'type'>
  userStatus: Pick<UserJobStatus, 'status'> | null
}

export function JobCard({ job, showCompany = true }: { job: JobWithRelations; showCompany?: boolean }) {
  const status = job.userStatus?.status ?? 'NEW'
  const date = job.publishedAt ?? job.createdAt

  return (
    <div
      className={`group relative bg-panel border border-line rounded-lg px-5 py-4 hover:border-line-strong hover:bg-raised/40 transition-colors ${
        status === 'IGNORED' ? 'opacity-50' : ''
      } ${status === 'SAVED' ? 'border-l-2 border-l-emerald-400' : ''}`}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 space-y-1">
          <div className="flex items-center gap-2">
            {status === 'NEW' && (
              <span className="shrink-0 bg-sky-400/15 text-sky-300 text-[11px] font-medium px-1.5 py-0.5 rounded">
                Nouveau
              </span>
            )}
            {status === 'SAVED' && (
              <span className="shrink-0 bg-emerald-400/15 text-emerald-300 text-[11px] font-medium px-1.5 py-0.5 rounded">
                Sauvegardée
              </span>
            )}
            <Link href={`/jobs/${job.id}`} className="font-medium text-fg truncate after:absolute after:inset-0">
              {job.title}
            </Link>
          </div>

          <div className="flex flex-wrap items-center gap-x-2 text-sm text-muted">
            {showCompany && job.company && (
              <Link href={companyHref(job.company)} className="relative z-10 text-fg/90 hover:text-accent hover:underline">
                {job.company}
              </Link>
            )}
            {job.location && <><span className="text-subtle">·</span><span>{job.location}</span></>}
            {job.contractType && <><span className="text-subtle">·</span><span>{job.contractType}</span></>}
          </div>

          {job.stack.length > 0 && (
            <div className="flex flex-wrap gap-1 pt-1">
              {job.stack.slice(0, 6).map((tech) => (
                <span key={tech} className="bg-raised text-muted text-xs px-2 py-0.5 rounded">
                  {tech}
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="text-right shrink-0 text-xs text-subtle space-y-1">
          <div title={date.toLocaleString('fr-FR', { timeZone: 'Europe/Paris' })}>{timeAgo(date)}</div>
          <div>{job.source.type === 'ADZUNA' ? 'Jobs by Adzuna' : job.source.name}</div>
        </div>
      </div>
    </div>
  )
}
