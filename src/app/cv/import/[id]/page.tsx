import Link from 'next/link'
import { notFound } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { applyImport, deleteDocument } from '@/app/cv/actions'
import { getProfile } from '@/lib/cv/profile'
import { buildDraft, type EntryDraft } from '@/lib/cv/extract'
import { formatDate } from '@/lib/cv/format'
import { ConfirmSubmit } from '@/components/cv/ConfirmSubmit'
import { buttonClass, inputClass } from '@/components/cv/fields'

export const dynamic = 'force-dynamic'

const SECTION_LABELS: Record<string, string> = {
  summary: 'Profil',
  experience: 'Expériences',
  education: 'Formations',
  skills: 'Compétences',
  tools: 'Outils',
  languages: 'Langues',
  certifications: 'Certifications',
  projects: 'Projets',
  interests: "Centres d'intérêt",
}

function Block({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="bg-panel border border-line rounded-lg p-5 space-y-3">
      <div>
        <h3 className="font-medium text-fg">{title}</h3>
        {hint && <p className="text-xs text-subtle mt-0.5">{hint}</p>}
      </div>
      {children}
    </section>
  )
}

function ProfileField({ name, label, value, current, multiline }: { name: string; label: string; value: string | null; current: string | null; multiline?: boolean }) {
  const checked = Boolean(value) && !current
  return (
    <div className="space-y-1">
      <label className="flex items-center gap-2 text-xs font-medium text-muted">
        <input type="checkbox" name={`apply_${name}`} defaultChecked={checked} className="accent-accent-strong" />
        {label}
        {current && <span className="text-subtle font-normal truncate">— actuel : {current}</span>}
      </label>
      {multiline ? (
        <textarea name={name} defaultValue={value ?? ''} rows={4} className={`${inputClass} resize-y`} />
      ) : (
        <input name={name} defaultValue={value ?? ''} className={inputClass} />
      )}
    </div>
  )
}

function ListField({ name, label, values, hint }: { name: string; label: string; values: string[]; hint?: string }) {
  return (
    <div>
      <label htmlFor={`import-${name}`} className="text-xs font-medium text-muted">
        {label} {hint && <span className="text-subtle font-normal">({hint})</span>}
      </label>
      <textarea id={`import-${name}`} name={name} defaultValue={values.join('\n')} rows={Math.min(10, Math.max(3, values.length + 1))} className={`${inputClass} resize-y`} />
    </div>
  )
}

function Entries({ prefix, entries, titleLabel, subtitleLabel }: { prefix: string; entries: EntryDraft[]; titleLabel: string; subtitleLabel: string }) {
  if (entries.length === 0) return <p className="text-sm text-subtle">Rien de détecté. Tu pourras les saisir dans « Mon parcours ».</p>
  return (
    <div className="space-y-3">
      <input type="hidden" name={`${prefix}_count`} value={entries.length} />
      {entries.map((e, i) => {
        const p = `${prefix}_${i}`
        return (
          <fieldset key={p} className="border border-line rounded-lg p-3 space-y-3 has-[input[name$=_include]:not(:checked)]:opacity-50">
            <label className="flex items-center gap-2 text-sm text-fg">
              <input type="checkbox" name={`${p}_include`} defaultChecked className="accent-accent-strong" />
              Importer cet élément
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="text-xs font-medium text-muted">
                {titleLabel}
                <input name={`${p}_title`} defaultValue={e.title} className={inputClass} />
              </label>
              <label className="text-xs font-medium text-muted">
                {subtitleLabel}
                <input name={`${p}_subtitle`} defaultValue={e.subtitle ?? ''} className={inputClass} />
              </label>
              <label className="text-xs font-medium text-muted">
                Début
                <input type="month" name={`${p}_start`} defaultValue={e.startDate ?? ''} className={inputClass} />
              </label>
              <label className="text-xs font-medium text-muted">
                Fin
                <input type="month" name={`${p}_end`} defaultValue={e.endDate ?? ''} className={inputClass} />
              </label>
              <label className="flex items-center gap-2 text-sm text-fg/90 sm:col-span-2">
                <input type="checkbox" name={`${p}_current`} defaultChecked={e.isCurrent} className="accent-accent-strong" />
                En cours
              </label>
              <label className="text-xs font-medium text-muted sm:col-span-2">
                Description
                <textarea name={`${p}_description`} defaultValue={e.description ?? ''} rows={2} className={`${inputClass} resize-y`} />
              </label>
              <label className="text-xs font-medium text-muted sm:col-span-2">
                Points listés (un par ligne)
                <textarea name={`${p}_bullets`} defaultValue={e.bullets.join('\n')} rows={Math.max(2, e.bullets.length)} className={`${inputClass} resize-y`} />
              </label>
            </div>
          </fieldset>
        )
      })}
    </div>
  )
}

export default async function ImportReviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const doc = await prisma.cvDocument.findUnique({
    where: { id },
    select: { id: true, fileName: true, extractedText: true, documentType: true, appliedAt: true, uploadedAt: true },
  })
  if (!doc) notFound()

  const profileRow = await getProfile()
  const reference = await prisma.cvDocument.findFirst({
    where: { profileId: profileRow.id, documentType: 'REFERENCE', id: { not: doc.id } },
    select: { fileName: true },
  })
  const draft = buildDraft(doc.extractedText ?? '')

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-medium text-fg">Vérification de l&apos;import — {doc.fileName}</h3>
          <p className="text-sm text-muted">
            Importé le {formatDate(doc.uploadedAt)}. Corrige les champs puis valide : seuls les éléments cochés sont ajoutés,
            les données existantes de ton parcours ne sont jamais supprimées.
          </p>
        </div>
        <form action={deleteDocument.bind(null, doc.id)}>
          <ConfirmSubmit message="Abandonner cet import et supprimer le fichier ?">Abandonner l&apos;import</ConfirmSubmit>
        </form>
      </div>

      {doc.appliedAt && (
        <p className="text-sm text-amber-200 bg-amber-500/10 border border-amber-500/30 rounded-lg px-4 py-3">
          Cet import a déjà été appliqué le {formatDate(doc.appliedAt)}. L&apos;appliquer de nouveau créera des doublons
          d&apos;expériences et de formations (les compétences, langues et liens déjà présents sont ignorés).
        </p>
      )}
      {draft.sections.length === 0 && (
        <p className="text-sm text-amber-200 bg-amber-500/10 border border-amber-500/30 rounded-lg px-4 py-3">
          Aucune section reconnue (titres attendus : Expériences, Formation, Compétences, Langues…). Les champs ci-dessous
          sont pré-remplis au mieux ; appuie-toi sur le texte extrait à droite.
        </p>
      )}

      <div className="grid lg:grid-cols-[1fr_20rem] gap-5 items-start">
        <form action={applyImport.bind(null, doc.id)} className="space-y-5 min-w-0">
          <Block title="Informations personnelles" hint="Coche les champs à reprendre. Ceux déjà renseignés dans ton parcours sont décochés par défaut.">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <ProfileField name="fullName" label="Nom complet" value={draft.fullName} current={profileRow.fullName || null} />
              <ProfileField name="title" label="Titre professionnel" value={draft.title} current={profileRow.title} />
              <ProfileField name="email" label="Email" value={draft.email} current={profileRow.email} />
              <ProfileField name="phone" label="Téléphone" value={draft.phone} current={profileRow.phone} />
              <div className="sm:col-span-2">
                <ProfileField name="location" label="Localisation" value={draft.location} current={profileRow.location} />
              </div>
              <div className="sm:col-span-2">
                <ProfileField name="summary" label="Résumé / accroche" value={draft.summary} current={profileRow.summary ? `${profileRow.summary.slice(0, 60)}…` : null} multiline />
              </div>
              <div className="sm:col-span-2 space-y-1">
                <label className="flex items-center gap-2 text-xs font-medium text-muted">
                  <input type="checkbox" name="apply_interests" defaultChecked={draft.interests.length > 0} className="accent-accent-strong" />
                  Centres d&apos;intérêt (séparés par virgule, ajoutés aux existants)
                </label>
                <input name="interests" defaultValue={draft.interests.join(', ')} className={inputClass} />
              </div>
            </div>
          </Block>

          <Block title="Expériences" hint="Découpage automatique d'après les dates : vérifie l'intitulé, l'entreprise et les périodes.">
            <Entries prefix="exp" entries={draft.experiences} titleLabel="Intitulé du poste" subtitleLabel="Entreprise" />
          </Block>

          <Block title="Formations">
            <Entries prefix="edu" entries={draft.educations} titleLabel="Intitulé de la formation" subtitleLabel="Établissement" />
          </Block>

          <Block title="Compétences, langues, certifications, liens" hint="Un élément par ligne. Les doublons avec ton parcours sont ignorés.">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <ListField name="skills" label="Compétences techniques" values={draft.skills} />
              <ListField name="tools" label="Outils et logiciels" values={draft.tools} />
              <ListField name="languages" label="Langues" hint="format « Langue : niveau »" values={draft.languages} />
              <ListField name="certifications" label="Certifications" values={draft.certifications} />
              <div className="sm:col-span-2">
                <ListField name="links" label="Liens" values={draft.links} />
              </div>
            </div>
          </Block>

          <section className="bg-panel border border-line rounded-lg p-5 space-y-4">
            <label className="flex items-start gap-2 text-sm text-fg/90">
              <input type="checkbox" name="makeReference" defaultChecked={doc.documentType !== 'REFERENCE'} className="accent-accent-strong mt-0.5" />
              <span>
                Définir ce fichier comme document source de mon CV de référence
                {reference && (
                  <span className="block text-xs text-amber-200 mt-0.5">
                    Remplace « {reference.fileName} » (archivé, toujours téléchargeable). Les données de ton parcours sont conservées.
                  </span>
                )}
              </span>
            </label>
            <div className="flex items-center gap-3">
              <button type="submit" className={buttonClass}>Ajouter à mon parcours</button>
              <Link href="/cv" className="text-sm text-muted hover:text-fg">Plus tard</Link>
            </div>
          </section>
        </form>

        <aside className="lg:sticky lg:top-6 bg-panel border border-line rounded-lg p-4 space-y-3 max-h-[calc(100vh-3rem)] overflow-y-auto">
          <h3 className="text-sm font-medium text-fg">Texte extrait</h3>
          {draft.header && (
            <div>
              <p className="text-xs font-medium text-accent">En-tête</p>
              <pre className="text-xs text-muted whitespace-pre-wrap font-sans">{draft.header}</pre>
            </div>
          )}
          {draft.sections.map((s, i) => (
            <div key={i}>
              <p className="text-xs font-medium text-accent">
                {SECTION_LABELS[s.id]} <span className="text-subtle font-normal">« {s.heading} »</span>
              </p>
              <pre className="text-xs text-muted whitespace-pre-wrap font-sans">{s.text || '—'}</pre>
            </div>
          ))}
        </aside>
      </div>
    </div>
  )
}
