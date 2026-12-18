import Link from 'next/link'
import { prisma } from '@/lib/prisma'
import { getFullProfile } from '@/lib/cv/profile'
import { VERSION_STATUSES, formatDate } from '@/lib/cv/format'
import { deleteDocument } from '@/app/cv/actions'
import { ConfirmSubmit } from '@/components/cv/ConfirmSubmit'
import { buttonClass, ghostButtonClass } from '@/components/cv/fields'

export const dynamic = 'force-dynamic'

const DOC_TYPES = { REFERENCE: 'Référence', IMPORT: 'Import', ARCHIVED: 'Archivé' } as const

function Card({ title, action, children }: { title: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="bg-panel border border-line rounded-lg p-5 space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-medium text-fg">{title}</h3>
        {action}
      </div>
      {children}
    </section>
  )
}

export default async function CvDashboardPage() {
  const profile = await getFullProfile()
  const [versions, versionCount, documents] = await Promise.all([
    prisma.cvVersion.findMany({
      where: { profileId: profile.id },
      orderBy: { updatedAt: 'desc' },
      take: 8,
      include: { job: { select: { id: true, title: true, company: true } } },
    }),
    prisma.cvVersion.count({ where: { profileId: profile.id } }),
    prisma.cvDocument.findMany({
      where: { profileId: profile.id },
      orderBy: { uploadedAt: 'desc' },
      select: { id: true, fileName: true, documentType: true, uploadedAt: true, appliedAt: true, size: true },
    }),
  ])

  const isEmpty = !profile.fullName && profile.experiences.length === 0 && profile.educations.length === 0
  const counts = [
    [profile.experiences.length, 'expériences'],
    [profile.educations.length, 'formations'],
    [profile.skills.length, 'compétences'],
    [profile.languages.length, 'langues'],
    [profile.certifications.length, 'certifications'],
    [profile.projects.length, 'projets'],
  ] as const

  return (
    <div className="space-y-5">
      {isEmpty && (
        <div className="bg-accent-strong/10 border border-accent/30 rounded-lg p-5 space-y-3">
          <p className="text-sm text-fg">
            Ton parcours est vide. Commence par importer ton CV actuel : les informations seront extraites puis soumises à
            ta vérification.
          </p>
          <div className="flex gap-2">
            <Link href="/cv/import" className={buttonClass}>Importer mon CV</Link>
            <Link href="/cv/parcours" className={ghostButtonClass}>Saisir manuellement</Link>
          </div>
        </div>
      )}

      <div className="grid md:grid-cols-2 gap-5">
        <Card title="CV de référence">
          <div>
            <p className="text-lg font-semibold text-fg">{profile.fullName || 'Nom non renseigné'}</p>
            <p className="text-sm text-muted">{profile.title || 'Titre professionnel non renseigné'}</p>
            <p className="text-xs text-subtle mt-1">Dernière modification : {formatDate(profile.updatedAt)}</p>
          </div>
          <ul className="flex flex-wrap gap-1.5">
            {counts.map(([n, label]) => (
              <li key={label} className="bg-raised text-muted text-xs px-2 py-1 rounded">
                <span className="text-fg font-medium">{n}</span> {label}
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-2">
            <Link href="/cv/parcours" className={buttonClass}>Modifier mon parcours</Link>
            <Link href="/cv/apercu" className={ghostButtonClass}>Aperçu & PDF</Link>
            <Link href="/cv/import" className={ghostButtonClass}>Importer un CV</Link>
          </div>
        </Card>

        <Card title="Assistant IA">
          <p className="text-sm text-muted">
            Analyse, reformulations et adaptation du CV aux offres du Job Board, avec validation de chaque proposition.
          </p>
          <span className="inline-block text-xs text-subtle bg-raised px-2 py-1 rounded">Bientôt disponible</span>
        </Card>
      </div>

      <Card title={`CV personnalisés (${versionCount})`} action={<Link href="/cv/versions/new" className="text-sm text-accent hover:underline">+ Nouvelle version</Link>}>
        {versions.length === 0 ? (
          <p className="text-sm text-subtle">
            Aucune version. Crée une version personnalisée de ton CV : tu choisis ce qu&apos;elle reprend de ton parcours, puis tu réécris son contenu librement.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-xs text-subtle text-left">
                <tr>
                  <th className="font-medium py-2 pr-3">Nom</th>
                  <th className="font-medium py-2 pr-3">Annonce</th>
                  <th className="font-medium py-2 pr-3">Créée</th>
                  <th className="font-medium py-2 pr-3">Modifiée</th>
                  <th className="font-medium py-2">Statut</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {versions.map((v) => (
                  <tr key={v.id}>
                    <td className="py-2 pr-3">
                      <Link href={`/cv/versions/${v.id}`} className="text-fg hover:text-accent hover:underline">{v.name}</Link>
                    </td>
                    <td className="py-2 pr-3 text-muted">
                      {v.job ? (
                        <Link href={`/jobs/${v.job.id}`} className="hover:underline">{v.job.title}</Link>
                      ) : (
                        <span className="text-subtle">—</span>
                      )}
                    </td>
                    <td className="py-2 pr-3 text-muted whitespace-nowrap">{formatDate(v.createdAt)}</td>
                    <td className="py-2 pr-3 text-muted whitespace-nowrap">{formatDate(v.updatedAt)}</td>
                    <td className="py-2 text-muted whitespace-nowrap">{VERSION_STATUSES.find((s) => s.id === v.status)?.label}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card title="Documents importés">
        {documents.length === 0 ? (
          <p className="text-sm text-subtle">Aucun document.</p>
        ) : (
          <ul className="divide-y divide-line">
            {documents.map((d) => (
              <li key={d.id} className="py-2 flex flex-wrap items-center gap-3 text-sm">
                <span className={`text-xs px-2 py-0.5 rounded ${d.documentType === 'REFERENCE' ? 'bg-accent-strong/20 text-accent' : 'bg-raised text-subtle'}`}>
                  {DOC_TYPES[d.documentType]}
                </span>
                <span className="text-fg truncate flex-1 min-w-40">{d.fileName}</span>
                <span className="text-xs text-subtle">
                  {formatDate(d.uploadedAt)} · {Math.round(d.size / 1024)} Ko{!d.appliedAt && ' · non appliqué'}
                </span>
                <a href={`/api/cv/documents/${d.id}`} className="text-xs text-accent hover:underline">Télécharger</a>
                <Link href={`/cv/import/${d.id}`} className="text-xs text-muted hover:text-fg">{d.appliedAt ? 'Revoir' : 'Vérifier'}</Link>
                <form action={deleteDocument.bind(null, d.id)}>
                  <ConfirmSubmit message={`Supprimer le fichier « ${d.fileName} » ? Les données de ton parcours ne sont pas touchées.`} className="text-xs text-subtle hover:text-red-300 cursor-pointer">
                    Supprimer
                  </ConfirmSubmit>
                </form>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  )
}
