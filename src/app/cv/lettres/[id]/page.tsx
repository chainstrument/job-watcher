import Link from 'next/link'
import { notFound } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { getProfile } from '@/lib/cv/profile'
import { deleteLetter, duplicateLetter } from '@/app/cv/lettres/actions'
import { LetterForm } from '@/components/cv/LetterForm'
import { LetterRender } from '@/components/cv/LetterRender'
import { LayoutChecks } from '@/components/cv/LayoutChecks'
import { PrintButton } from '@/components/cv/PrintButton'
import { PrintHelp } from '@/components/cv/PrintHelp'
import { ConfirmSubmit } from '@/components/cv/ConfirmSubmit'
import { ghostButtonClass } from '@/components/cv/fields'
import { formatDate } from '@/lib/cv/format'
import { checkLetter } from '@/lib/cv/letter'

export const dynamic = 'force-dynamic'

export default async function LetterPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ mode?: string }>
}) {
  const { id } = await params
  const editing = (await searchParams).mode === 'edit'
  const [letter, profile] = await Promise.all([
    prisma.coverLetter.findUnique({
      where: { id },
      include: {
        application: { select: { id: true, company: true, position: true } },
        cvVersion: { select: { id: true, name: true, accentColor: true, fontFamily: true } },
        job: { select: { id: true, title: true, company: true } },
      },
    }),
    getProfile(),
  ])
  if (!letter) notFound()

  const [applications, versions, jobs] = editing
    ? await Promise.all([
        prisma.application.findMany({ orderBy: { appliedAt: 'desc' }, select: { id: true, company: true, position: true } }),
        prisma.cvVersion.findMany({ where: { profileId: profile.id }, orderBy: { updatedAt: 'desc' }, select: { id: true, name: true } }),
        prisma.job.findMany({
          where: { OR: [{ userStatus: { status: 'SAVED' } }, ...(letter.jobId ? [{ id: letter.jobId }] : [])] },
          orderBy: { publishedAt: 'desc' },
          take: 100,
          select: { id: true, title: true, company: true },
        }),
      ])
    : [[], [], []]

  const style = letter.cvVersion ?? profile
  const sender = { fullName: profile.fullName, title: profile.title, email: profile.email, phone: profile.phone, location: profile.location }

  return (
    <div className="space-y-6">
      <div className="print:hidden bg-panel border border-line rounded-lg p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-0.5">
            <h3 className="font-medium text-fg">
              {letter.title}
              {letter.isTemplate && <span className="ml-2 text-[11px] bg-accent-strong/20 text-accent px-1.5 py-0.5 rounded">Lettre type</span>}
            </h3>
            <p className="text-xs text-subtle">
              Créée le {formatDate(letter.createdAt)} · modifiée le {formatDate(letter.updatedAt)}
            </p>
            <div className="text-xs text-subtle flex flex-wrap gap-x-3">
              {letter.application && (
                <Link href="/applications" className="text-accent hover:underline">
                  Candidature : {letter.application.company} — {letter.application.position}
                </Link>
              )}
              {letter.cvVersion && (
                <Link href={`/cv/versions/${letter.cvVersion.id}`} className="text-accent hover:underline">
                  CV joint : {letter.cvVersion.name}
                </Link>
              )}
              {letter.job && (
                <Link href={`/jobs/${letter.job.id}`} className="text-accent hover:underline">
                  Annonce : {letter.job.title}
                </Link>
              )}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {editing ? (
              <Link href={`/cv/lettres/${letter.id}`} className={ghostButtonClass}>Terminer la modification</Link>
            ) : (
              <Link href={`/cv/lettres/${letter.id}?mode=edit`} className={ghostButtonClass}>Modifier</Link>
            )}
            {letter.isTemplate && (
              <Link href={`/cv/lettres/new?from=${letter.id}`} className={ghostButtonClass}>Utiliser ce modèle</Link>
            )}
            <form action={duplicateLetter.bind(null, letter.id)}>
              <button type="submit" className={ghostButtonClass}>Dupliquer</button>
            </form>
            <form action={deleteLetter.bind(null, letter.id)}>
              <ConfirmSubmit message={`Supprimer définitivement « ${letter.title} » ?`}>Supprimer</ConfirmSubmit>
            </form>
          </div>
        </div>

        {editing && (
          <div className="border-t border-line pt-4">
            <LetterForm
              letter={letter}
              applications={applications.map((a) => ({ id: a.id, label: `${a.company} — ${a.position}` }))}
              versions={versions.map((v) => ({ id: v.id, label: v.name }))}
              jobs={jobs.map((j) => ({ id: j.id, label: [j.title, j.company].filter(Boolean).join(' — ') }))}
            />
          </div>
        )}

        <div className="border-t border-line pt-4 space-y-2">
          <h3 className="text-sm font-medium text-fg">Vérification avant export</h3>
          <LayoutChecks checks={checkLetter(letter)} />
        </div>
        {!letter.isTemplate && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
            <PrintHelp />
            <PrintButton />
          </div>
        )}
        <p className="text-xs text-subtle">
          Les coordonnées de l&apos;expéditeur viennent de{' '}
          <Link href="/cv/parcours" className="text-accent hover:underline">ton profil</Link>. Style :{' '}
          {letter.cvVersion ? `celui de la version « ${letter.cvVersion.name} »` : 'celui de ton CV'}.
        </p>
      </div>

      <div className="overflow-x-auto print:overflow-visible">
        <div className="w-fit mx-auto print:w-auto">
          <LetterRender letter={letter} sender={sender} style={style} />
        </div>
      </div>
    </div>
  )
}
