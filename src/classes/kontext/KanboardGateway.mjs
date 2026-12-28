

// KanboardGateway.mjs
// Pont legacy vers Kanboard via la gateway SQL. À supprimer avec la migration.

import axios from 'axios'
import * as KConfig from './KConfig.mjs'

let kanboardProjects = null
let kanboardJsonBulkData = null

export function getKanboardProjects() {
  return kanboardProjects
}

export async function loadKanboardJsonBulkData(id) {
  const url = `${KConfig.getGatewayUrl()}/api/sql/report/${id}`
  const response = await fetch(url)
  if (!response.ok) {
    throw new Error(`KanboardGateway.loadKanboardJsonBulkData() error: HTTP ${response.status} on ${url}`)
  }
  kanboardJsonBulkData = await response.json()
  return kanboardJsonBulkData
}

export async function loadKanboardProjects() {
  const url = `${KConfig.getGatewayUrl()}/api/sql/loadProjects`
  const response = await axios.get(url)
  kanboardProjects = response.data
  return kanboardProjects
}

export async function getKanboardProjectById(id) {
  const bulk = await loadKanboardJsonBulkData(id)
  return bulk[id]
}