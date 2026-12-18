import Link from 'next/link'
import { createVersion } from '@/app/cv/actions'
import { buttonClass, ghostButtonClass, inputClass } from '@/components/cv/fields'
import { getFullProfile } from '@/lib/cv/profile'
import { SECTIONS, type SectionItem, type SectionKind } from '@/lib/cv/sections'
import { CONTENT_KEYS } from '@/lib/cv/version-content'

export const dynamic = 'force-dynamic'

export default async function NewVersionPage() {
  const profile = await getFullProfile()
  const sections = (Object.keys(CONTENT_KEYS) as SectionKind[])
    .map((kind) => ({ kind, items: profile[CONTENT_KEYS[kind]] as unknown as SectionItem[] }))
    .filter((s) => s.items.length > 0)

  return (
    <form action={createVersion} className="space-y-5">
      <input type="hidden" name="selection" value="1" />
      <section className="bg-panel border border-line rounded-lg p-5 space-y-4">
        <div>
          <h3 className="font-medium text-fg">Nouvelle version du CV</h3>
          <p className="text-sm text-muted mt-1">
            Choisis ce que cette version reprend de ton parcours. Tu pourras ensuite réécrire son contenu sans toucher
            à ton parcours.
          </p>
        </div>
        <label className="block text-xs font-medium text-muted">
          Nom de la version
          <input name="name" autoFocus placeholder="ex : CV Développeur full-stack — Acme" className={inputClass} />
        </label>
      </section>

      {sections.length === 0 ? (
        <p className="text-sm text-subtle">
          Ton parcours est vide : la version ne contiendra que ton profil.{' '}
          <Link href="/cv/parcours" className="text-accent hover:underline">Compléter mon parcours</Link>
        </p>
      ) : (
        sections.map(({ kind, items }) => (
          <fieldset key={kind} className="bg-panel border border-line rounded-lg p-5 space-y-3">
            <legend className="sr-only">{SECTIONS[kind].title}</legend>
            <h3 className="font-medium text-fg">{SECTIONS[kind].title}</h3>
            <ul className="space-y-1.5">
              {items.map((item) => {
                const { title, subtitle } = SECTIONS[kind].summary(item)
                return (
                  <li key={item.id}>
                    <label className="flex items-start gap-3 bg-raised/40 border border-line rounded-lg px-3 py-2 cursor-pointer hover:border-line-strong">
                      <input type="checkbox" name={`include-${kind}`} value={item.id} defaultChecked className="mt-1 accent-accent-strong" />
                      <span className="min-w-0">
                        <span className="block text-sm font-medium text-fg">{title}</span>
                        {subtitle && <span className="block text-xs text-muted">{subtitle}</span>}
                      </span>
                    </label>
                  </li>
                )
              })}
            </ul>
          </fieldset>
        ))
      )}

      <div className="flex gap-2">
        <button type="submit" className={buttonClass}>Créer la version</button>
        <Link href="/cv" className={ghostButtonClass}>Annuler</Link>
      </div>
    </form>
  )
}
