import { ImportUploader } from '@/components/cv/ImportUploader'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'

export default async function ImportPage() {
  const reference = await prisma.cvDocument.findFirst({ where: { documentType: 'REFERENCE' }, select: { fileName: true } })

  return (
    <div className="max-w-2xl space-y-4">
      <div className="bg-panel border border-line rounded-lg p-5 space-y-4">
        <div>
          <h3 className="font-medium text-fg">Importer un CV (PDF ou DOCX)</h3>
          <p className="text-sm text-muted mt-1">
            Le texte est extrait et découpé en sections. Tu vérifies et corriges chaque information avant qu&apos;elle
            soit ajoutée à ton parcours : rien n&apos;est enregistré sans ta validation.
          </p>
        </div>
        {reference && (
          <p className="text-sm text-amber-200 bg-amber-500/10 border border-amber-500/30 rounded-lg px-3 py-2">
            Un document de référence existe déjà ({reference.fileName}). Tu pourras choisir de le remplacer à l&apos;étape
            suivante ; les données de ton parcours seront conservées.
          </p>
        )}
        <ImportUploader />
        <p className="text-xs text-subtle">4 Mo maximum. Les PDF scannés (images) ne contiennent pas de texte exploitable.</p>
      </div>
    </div>
  )
}
