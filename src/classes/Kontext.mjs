import { Project } from './Project.mjs'
import { KanbearEntityFactory } from './KanbearEntityFactory.mjs'
import { KanbanPanel } from './KanbanPanel.mjs'
import { KanbearListPanel } from "./KanbearListPanel.mjs"
import { sendMessage, sendErrorMessage } from '../utils/sendMessage.mjs'
import { getOpenCloseSymbol, getOpenCloseQueryParms } from '../utils/openClose.mjs'
import { Columns } from './Columns.mjs'
import { ApiCaller } from './ApiCaller.mjs'
import { TokensManager } from './TokensManager.mjs'
import axios from 'axios';
import { sendEvent } from '../utils/sendEvent.mjs'
import { BulkCache } from './BulkCache.mjs'
import { EventsHub } from './EventsHub.mjs'

class Kontext {
    static eventsHub
    static jsonBulkData
    static kanboardJsonBulkData
    static kanbearConfig
    static projects
    static isAdmin
    static kanboardProjects
    static currentProject
    static currentProjectId
    static currentProjectName
    static workspaceId
    static workspaceName
    static panelClass
    static orderedColumnsList
    static projectsRights
    static workspacesRights
    static tokensManager
    //static jwtToken
    //static jwtRefreshToken
    static currentUserId
    static currentUserName
    static collapseSwimlanes
    static highlightedSwimlane
    static bulkCache


    //--------------------------------------------------------------
    static async init() {
        console.log("Kontext init() begin")
        Kontext.jsonBulkData = null
        Kontext.kanboardJsonBulkData = null
        //Kontext.kanbearConfig = null

        Kontext.projects = null
        Kontext.kanboardProjects = null
        Kontext.currentProject = null
        Kontext.currentProjectId = null
        Kontext.currentProjectName = null
        Kontext.workspaceId = null
        Kontext.workspaceName = null
        Kontext.panelClass = null
        Kontext.orderedColumnsList = null
        Kontext.projectsRights = null
        Kontext.workspacesRights = null
        Kontext.tokensManager = new TokensManager(`${Kontext.getKanbearUrl()}/api/auth/refresh`, null, null, Kontext.processAccessToken)
        Kontext.eventsHub = new EventsHub()
        Kontext.isAdmin = null
        Kontext.currentUserId = null
        Kontext.currentUserName = null
        Kontext.collapseSwimlanes = { all: false, collapsed: new Set(), expanded: new Set() }
        Kontext.highlightedSwimlane = 0
        Kontext.colors = Kontext.kanbearConfig.colors
        Kontext.bulkCache = new BulkCache(
            (projectId) => Kontext.loadKanbearJsonBulkData({ useKontext: false, projectId }),
            30000
        );
        console.log("Kontext init() ends")
    }

    //--------------------------------------------------------------
    static async loadConfig() {
        const config = await fetch('/kanbearConfig.json')
        Kontext.kanbearConfig = await config.json();
        console.log("Kontext.loadConfig() ", "/kanbearConfig.json", Kontext.kanbearConfig)
    }

    //--------------------------------------------------------------
    static getTokensManager() {
        return (Kontext.tokensManager)
    }

    //--------------------------------------------------------------
    static async setProject(projectId) {
        Kontext.currentProjectId = projectId
        if (projectId < 1) {
            Kontext.resetKanbearJsonBulkData()
            return
        }
        console.log("Kontext setProject()", " Kontext.currentProjectId ", Kontext.currentProjectId)
        await Kontext.loadKanbearJsonBulkData()
        console.log("Kontext setProject() after bulk ", Kontext.jsonBulkData)
        Kontext.currentProjectName = Kontext.jsonBulkData[projectId].name
    }

    //--------------------------------------------------------------
    static getProjects() {
        return (Kontext.projects)
    }

    //--------------------------------------------------------------
    static getCurrentProject() {
        console.log("Kontext getCurrentProject() ", Kontext.currentProjectId)
        return (Kontext.jsonBulkData[Kontext.currentProjectId])
    }

    //--------------------------------------------------------------
    static setPanelClass(panelClass) {
        Kontext.panelClass = panelClass
    }

    //--------------------------------------------------------------
    static setCollapseSwimlanes(val) {
        Kontext.collapseSwimlanes.all = val
        Kontext.collapseSwimlanes.collapsed = new Set()
        Kontext.collapseSwimlanes.expanded = new Set()
    }

    //--------------------------------------------------------------
    static setCollapseSwimlane(id, val) {
        if (val) {
            Kontext.collapseSwimlanes.expanded.delete(id)
            Kontext.collapseSwimlanes.collapsed.add(id)
        } else {
            Kontext.collapseSwimlanes.collapsed.delete(id)
            Kontext.collapseSwimlanes.expanded.add(id)
        }
    }

    //--------------------------------------------------------------
    static isSwimlaneCollapsed(id) {
        const { all, collapsed, expanded } = Kontext.collapseSwimlanes;
        if (collapsed.has(id)) return true;
        if (expanded.has(id)) return false;
        return all;
    }


    //--------------------------------------------------------------
    static getCollapseSwimlanes() {
        return (Kontext.collapseSwimlanes.all)
    }


    //--------------------------------------------------------------
    static setHighlightedSwimlane(swimlaneId) {
        Kontext.highlightedSwimlane = swimlaneId
    }

    //--------------------------------------------------------------
    static getHighlightedSwimlane() {
        return (Kontext.highlightedSwimlane)
    }

    //--------------------------------------------------------------
    static setUserName(userName) {
        Kontext.currentUserName = userName
    }

    //--------------------------------------------------------------
    static getUserName() {
        return (Kontext.currentUserName)
    }

    //--------------------------------------------------------------
    static setUserId(userId) {
        Kontext.currentUserId = userId
    }

    //--------------------------------------------------------------
    static getUserId() {
        return (Kontext.currentUserId)
    }

    //--------------------------------------------------------------
    static getProjectsRights() {
        return (Kontext.projectsRights)
    }

    //--------------------------------------------------------------
    static getCurrentProjectRights() {
        return (Kontext.projectsRights[Kontext.currentProjectId])
    }

    //--------------------------------------------------------------
    static getWorkspacesRights() {
        return (Kontext.workspacesRights)
    }

    //--------------------------------------------------------------
    static getCurrentWorkspaceRights() {
        return (Kontext.workspacesRights[Kontext.workspaceId])
    }

    //--------------------------------------------------------------
    static setUserRights(rights) {
        console.log("Kontext setUserRights()", rights)
        Kontext.projectsRights = rights["projects"]
        Kontext.workspacesRights = rights["workspaces"]
        sendEvent("rightsModified", {})
    }

    //--------------------------------------------------------------
    static async fetchUserRights() {
        let rights = await new ApiCaller().get(`/api/users/rights/${Kontext.currentUserId}`, {})
        console.log("Kontext fetchUserRights()", rights.data)
        Kontext.setUserRights(rights.data)
        //Kontext.projectsRights=rights.data["projects"]
        //Kontext.workspacesRights=rights.data["workspaces"]
    }

    //--------------------------------------------------------------
    static async setAdmin(flag) {
        console.log("Kontext setAdmin() flag", flag)
        Kontext.isAdmin = (flag == 0) ? false : true
        console.log("Kontext setAdmin() isAdmin", Kontext.isAdmin)
    }

    //--------------------------------------------------------------
    static async isUserAdmin() {
        //let user = await new ApiCaller().get(`/api/users/${Kontext.currentUserId}`, {})
        //console.log("Kontext isUserAdmin()",user)
        let userEntity = await KanbearEntityFactory.generate('user')
        userEntity.setId(Kontext.currentUserId)
        const user = await userEntity.get('user', {})
        console.log("Kontext isUserAdmin()", user)
        if (user.is_admin == 1) {
            Kontext.isAdmin = true
            return (true)
        }
        Kontext.isAdmin = false
        return (false)
    }

    //--------------------------------------------------------------
    static getAdmin() {
        return (Kontext.isAdmin)
    }

    //-----------------------------------------------------------------
    static processAccessToken(decodedToken) {
        Kontext.setUserName(decodedToken.userName)
        Kontext.setUserId(decodedToken.userId)
        Kontext.setUserRights(decodedToken.rights)
        Kontext.setAdmin(decodedToken.isAdmin)
    }

    //--------------------------------------------------------------
    static getPanelClass() {
        return (Kontext.panelClass)
    }

    //--------------------------------------------------------------
    static async renderPanel() {
        if (Kontext.panelClass) {
            console.log("Kontext.renderPanel panelClass", Kontext.panelClass)
            let panel = await Kontext.panelClass.builder()
            console.log("Kontext.renderPanel panel", panel)
            panel.render()
        }
    }

    //--------------------------------------------------------------
    static getCurrentProjectId() {
        console.log("Kontext getCurrentProjectId() ", Kontext.currentProjectId)
        return (Kontext.currentProjectId)
    }

    //--------------------------------------------------------------
    static getOrderedColumnsList() {
        console.log("Kontext getOrderedColumnsList()")
        return (Kontext.orderedColumnsList)
    }

    //--------------------------------------------------------------
    static getCurrentProjectName() {
        console.log("Kontext getCurrentProjectName() ", Kontext.currentProjectName)
        return (Kontext.currentProjectName)
    }

    //--------------------------------------------------------------
    static getKanboardUrl() {
        return (`${Kontext.kanbearConfig.kanboard.url}:${Kontext.kanbearConfig.kanboard.port}/${Kontext.kanbearConfig.kanboard.uri}`)
    }

    //--------------------------------------------------------------
    static getKanbearUrl() {
        return (`${Kontext.kanbearConfig.kanbear.url}:${Kontext.kanbearConfig.kanbear.port}`)
    }

    //--------------------------------------------------------------
    static getGatewayUrl() {
        return (`${Kontext.kanbearConfig.gateway.url}:${Kontext.kanbearConfig.gateway.port}`)
    }

    //--------------------------------------------------------------
    static getJsonBulkData() {
        return (Kontext.jsonBulkData)
    }

    //--------------------------------------------------------------
    static setWorkspaceId(id) {
        Kontext.workspaceId = id
    }

    //--------------------------------------------------------------
    static setWorkspaceName(name) {
        Kontext.workspaceName = name
    }
    //--------------------------------------------------------------
    static getWorkspaceId() {
        return (Kontext.workspaceId)
    }

    //--------------------------------------------------------------
    static getWorkspaceName() {
        return (Kontext.workspaceName)
    }


    //--------------------------------------------------------------
    static getProjectConfig(pName) {
        return (Kontext.kanbearConfig.projects[pName])
    }

    //--------------------------------------------------------------
    static getProjectStyle(pName) {
        console.log("pName", pName)
        let style = "background-color:yellow"
        return (Kontext.kanbearConfig.projects[pName]?.style ?? style)
    }

    //--------------------------------------------------------------
    static async loadKanbearJsonBulkData(parms = { useKontext: true, projectId: null }) {
        console.log("Kontext.loadKanbearJsonBulkData() from kanbear parms ", parms)
        try {
            console.log("Kontext.loadKanbearJsonBulkData() from kanbear try")
            // Do not take in account project open or closed !!!!
            let query = getOpenCloseQueryParms(['swimlane', 'task'])
            console.log("Kontext.loadKanbearJsonBulkData() from kanbear query ", query)
            let projectId = parms.useKontext ? Kontext.currentProjectId : parms.projectId
            console.log("Kontext.loadKanbearJsonBulkData() from kanbear projectId ", projectId)
            if (!projectId) {
                console.log("Kontext.loadKanbearJsonBulkData() from kanbear projectId is undefined")
                return ({})
            }

            //const url = `${Kontext.getKanbearUrl()}/api/sql/report/${projectId}${query}`
            const url = `/api/sql/report/${projectId}${query}`
            console.log("Kontext.loadKanbearJsonBulkData() from kanbear", url)
            //const response = await fetch(url);
            //const response = await axios.get(url);
            const response = await new ApiCaller().get(url, {})
            console.log(response)

            //if (!response.ok) {
            if (response.statusText != "OK") {
                throw new Error(`Kontext.loadKanbearJsonBulkData() error ${response.message}`)
            }
            //const resp = await response.json();
            const resp = await response.data;
            //console.log("Kontext.loadKanbearJsonBulkData() from updated loaded", "resp.keys()", Object.keys(resp))
            console.log("Kontext.loadKanbearJsonBulkData() from updated loaded", "resp", resp)
            if (Object.keys(resp).length === 0) {
                //sendMessage("No Project loaded")
                throw new Error(`No project loaded ${url}`)
            }
            const key = Object.keys(resp)[0]
            const bulk = resp[key]
            console.log("Kontext.loadKanbearJsonBulkData() from updated loaded", "", bulk)
            bulk.jsonColumnsOrder = JSON.parse(bulk.columnsOrder)
            bulk.jsonSwimlanesOrder = JSON.parse(bulk.swimlanesOrder)
            if (parms.useKontext) {
                Kontext.jsonBulkData = resp
            }
            sendMessage("Project loaded")
            return (resp)
        } catch (error) {
            sendErrorMessage(`${error}`)
            console.log(`Kontext.loadKanbearJsonBulkData() error ${error}`)
            throw new Error(`Kontext.loadKanbearJsonBulkData() error ${error.message}`)
        }
    }
    //--------------------------------------------------------------
    static async resetKanbearJsonBulkData() {
        try {
            Kontext.jsonBulkData = {}
            //Kontext.currentProject = Kontext.jsonBulkData
            Kontext.currentProjectId = undefined
            Kontext.currentProjectName = undefined
            console.log("Kontext.resetKanbearJsonBulkData() done", Kontext.jsonBulkData)
        } catch (error) {
            throw new Error(`Kontext.resetKanbearJsonBulkData() error ${error.message}`)
        }
    }

    //--------------------------------------------------------------
    static async loadKanbearProjects() {
        try {
            //const url=`${Kontext.getGatewayUrl()}/api/sql/loadProjects`
            //console.log(url)
            //const response = await fetch(url);
            Kontext.projects = await Project.getAll('projects', { workspace_id: Kontext.workspaceId })
            console.log("loadProjects() ", Kontext.projects)
            //Kontext.projects = await response.json();
        } catch (error) {
            throw new Error(`Kontext.loadProjects() error ${error.message}`)
        }
    }
    //--------------------------------------------------------------
    static async loadKanboardJsonBulkData(id) {
        try {
            //const url=`${Kontext.getGatewayUrl()}/api/sql/report/${Kontext.currentProjectId}`
            const url = `${Kontext.getGatewayUrl()}/api/sql/report/${id}`
            console.log("Kontext.loadKanboardJsonBulkData() from kanboard", url)
            const response = await fetch(url);
            Kontext.kanboardJsonBulkData = await response.json();
        } catch (error) {
            throw new Error(`Kontext.loadKanboardJsonBulkData() error ${error.message}`)
        }
    }

    //--------------------------------------------------------------
    static async loadKanboardProjects() {
        try {
            const url = `${Kontext.getGatewayUrl()}/api/sql/loadProjects`
            console.log(url)
            //const response = await fetch(url);
            const response = await axios.get(url);
            //Kontext.kanboardProjects = await response.json();
            Kontext.kanboardProjects = response.data;
        } catch (error) {
            throw new Error(`Kontext.loadProjects() error ${error.message}`)
        }
    }

    //--------------------------------------------------------------
    static async getKanboardProjectById(id) {
        console.log("Kontext getKanboardProject() <id> ", id)
        await this.loadKanboardJsonBulkData(id)
        console.log("Kontext getKanboardProject() <bulk> ", Kontext.kanboardJsonBulkData)
        return (Kontext.kanboardJsonBulkData[id])
    }
}

export { Kontext } 
