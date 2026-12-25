const GROUP_ORDER = [
  'moliya',
  'pul',
  'hisobot',
  'ombor',
  'zayavka',
  'sozlamalar',
  'gps',
  'admin',
  'boshqa',
]

const GROUP_TITLES = {
  moliya: 'Moliya (operatsiyalar)',
  pul: "Pul ko'rinishi",
  hisobot: 'Hisobot',
  ombor: 'Ombor',
  zayavka: 'Zayavka / Tracking',
  sozlamalar: 'Sozlamalar',
  gps: 'GPS qurilmalar',
  admin: 'Admin',
  boshqa: 'Boshqa',
}

function groupKeyForRoute(route = '') {
  if (route.startsWith('/api/finance/view-')) return 'pul'
  if (route.startsWith('/api/cash-movements')) return 'moliya'
  if (route.startsWith('/api/reports/')) return 'hisobot'
  if (
    route.startsWith('/api/warehouses') ||
    route.startsWith('/api/warehouse-') ||
    route.includes('/warehouse')
  ) {
    return 'ombor'
  }
  if (
    route.startsWith('/api/zayavkas') ||
    route.startsWith('/api/trackings') ||
    route.startsWith('/api/zayavka-')
  ) {
    return 'zayavka'
  }
  if (
    route.startsWith('/api/china-truck') ||
    route.startsWith('/api/uzbekistan-truck') ||
    route.startsWith('/api/usd') ||
    route.startsWith('/api/regions') ||
    route.startsWith('/api/measurement-units') ||
    route.startsWith('/api/yur-types') ||
    route.startsWith('/api/suppliers') ||
    route.startsWith('/api/receivers') ||
    route.startsWith('/api/agents')
  ) {
    return 'sozlamalar'
  }
  if (route.startsWith('/api/gps')) return 'gps'
  if (route.startsWith('/api/admin')) return 'admin'
  return 'boshqa'
}

export function groupPermissions(permissions = []) {
  const buckets = Object.fromEntries(GROUP_ORDER.map((key) => [key, []]))

  for (const permission of permissions) {
    const key = groupKeyForRoute(permission.route)
    buckets[key].push(permission)
  }

  return GROUP_ORDER.filter((key) => buckets[key].length > 0).map((key) => ({
    key,
    title: GROUP_TITLES[key],
    permissions: buckets[key],
  }))
}
