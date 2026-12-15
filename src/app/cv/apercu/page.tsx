import { CvRender } from '@/components/cv/CvRender'
import { StyleToolbar } from '@/components/cv/StyleToolbar'
import { PrintButton } from '@/components/cv/PrintButton'
import { PrintHelp } from '@/components/cv/PrintHelp'
import { LayoutChecks } from '@/components/cv/LayoutChecks'
import { inputClass, ghostButtonClass } from '@/components/cv/fields'
import { createVersion, saveStyle } from '@/app/cv/actions'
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
        <form action={createVersion} className="border-t border-line pt-4 flex flex-wrap items-end gap-3">
          <label className="text-xs font-medium text-muted flex-1 min-w-56">
            Figer une version de ce CV (copie indépendante, non affectée par tes futures modifications)
            <input name="name" placeholder="Nom de la version, ex : CV général décembre 2026" className={inputClass} />
          </label>
          <button type="submit" className={ghostButtonClass}>Créer la version</button>
        </form>
      </div>

      <div className="overflow-x-auto print:overflow-visible">
        <div className="cv-guides w-fit mx-auto print:w-auto">
          <CvRender content={content} style={style} />
        </div>
      </div>
    </div>
  )
}
