
// ProjectData.mjs
// Données bulk des projets : chargement, cache, projet courant.

import { sendMessage, sendErrorMessage } from '../../utils/sendMessage.mjs'
import { getOpenCloseQueryParms } from '../../utils/openClose.mjs'
import { ApiCaller } from '../ApiCaller.mjs'
import { BulkCache } from '../BulkCache.mjs'

// --------------------------------------------------------------
// État privé du module
// --------------------------------------------------------------
let jsonBulkData = {}
let currentProjectId = null
let currentProjectName = null
let bulkCache = null

////         !!!!!!!!! circular ref const api = new ApiCaller()
let api = null
function getApi() {
  if (!api) api = new ApiCaller()
  return api
}

// --------------------------------------------------------------
// Normalisation : l'API renvoie un objet indexé par id de projet
// --------------------------------------------------------------
function normalizeBulk(resp) {
  const key = Object.keys(resp)[0]
  if (!key) return resp
  const bulk = resp[key]
  bulk.jsonColumnsOrder = JSON.parse(bulk.columnsOrder)
  bulk.jsonSwimlanesOrder = JSON.parse(bulk.swimlanesOrder)
  return resp
}

// --------------------------------------------------------------
// Cycle de vie
// --------------------------------------------------------------
export function initProjectData({ ttl = 30000 } = {}) {
  jsonBulkData = {}
  currentProjectId = null
  currentProjectName = null
  bulkCache = new BulkCache(
    ({ projectId }) => loadBulkData({ projectId, persist: false }),
    ttl
  )
}

// --------------------------------------------------------------
// Getters
// --------------------------------------------------------------
export function getCurrentProjectId() {
  return currentProjectId
}

export function getCurrentProjectName() {
  return currentProjectName
}

export function getJsonBulkData() {
  return jsonBulkData
}

export function getCurrentProject() {
  return jsonBulkData[currentProjectId]
}

// --------------------------------------------------------------
// Sélection du projet courant
// --------------------------------------------------------------
export async function setProject(projectId) {
  if (projectId < 1) {
    resetBulkData()
    return
  }
  currentProjectId = projectId
  const resp = await loadBulkData({ projectId, persist: true })
  currentProjectName = resp[projectId].name
}
// --------------------------------------------------------------
export async function getApiUrl(projectId) {
  const query = getOpenCloseQueryParms(['swimlane', 'task'])
  const url = `/api/sql/report/${projectId}${query}`
  return (url)
}

// --------------------------------------------------------------
// Chargement du bulk depuis l'API Kanbear
// --------------------------------------------------------------
export async function loadBulkData({ projectId = currentProjectId, persist = true } = {}) {
  console.log("KProjectData projectId", projectId)
  if (!projectId) return {}

  try {
    //const query = getOpenCloseQueryParms(['swimlane', 'task'])
    //const url = `/api/sql/report/${projectId}${query}`
    const apiUrl = await getApiUrl(projectId)
    const response = await getApi().get(apiUrl, {})

    if (response.statusText !== 'OK') {
      throw new Error(`HTTP error: ${response.message}`)
    }

    const resp = normalizeBulk(response.data)
    resp._apiUrl=apiUrl
    if (Object.keys(resp).length === 0) {
      throw new Error(`No project loaded: ${url}`)
    }
    console.log("KProjectData resp", resp)
    if (persist) {
      jsonBulkData = resp
      sendMessage('Project loaded')
    }
    return (resp)
  } catch (error) {
    sendErrorMessage(`${error}`)
    throw new Error(`loadBulkData() error: ${error.message}`, { cause: error })
  }
}

//------------------------------------------------------------------------------------------------------
export function resetBulkData() {
  jsonBulkData = {}
  currentProjectId = undefined
  currentProjectName = undefined
}

// --------------------------------------------------------------
// Cache (délégation, pour les appelants qui en ont besoin)
// --------------------------------------------------------------
export function getCachedBulk(projectId) {
  console.log("KProjectData getCachedBulk() projectId", projectId)
  console.log("KProjectData getCachedBulk", bulkCache)
  return bulkCache?.get(projectId, false)
}

export async function clearBulkCache() {
   bulkCache.clear()
}