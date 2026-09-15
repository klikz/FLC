export function isSecureContext() {
  if (typeof window === 'undefined') {
    return false
  }

  if (typeof window.isSecureContext === 'boolean') {
    return window.isSecureContext
  }

  return window.location.protocol === 'https:' || window.location.hostname === 'localhost'
}

export function createSafeId() {
  if (isSecureContext() && typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    try {
      return crypto.randomUUID()
    } catch {
      // HTTP yoki eski brauzer
    }
  }

  return `${Date.now()}-${Math.random().toString(16).slice(2)}`
}
