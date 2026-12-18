import { CvRender } from '@/components/cv/CvRender'
import { StyleToolbar } from '@/components/cv/StyleToolbar'
import { PrintButton } from '@/components/cv/PrintButton'
import { PrintHelp } from '@/components/cv/PrintHelp'
import { LayoutChecks } from '@/components/cv/LayoutChecks'
import Link from 'next/link'
import { ghostButtonClass } from '@/components/cv/fields'
import { saveStyle } from '@/app/cv/actions'
import { buildCvContent, getFullProfile } from '@/lib/cv/profile'
import { checkLayout } from '@/lib/cv/checks'

export const dynamic = 'force-dynamic'

export default async function ApercuPage() {
  const profile = await getFullProfile()
  const content = buildCvContent(profile)
  const style = { templateId: profile.templateId, accentColor: profile.accentColor, fontFamily: profile.fontFamily }

  return (
    <div className="space-y-6">
      <div className="print:hidden bg-panel border border-line rounded-lg p-5 space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <StyleToolbar value={style} action={saveStyle} />
          <PrintButton />
        </div>
        <PrintHelp />
        <div className="border-t border-line pt-4 space-y-2">
          <h3 className="text-sm font-medium text-fg">Vérification avant export</h3>
          <LayoutChecks checks={checkLayout(content)} />
        </div>
        <div className="border-t border-line pt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-muted">
            Crée une version personnalisée : choisis ce qu&apos;elle reprend, puis réécris son contenu sans toucher à ton
            parcours.
          </p>
          <Link href="/cv/versions/new" className={ghostButtonClass}>Créer une version</Link>
        </div>
      </div>

      <div className="overflow-x-auto print:overflow-visible">
        <div className="w-fit mx-auto print:w-auto">
          <CvRender content={content} style={style} />
        </div>
      </div>
    </div>
  )
}
