type LegacyExperience = { description?: string | null; missions?: string[] | null; achievements?: string[] | null }

export function experienceMarkdown(e: LegacyExperience): string | null {
  const parts: string[] = []
  if (e.description?.trim()) parts.push(e.description.trim())
  if (e.missions?.length) parts.push(e.missions.map((m) => `- ${m}`).join('\n'))
  if (e.achievements?.length) parts.push(`### Réalisations\n${e.achievements.map((a) => `- ${a}`).join('\n')}`)
  return parts.length > 0 ? parts.join('\n\n') : null
}

export function countListItems(markdown: string | null): number {
  return markdown ? markdown.split('\n').filter((line) => /^\s*(?:[-*+]|\d+\.)\s+\S/.test(line)).length : 0
}
