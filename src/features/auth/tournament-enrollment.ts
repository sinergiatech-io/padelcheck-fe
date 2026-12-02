const uuid = '[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}'
export const isTournamentEnrollment = (value: string | null | undefined): value is string =>
  typeof value === 'string' && new RegExp('^/app/events/' + uuid + '/categories/' + uuid + '/enroll$', 'i').test(value)

type Journey = 'signup' | 'recovery'
const key = (journey: Journey) => 'padelcheck.enrollment.' + journey
const lifetime = 24 * 60 * 60 * 1000

function validReturn(value: string | null) {
  if (!value) return null
  const [saved, path] = value.split('|')
  const age = Date.now() - Number(saved)
  return isTournamentEnrollment(path) && age >= 0 && age < lifetime ? path : null
}

export function rememberEnrollment(journey: Journey, path: string | null) {
  try {
    if (isTournamentEnrollment(path)) localStorage.setItem(key(journey), Date.now() + '|' + path)
    else localStorage.removeItem(key(journey))
  } catch {
    // The explicit return parameter still works without browser storage.
  }
}

export function restoredEnrollment(journey: Journey) {
  try { return validReturn(localStorage.getItem(key(journey))) }
  catch { return null }
}
