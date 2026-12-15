import { FONTS, SKILL_CATEGORIES, formatMonth, formatPeriod, type CvContent, type CvStyle } from '@/lib/cv/format'

type Props = { content: CvContent; style: CvStyle }

function Heading({ children, accent }: { children: React.ReactNode; accent: string }) {
  return (
    <h2 className="cv-heading text-[10.5pt] font-semibold uppercase tracking-[0.12em] pb-1 mb-2.5 border-b" style={{ color: accent, borderColor: `${accent}55` }}>
      {children}
    </h2>
  )
}

function Bullets({ items }: { items: string[] }) {
  if (items.length === 0) return null
  return (
    <ul className="list-disc pl-4 space-y-0.5 marker:text-neutral-400">
      {items.map((item, i) => (
        <li key={i}>{item}</li>
      ))}
    </ul>
  )
}

function Contact({ content, stacked }: { content: CvContent; stacked?: boolean }) {
  const { email, phone, location } = content.personal
  const items = [email, phone, location, ...content.links.map((l) => l.url.replace(/^https?:\/\/(www\.)?/, ''))].filter(Boolean)
  if (items.length === 0) return null
  return stacked ? (
    <ul className="space-y-1 break-words">
      {items.map((item) => <li key={item}>{item}</li>)}
    </ul>
  ) : (
    <p className="text-neutral-600">{items.join('  ·  ')}</p>
  )
}

function Experiences({ content, accent }: { content: CvContent; accent: string }) {
  if (content.experiences.length === 0) return null
  return (
    <section>
      <Heading accent={accent}>Expériences professionnelles</Heading>
      <div className="space-y-3.5">
        {content.experiences.map((e, i) => (
          <article key={i} className="cv-entry space-y-1">
            <div className="flex justify-between gap-4 items-baseline">
              <h3 className="font-semibold text-neutral-900">{e.position}</h3>
              <span className="text-neutral-500 text-[9pt] whitespace-nowrap">{formatPeriod(e.startDate, e.endDate, e.isCurrent)}</span>
            </div>
            {(e.company || e.location || e.industry) && (
              <p className="text-neutral-600 italic">{[e.company, e.location, e.industry].filter(Boolean).join(' · ')}</p>
            )}
            {e.description && <p className="whitespace-pre-line">{e.description}</p>}
            <Bullets items={e.missions} />
            {e.achievements.length > 0 && (
              <div>
                <p className="font-medium text-neutral-800">Réalisations</p>
                <Bullets items={e.achievements} />
              </div>
            )}
            {e.skills.length > 0 && <p className="text-[9pt] text-neutral-500">Compétences : {e.skills.join(', ')}</p>}
          </article>
        ))}
      </div>
    </section>
  )
}

function Educations({ content, accent }: { content: CvContent; accent: string }) {
  if (content.educations.length === 0) return null
  return (
    <section>
      <Heading accent={accent}>Formations</Heading>
      <div className="space-y-2.5">
        {content.educations.map((e, i) => (
          <article key={i} className="cv-entry space-y-0.5">
            <div className="flex justify-between gap-4 items-baseline">
              <h3 className="font-semibold text-neutral-900">{e.title}</h3>
              <span className="text-neutral-500 text-[9pt] whitespace-nowrap">{formatPeriod(e.startDate, e.endDate)}</span>
            </div>
            {(e.institution || e.degree || e.level) && (
              <p className="text-neutral-600 italic">{[e.institution, e.degree, e.level].filter(Boolean).join(' · ')}</p>
            )}
            {e.description && <p className="whitespace-pre-line">{e.description}</p>}
          </article>
        ))}
      </div>
    </section>
  )
}

function Projects({ content, accent }: { content: CvContent; accent: string }) {
  if (content.projects.length === 0) return null
  return (
    <section>
      <Heading accent={accent}>Projets</Heading>
      <div className="space-y-2.5">
        {content.projects.map((p, i) => (
          <article key={i} className="cv-entry space-y-0.5">
            <div className="flex justify-between gap-4 items-baseline">
              <h3 className="font-semibold text-neutral-900">{p.name}</h3>
              <span className="text-neutral-500 text-[9pt] whitespace-nowrap">{formatPeriod(p.startDate, p.endDate)}</span>
            </div>
            {p.url && <p className="text-neutral-500 text-[9pt]">{p.url.replace(/^https?:\/\//, '')}</p>}
            {p.description && <p className="whitespace-pre-line">{p.description}</p>}
            {p.technologies.length > 0 && <p className="text-[9pt] text-neutral-500">{p.technologies.join(', ')}</p>}
          </article>
        ))}
      </div>
    </section>
  )
}

function Skills({ content, accent, compact }: { content: CvContent; accent: string; compact?: boolean }) {
  if (content.skills.length === 0) return null
  const groups = SKILL_CATEGORIES.map((c) => ({ ...c, items: content.skills.filter((s) => s.category === c.id) })).filter((g) => g.items.length > 0)
  return (
    <section>
      <Heading accent={accent}>Compétences</Heading>
      <div className={compact ? 'space-y-2' : 'space-y-1'}>
        {groups.map((g) => (
          <div key={g.id} className={`cv-entry ${compact ? '' : 'flex gap-2'}`}>
            <p className={`font-medium text-neutral-800 ${compact ? '' : 'shrink-0'}`}>{g.label.replace('Compétences ', '').replace(/^./, (c) => c.toUpperCase())}{compact ? '' : ' :'}</p>
            <p>{g.items.map((s) => (s.level ? `${s.name} (${s.level})` : s.name)).join(', ')}</p>
          </div>
        ))}
      </div>
    </section>
  )
}

function SmallList({ title, items, accent }: { title: string; items: string[]; accent: string }) {
  if (items.length === 0) return null
  return (
    <section className="cv-entry">
      <Heading accent={accent}>{title}</Heading>
      <ul className="space-y-0.5">
        {items.map((item, i) => <li key={i}>{item}</li>)}
      </ul>
    </section>
  )
}

function lists(content: CvContent) {
  return {
    languages: content.languages.map((l) => (l.level ? `${l.name} — ${l.level}` : l.name)),
    certifications: content.certifications.map((c) =>
      [c.name, c.organization, formatMonth(c.issueDate)].filter(Boolean).join(' · '),
    ),
    interests: content.interests,
  }
}

export function CvRender({ content, style }: Props) {
  const accent = style.accentColor
  const fontFamily = FONTS.find((f) => f.id === style.fontFamily)?.css ?? FONTS[0].css
  const { languages, certifications, interests } = lists(content)
  const { fullName } = content.personal

  if (style.templateId === 'sidebar') {
    return (
      <div className="cv-sheet cv-sheet--sidebar" style={{ fontFamily, ['--cv-side' as string]: `${accent}12` }}>
        <div className="cv-content grid grid-cols-[34%_1fr] text-[9.5pt] leading-snug text-neutral-700">
          <aside className="cv-side space-y-5 pr-5">
            <div>
              <h1 className="text-[19pt] font-bold leading-tight text-neutral-900">{fullName || 'Nom Prénom'}</h1>
              {content.title && <p className="mt-1 font-medium" style={{ color: accent }}>{content.title}</p>}
            </div>
            <section className="cv-entry">
              <Heading accent={accent}>Contact</Heading>
              <Contact content={content} stacked />
            </section>
            <Skills content={content} accent={accent} compact />
            <SmallList title="Langues" items={languages} accent={accent} />
            <SmallList title="Certifications" items={certifications} accent={accent} />
            <SmallList title="Centres d'intérêt" items={interests} accent={accent} />
          </aside>
          <main className="space-y-5 pl-5">
            {content.summary && (
              <section className="cv-entry">
                <Heading accent={accent}>Profil</Heading>
                <p className="whitespace-pre-line">{content.summary}</p>
              </section>
            )}
            <Experiences content={content} accent={accent} />
            <Educations content={content} accent={accent} />
            <Projects content={content} accent={accent} />
          </main>
        </div>
      </div>
    )
  }

  if (style.templateId === 'columns') {
    return (
      <div className="cv-sheet" style={{ fontFamily }}>
        <div className="cv-content space-y-5 text-[9.5pt] leading-snug text-neutral-700">
          <header className="space-y-1 pb-4 border-b-2" style={{ borderColor: accent }}>
            <h1 className="text-[22pt] font-bold leading-tight text-neutral-900">{fullName || 'Nom Prénom'}</h1>
            {content.title && <p className="text-[12pt] font-medium" style={{ color: accent }}>{content.title}</p>}
            <Contact content={content} />
          </header>
          <div className="grid grid-cols-[25%_1fr]">
            <aside className="space-y-5 pr-4 border-r border-neutral-200">
              <Skills content={content} accent={accent} compact />
              <SmallList title="Langues" items={languages} accent={accent} />
              <SmallList title="Certifications" items={certifications} accent={accent} />
              <SmallList title="Centres d'intérêt" items={interests} accent={accent} />
            </aside>
            <main className="space-y-5 pl-5">
              {content.summary && (
                <section className="cv-entry">
                  <Heading accent={accent}>Profil</Heading>
                  <p className="whitespace-pre-line">{content.summary}</p>
                </section>
              )}
              <Educations content={content} accent={accent} />
              <Experiences content={content} accent={accent} />
              <Projects content={content} accent={accent} />
            </main>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="cv-sheet" style={{ fontFamily }}>
      <div className="cv-content space-y-5 text-[9.5pt] leading-snug text-neutral-700">
        <header className="space-y-1">
          <h1 className="text-[22pt] font-bold leading-tight text-neutral-900">{fullName || 'Nom Prénom'}</h1>
          {content.title && <p className="text-[12pt] font-medium" style={{ color: accent }}>{content.title}</p>}
          <Contact content={content} />
        </header>
        {content.summary && (
          <section className="cv-entry">
            <Heading accent={accent}>Profil</Heading>
            <p className="whitespace-pre-line">{content.summary}</p>
          </section>
        )}
        <Experiences content={content} accent={accent} />
        <Educations content={content} accent={accent} />
        <Skills content={content} accent={accent} />
        <Projects content={content} accent={accent} />
        <div className="grid grid-cols-3 gap-5">
          <SmallList title="Langues" items={languages} accent={accent} />
          <SmallList title="Certifications" items={certifications} accent={accent} />
          <SmallList title="Centres d'intérêt" items={interests} accent={accent} />
        </div>
      </div>
    </div>
  )
}
