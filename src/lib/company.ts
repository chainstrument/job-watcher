const LEGAL_FORMS = /\b(sas|sasu|sa|sarl|eurl|sca|snc|scop|se|gie|groupe|group)\b/g

export function normalizeCompanyName(name: string): string {
  return name
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(LEGAL_FORMS, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function companyHref(name: string): string {
  return `/companies/${encodeURIComponent(name)}`
}
