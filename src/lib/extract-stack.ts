const KNOWN_STACK = [
  'React', 'Vue', 'Angular', 'Next.js', 'Nuxt', 'TypeScript', 'JavaScript',
  'Node.js', 'Python', 'Django', 'FastAPI', 'Go', 'Rust', 'PHP', 'Laravel',
  'Ruby', 'Rails', 'Java', 'Spring', 'Kotlin', 'Swift', 'Docker', 'Kubernetes',
  'AWS', 'GCP', 'Azure', 'PostgreSQL', 'MySQL', 'MongoDB', 'Redis', 'GraphQL',
  'REST', 'Tailwind', 'Svelte', 'Remix', 'Astro',
]

const PATTERNS = KNOWN_STACK.map((tech) => ({
  tech,
  regex: new RegExp(`(^|[^\\p{L}\\p{N}])${tech.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}])`, 'iu'),
}))

export function extractStack(text: string): string[] {
  return PATTERNS.filter(({ regex }) => regex.test(text)).map(({ tech }) => tech)
}
