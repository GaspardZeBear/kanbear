
// Kontext.mjs
// Façade de transition : délègue vers les modules kontext/.
// À supprimer une fois tous les appelants migrés.

import { Project } from './Project.mjs'
import * as KConfig from './kontext/KConfig.mjs'
import * as KSession from './kontext/KSession.mjs'
import * as KRights from './kontext/KRights.mjs'
import * as KProjectData from './kontext/KProjectData.mjs'
import * as KSwimlane from './kontext/KSwimlane.mjs'
import * as KEventsHub from './kontext/KEventsHub.mjs'
import * as KanboardGateway from './kontext/KanboardGateway.mjs'
import { EventsHub } from './EventsHub.mjs'

// --------------------------------------------------------------
// État de transition (à extraire dans PanelRenderer lors de la
// prochaine étape)
// --------------------------------------------------------------
let projects = null
let workspaceId = null
let workspaceName = null
let panelClass = null
let orderedColumnsList = null

// --------------------------------------------------------------
// Façade
// --------------------------------------------------------------
export const Kontext = {
  async init() {
    await KConfig.loadConfig()
    KSession.initSession()
    KProjectData.initProjectData()
    KSwimlane.resetSwimlanes()
    KEventsHub.init()
  },

  // ------------------------------------------------------------
  // Config
  // ------------------------------------------------------------
  getKanbearUrl: KConfig.getKanbearUrl,
  getKanboardUrl: KConfig.getKanboardUrl,
  getGatewayUrl: KConfig.getGatewayUrl,
  getProjectConfig: KConfig.getProjectConfig,
  getProjectStyle: KConfig.getProjectStyle,
  getColors: KConfig.getColors,

  // ------------------------------------------------------------
  // Session
  // ------------------------------------------------------------
  getTokensManager: KSession.getTokensManager,
  getUserId: KSession.getUserId,
  getUserName: KSession.getUserName,
  getAdmin: KSession.isAdminUser,
  isUserAdmin: KSession.isUserAdmin,

// ------------------------------------------------------------
  // EventsHub
  // ------------------------------------------------------------
  getEventsHub: KEventsHub.getEventsHub,

  // ------------------------------------------------------------
  // Droits
  // ------------------------------------------------------------
  getProjectsRights: KRights.getProjectsRights,
  getWorkspacesRights: KRights.getWorkspacesRights,
  getCurrentProjectRights: (projectId) =>
    KRights.getCurrentProjectRights(projectId ?? KProjectData.getCurrentProjectId()),
  getCurrentWorkspaceRights: (wsId) =>
    KRights.getCurrentWorkspaceRights(wsId ?? workspaceId),
  fetchUserRights: (userId) => KRights.fetchUserRights(userId ?? KSession.getUserId()),

  // ------------------------------------------------------------
  // Données projet
  // ------------------------------------------------------------
  setProject: KProjectData.setProject,
  getCurrentProject: KProjectData.getCurrentProject,
  getCurrentProjectId: KProjectData.getCurrentProjectId,
  getCurrentProjectName: KProjectData.getCurrentProjectName,
  getJsonBulkData: KProjectData.getJsonBulkData,
  loadKanbearJsonBulkData: (parms = { useKontext: true, projectId: null }) =>
    KProjectData.loadBulkData({
      projectId: parms.useKontext ? undefined : parms.projectId,
      persist: parms.useKontext,
    }),
  resetKanbearJsonBulkData: KProjectData.resetBulkData,
  getCachedBulk: KProjectData.getCachedBulk,
  clearBulkCache: KProjectData.clearBulkCache,

  // ------------------------------------------------------------
  // Projets (à déplacer dans ProjectData ensuite)
  // ------------------------------------------------------------
  getProjects: () => projects,
  async loadKanbearProjects() {
    projects = await Project.getAll('projects', { workspace_id: workspaceId })
  },

  // ------------------------------------------------------------
  // Workspaces (à extraire ensuite)
  // ------------------------------------------------------------
  setWorkspaceId: (id) => { workspaceId = id },
  setWorkspaceName: (name) => { workspaceName = name },
  getWorkspaceId: () => workspaceId,
  getWorkspaceName: () => workspaceName,

  // ------------------------------------------------------------
  // Swimlanes
  // ------------------------------------------------------------
  setCollapseSwimlanes: KSwimlane.setCollapseSwimlanes,
  setCollapseSwimlane: KSwimlane.setCollapseSwimlane,
  isSwimlaneCollapsed: KSwimlane.isSwimlaneCollapsed,
  getCollapseSwimlanes: KSwimlane.getCollapseSwimlanes,
  setHighlightedSwimlane: KSwimlane.setHighlightedSwimlane,
  getHighlightedSwimlane: KSwimlane.getHighlightedSwimlane,

  // ------------------------------------------------------------
  // Panel (à extraire dans PanelRenderer ensuite)
  // ------------------------------------------------------------
  setPanelClass: (cls) => { panelClass = cls },
  getPanelClass: () => panelClass,
  setOrderedColumnsList: (list) => { orderedColumnsList = list },
  getOrderedColumnsList: () => orderedColumnsList,
  async renderPanel() {
    if (!panelClass) return
    const panel = await panelClass.builder()
    panel.render()
  },

  // ------------------------------------------------------------
  // Kanboard legacy
  // ------------------------------------------------------------
  loadKanboardJsonBulkData: KanboardGateway.loadKanboardJsonBulkData,
  loadKanboardProjects: KanboardGateway.loadKanboardProjects,
  getKanboardProjectById: KanboardGateway.getKanboardProjectById,
  getKanboardProjects: KanboardGateway.getKanboardProjects,
}

