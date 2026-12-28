
let kanbearConfig = null
let colors = null

// --------------------------------------------------------------
// Chargement
// --------------------------------------------------------------
export async function loadConfig(url = '/kanbearConfig.json') {
  const response = await fetch(url)
  if (!response.ok) {
    throw new Error(`KConfig.loadConfig() error: HTTP ${response.status} on ${url}`)
  }
  kanbearConfig = await response.json()
  colors = kanbearConfig.colors ?? {}
  return kanbearConfig
}

export function isLoaded() {
  return kanbearConfig !== null
}

// --------------------------------------------------------------
// URLs
// --------------------------------------------------------------
export function getKanbearUrl() {
  assertLoaded()
  const { url, port } = kanbearConfig.kanbear
  return `${url}:${port}`
}

export function getKanboardUrl() {
  assertLoaded()
  const { url, port, uri } = kanbearConfig.kanboard
  return `${url}:${port}/${uri}`
}

export function getGatewayUrl() {
  assertLoaded()
  const { url, port } = kanbearConfig.gateway
  return `${url}:${port}`
}

// --------------------------------------------------------------
// Couleurs et projets
// --------------------------------------------------------------
export function getColors() {
  assertLoaded()
  return colors
}

export function getProjectConfig(projectName) {
  assertLoaded()
  return kanbearConfig.projects?.[projectName]
}

export function getProjectStyle(projectName) {
  assertLoaded()
  return kanbearConfig.projects?.[projectName]?.style ?? 'background-color:yellow'
}

// --------------------------------------------------------------
// Helpers
// --------------------------------------------------------------
function assertLoaded() {
  if (!kanbearConfig) {
    throw new Error('KConfig not loaded: call loadConfig() first')
  }
}