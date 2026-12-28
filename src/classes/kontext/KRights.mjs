// KRights.mjs
// Droits de l'utilisateur courant : projets et workspaces.

import { ApiCaller } from '../ApiCaller.mjs'
import { sendEvent } from '../../utils/sendEvent.mjs'

let projectsRights = null
let workspacesRights = null

// : does not worl cause circular ref !!! const api = new ApiCaller()

let api = null
function getApi() {
  if (!api) api = new ApiCaller()
  return api
}

// --------------------------------------------------------------
// Lecture
// --------------------------------------------------------------
export function getProjectsRights() {
  return projectsRights
}

export function getWorkspacesRights() {
  return workspacesRights
}

export function getCurrentProjectRights(currentProjectId) {
  assertLoaded()
  return projectsRights[currentProjectId]
}

export function getCurrentWorkspaceRights(workspaceId) {
  assertLoaded()
  return workspacesRights[workspaceId]
}

// --------------------------------------------------------------
// Écriture
// --------------------------------------------------------------
export function setUserRights(rights) {
  projectsRights = rights.projects
  workspacesRights = rights.workspaces
  sendEvent('rightsModified', {})
}

export async function fetchUserRights(userId) {
  const rights = await getApi().get(`/api/users/rights/${userId}`, {})
  setUserRights(rights.data)
  return rights.data
}

export function resetRights() {
  projectsRights = null
  workspacesRights = null
}

// --------------------------------------------------------------
// Helpers
// --------------------------------------------------------------
function assertLoaded() {
  if (!projectsRights || !workspacesRights) {
    throw new Error('KRights not loaded: call setUserRights() or fetchUserRights() first')
  }
}