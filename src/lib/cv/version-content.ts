import type { CvContent } from '@/lib/cv/format'
import type { SectionItem, SectionKind } from '@/lib/cv/sections'

type ListKey = 'experiences' | 'educations' | 'skills' | 'languages' | 'certifications' | 'projects' | 'links'

export const CONTENT_KEYS: Record<SectionKind, ListKey> = {
  experience: 'experiences',
  education: 'educations',
  skill: 'skills',
  language: 'languages',
  certification: 'certifications',
  project: 'projects',
  link: 'links',
}

export function readContent(snapshot: unknown): CvContent {
  const c = (snapshot && typeof snapshot === 'object' ? snapshot : {}) as Partial<CvContent>
  return {
    personal: { fullName: '', email: null, phone: null, location: null, ...c.personal },
    title: c.title ?? null,
    summary: c.summary ?? null,
    interests: c.interests ?? [],
    links: c.links ?? [],
    experiences: c.experiences ?? [],
    educations: c.educations ?? [],
    skills: c.skills ?? [],
    languages: c.languages ?? [],
    certifications: c.certifications ?? [],
    projects: c.projects ?? [],
  }
}

export function contentList(content: CvContent, kind: SectionKind): Record<string, unknown>[] {
  return content[CONTENT_KEYS[kind]] as unknown as Record<string, unknown>[]
}

export function contentItems(content: CvContent, kind: SectionKind): SectionItem[] {
  return contentList(content, kind).map((item, index) => ({ ...item, id: String(index) }))
}
