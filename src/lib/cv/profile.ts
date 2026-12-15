import { prisma } from '@/lib/prisma'
import { toMonth, type CvContent } from '@/lib/cv/format'

const ordered = { orderBy: [{ order: 'asc' as const }, { id: 'asc' as const }] }

export async function getProfile() {
  const existing = await prisma.cvProfile.findFirst({ orderBy: { createdAt: 'asc' } })
  return existing ?? prisma.cvProfile.create({ data: {} })
}

export async function getFullProfile() {
  const { id } = await getProfile()
  return prisma.cvProfile.findUniqueOrThrow({
    where: { id },
    include: {
      experiences: ordered,
      educations: ordered,
      skills: ordered,
      languages: ordered,
      certifications: ordered,
      projects: ordered,
      links: ordered,
    },
  })
}

export type FullProfile = Awaited<ReturnType<typeof getFullProfile>>

export function buildCvContent(p: FullProfile): CvContent {
  return {
    personal: { fullName: p.fullName, email: p.email, phone: p.phone, location: p.location },
    title: p.title,
    summary: p.summary,
    interests: p.interests,
    links: p.links.map(({ label, url }) => ({ label, url })),
    experiences: p.experiences.map((e) => ({
      position: e.position,
      company: e.company,
      industry: e.industry,
      location: e.location,
      startDate: toMonth(e.startDate),
      endDate: toMonth(e.endDate),
      isCurrent: e.isCurrent,
      description: e.description,
      missions: e.missions,
      achievements: e.achievements,
      skills: e.skills,
    })),
    educations: p.educations.map((e) => ({
      title: e.title,
      institution: e.institution,
      degree: e.degree,
      level: e.level,
      startDate: toMonth(e.startDate),
      endDate: toMonth(e.endDate),
      description: e.description,
    })),
    skills: p.skills.map(({ name, category, level, description }) => ({ name, category, level, description })),
    languages: p.languages.map(({ name, level }) => ({ name, level })),
    certifications: p.certifications.map((c) => ({
      name: c.name,
      organization: c.organization,
      issueDate: toMonth(c.issueDate),
      expirationDate: toMonth(c.expirationDate),
      credentialUrl: c.credentialUrl,
    })),
    projects: p.projects.map((pr) => ({
      name: pr.name,
      description: pr.description,
      technologies: pr.technologies,
      url: pr.url,
      startDate: toMonth(pr.startDate),
      endDate: toMonth(pr.endDate),
    })),
  }
}
