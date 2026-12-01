const ONBOARDED_KEY = 'padelboys.onboarded'

export function sanitizeUsername(input) {
  return input.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 9)
}

export function hasSeenOnboarding() {
  return localStorage.getItem(ONBOARDED_KEY) === '1'
}

export function markOnboardingSeen() {
  localStorage.setItem(ONBOARDED_KEY, '1')
}
