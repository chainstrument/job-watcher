import { ProfileForm } from '@/components/cv/ProfileForm'
import { SectionEditor } from '@/components/cv/SectionEditor'
import { getFullProfile } from '@/lib/cv/profile'
import { SECTIONS, type SectionKind } from '@/lib/cv/sections'

export const dynamic = 'force-dynamic'

function Card({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="bg-panel border border-line rounded-lg p-5 space-y-4 scroll-mt-6">
      <h3 className="font-medium text-fg">{title}</h3>
      {children}
    </section>
  )
}

export default async function ParcoursPage({ searchParams }: { searchParams: Promise<{ imported?: string }> }) {
  const { imported } = await searchParams
  const profile = await getFullProfile()

  const lists: [SectionKind, { id: string }[]][] = [
    ['experience', profile.experiences],
    ['education', profile.educations],
    ['skill', profile.skills],
    ['language', profile.languages],
    ['certification', profile.certifications],
    ['project', profile.projects],
    ['link', profile.links],
  ]

  return (
    <div className="grid lg:grid-cols-[11rem_1fr] gap-6">
      <nav className="hidden lg:block">
        <ul className="sticky top-8 space-y-1 text-sm">
          <li><a href="#profil" className="text-muted hover:text-fg">Profil</a></li>
          {lists.map(([kind, items]) => (
            <li key={kind}>
              <a href={`#${kind}`} className="text-muted hover:text-fg">
                {SECTIONS[kind].title.split(' (')[0]} <span className="text-subtle">{items.length}</span>
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <div className="space-y-5 min-w-0">
        {imported && (
          <p className="text-sm bg-emerald-500/10 border border-emerald-500/30 text-emerald-200 rounded-lg px-4 py-3">
            Import appliqué. Vérifie et complète les éléments ci-dessous (secteurs, localisations, réalisations…).
          </p>
        )}
        <Card id="profil" title="Informations personnelles & profil professionnel">
          <ProfileForm
            profile={{
              fullName: profile.fullName,
              email: profile.email,
              phone: profile.phone,
              location: profile.location,
              title: profile.title,
              summary: profile.summary,
              interests: profile.interests,
            }}
          />
        </Card>
        {lists.map(([kind, items]) => (
          <Card key={kind} id={kind} title={SECTIONS[kind].title}>
            <SectionEditor kind={kind} items={items} />
          </Card>
        ))}
      </div>
    </div>
  )
}
