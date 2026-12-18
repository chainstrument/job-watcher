import Link from 'next/link'
import { notFound } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { CvRender } from '@/components/cv/CvRender'
import { StyleToolbar } from '@/components/cv/StyleToolbar'
import { PrintButton } from '@/components/cv/PrintButton'
import { PrintHelp } from '@/components/cv/PrintHelp'
import { LayoutChecks } from '@/components/cv/LayoutChecks'
import { ConfirmSubmit } from '@/components/cv/ConfirmSubmit'
import { inputClass, ghostButtonClass } from '@/components/cv/fields'
import { deleteVersion, duplicateVersion, markVersionExported, updateVersion } from '@/app/cv/actions'
import { CREATION_METHODS, VERSION_STATUSES, formatDate } from '@/lib/cv/format'
import { checkLayout } from '@/lib/cv/checks'
import { ProfileForm } from '@/components/cv/ProfileForm'
import { SectionEditor } from '@/components/cv/SectionEditor'
import { SECTIONS, type SectionKind } from '@/lib/cv/sections'
import { CONTENT_KEYS, contentItems, readContent } from '@/lib/cv/version-content'

export const dynamic = 'force-dynamic'

export default async function VersionPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ mode?: string }>
}) {
  const { id } = await params
  const editing = (await searchParams).mode === 'edit'
  const version = await prisma.cvVersion.findUnique({ where: { id }, include: { job: { select: { id: true, title: true, company: true } } } })
  if (!version) notFound()

  const content = readContent(version.contentSnapshot)
  const style = { templateId: version.templateId, accentColor: version.accentColor, fontFamily: version.fontFamily }
  const update = updateVersion.bind(null, version.id)

  return (
    <div className="space-y-6">
      <div className="print:hidden bg-panel border border-line rounded-lg p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="text-xs text-subtle space-y-0.5">
            <p>
              Créée le {formatDate(version.createdAt)} · modifiée le {formatDate(version.updatedAt)} · méthode :{' '}
              {CREATION_METHODS[version.creationMethod]} · langue : {version.language}
            </p>
            {version.job && (
              <p>
                Annonce associée :{' '}
                <Link href={`/jobs/${version.job.id}`} className="text-accent hover:underline">
                  {version.job.title}
                  {version.job.company && ` — ${version.job.company}`}
                </Link>
              </p>
            )}
          </div>
          <div className="flex gap-2">
            {editing ? (
              <Link href={`/cv/versions/${version.id}`} className={ghostButtonClass}>Terminer la modification</Link>
            ) : (
              <Link href={`/cv/versions/${version.id}?mode=edit`} className={ghostButtonClass}>Modifier le contenu</Link>
            )}
            <form action={duplicateVersion.bind(null, version.id)}>
              <button type="submit" className={ghostButtonClass}>Dupliquer</button>
            </form>
            <form action={deleteVersion.bind(null, version.id)}>
              <ConfirmSubmit message={`Supprimer définitivement la version « ${version.name} » ?`}>Supprimer</ConfirmSubmit>
            </form>
          </div>
        </div>

        <form action={update} className="flex flex-wrap items-end gap-3">
          <label className="text-xs font-medium text-muted flex-1 min-w-56">
            Nom
            <input name="name" defaultValue={version.name} required className={inputClass} />
          </label>
          <label className="text-xs font-medium text-muted">
            Statut
            <select name="status" defaultValue={version.status} className={inputClass}>
              {VERSION_STATUSES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
            </select>
          </label>
          <button type="submit" className={ghostButtonClass}>Enregistrer</button>
        </form>

        <div className="flex flex-wrap items-end justify-between gap-4 border-t border-line pt-4">
          <StyleToolbar value={style} action={update} />
          <PrintButton onPrint={markVersionExported.bind(null, version.id)} />
        </div>
        <PrintHelp />
        <div className="border-t border-line pt-4 space-y-2">
          <h3 className="text-sm font-medium text-fg">Vérification avant export</h3>
          <LayoutChecks checks={checkLayout(content)} />
        </div>
        <p className="text-xs text-subtle">
          Le contenu de cette version est indépendant de ton parcours : le modifier ici ne touche pas ton parcours, et
          modifier ton parcours ne change pas cette version.
        </p>
      </div>

      {editing && (
        <div className="print:hidden space-y-5">
          <section className="bg-panel border border-line rounded-lg p-5 space-y-4">
            <h3 className="font-medium text-fg">Profil de cette version</h3>
            <ProfileForm
              versionId={version.id}
              profile={{
                ...content.personal,
                title: content.title,
                summary: content.summary,
                interests: content.interests,
              }}
            />
          </section>
          {(Object.keys(CONTENT_KEYS) as SectionKind[]).map((kind) => (
            <section key={kind} className="bg-panel border border-line rounded-lg p-5 space-y-4">
              <h3 className="font-medium text-fg">{SECTIONS[kind].title}</h3>
              <SectionEditor kind={kind} items={contentItems(content, kind)} versionId={version.id} />
            </section>
          ))}
        </div>
      )}

      <div className="overflow-x-auto print:overflow-visible">
        <div className="w-fit mx-auto print:w-auto">
          <CvRender content={content} style={style} />
        </div>
      </div>
    </div>
  )
}
