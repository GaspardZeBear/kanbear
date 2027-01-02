import { Konsol } from "konsol"
import { sendEvent } from "../utils/sendEvent.mjs"
import { sendErrorMessage } from "../utils/sendMessage.mjs"
import { ApiCaller } from "./ApiCaller.mjs"
import { Kontext } from "./Kontext.mjs"

class KanbearEntity {

    // Translate entity kin to api route
    // !! Beware, an 's' char ist added by POST, PUT etc .... so remove it from translation
    static apiTablesMap = {
        "tasksComments": "tasks_comment",
        "projectsRights": "projects_right",
        "workspacesRights": "workspaces_right",
        "usersGroups": "users_group",
        "rights": "right",

    }


    //------------------------------------------------------------------------
    constructor(kind, from = {}) {
        console.log("KanbearEntity.constructor() <kind>", kind, "<from>", from)
        this.kind = kind
        if (KanbearEntity.apiTablesMap[kind]) {
            this.kind = KanbearEntity.apiTablesMap[kind]
        }
        this.data = {} // will contain attributes to create or patch 
        //this.fromDb = {} // conatains raw retried from db
        this.fromDb = { ...from }
        console.log("KanbearEntity.constructor() <kind>", kind, "<fromDb>", this.fromDb)
        this.fromDb.name ? this.setName(this.fromDb.name) : undefined
        this.fromDb.description ? this.setDescription(this.fromDb.description) : undefined
        this.fromDb.id ? this.setId(this.fromDb.id) : undefined
        this.fromDb.is_open ? this.setOpen(this.fromDb.is_open) : undefined
        //console.log("KanbearEntity.constructor()","<kind>",kind,"<this.kind>", this.kind)
        //console.log("KanbearEntity.constructor() <from>", from)
        console.log("KanbearEntity.constructor() <this>", this)
    }

    //----------------------------------------------------------------------------
    getId() {
        return (this.id)
    }

    //----------------------------------------------------------------------------
    getKind() {
        return (this.kind)
    }

    //----------------------------------------------------------------------------
    getName() {
        return (this.name)
    }

    //----------------------------------------------------------------------------
    setId(id) {
        this.id = id
    }

    //----------------------------------------------------------------------------
    setName(name) {
        this.data.name = name
        this.name = name
    }

    //----------------------------------------------------------------------------
    setOpen(open) {
        this.data.is_open = open
        this.is_open = open
    }

    //----------------------------------------------------------------------------
    getOpenFromDb() {
        console.log("KanbearEntity.getOpen() <this>", this.data)
        return (this.fromDb.is_open)
    }
    
    //----------------------------------------------------------------------------
    getOpen() {
        console.log("KanbearEntity.getOpen() <this>", this.data)
        return (this.is_open)
    }

    //----------------------------------------------------------------------------
    setDescription(description) {
        this.description = description
        this.data.description = description
    }

    //-------------------------------------------------------------------------------------
    setData(dataKey, dataval) {
        this.data[dataKey] = dataval
        console.log(`KanbearEntity.setData() ${this.kind} setData() ${dataKey}`, this.data)
    }

    //----------------------------------------------------------------------------
    async create() {
        // Remove undefined data
        const data = {}
        Object.entries(this.data).forEach(([key, val]) => {
            val ? data[key] = val : 1
        })
        console.log("KanbearEntity.create() kind ", this.kind, "<data>", data)
         
        // Mayn name no in entity in SGBD (ex. task_comments
        // to be reviewed ! )
        const { name, ...rest } = data ?? {};
        let datas = (name ?? "").split(',').map(item => {
            const trimmed = item.trim();
            return {
                ...rest,
                ...(trimmed && { name: trimmed })
            };
        });
        //let datas = (data?.name ?? "").split(',').map(item => ({
        //    ...data,
        //    name: item.trim()
        //}));

        for (let ndata of datas) {
            try {
                ndata._audit=this.getAuditData({action:"create",name:ndata.name})
                const resp = await new ApiCaller().post(`/api/${this.kind}s`, ndata)
                console.log("KanbearEntity.create() <resp>", resp)
                this.setId(resp.data.lastInsertRowid)
                await this.postCreate(this.id)
            } catch (error) {
                console.log("KanbearEntity.create() <error>", error)
                throw error
            }
        }
        sendEvent("dbModified",{ kind : this.kind, action : "created"})
    }

    //-------------------------------------------------------------------------------------
    // once saved in db, maybe need something to do 
    async postCreate(id) {
    }

    //-------------------------------------------------------------------------------
    static async getAll(kind,params) {
        if (KanbearEntity.apiTablesMap[kind]) {
            kind = KanbearEntity.apiTablesMap[kind]
        }
        try {
            const resp = await new ApiCaller().get(`/api/${kind}s`, params)
            console.log("KanbearEntity.getAll()", "<kind>", kind, "<params>", params, "<data>", resp.data)
            return (resp.data)
        } catch (error) {
            console.log("KanbearEntity.getAll() <error>", error)
            //throw error
            sendErrorMessage(`Error ${error} when calling getAll on /api/${kind}`)
            return ([])
        }
    }

    //-------------------------------------------------------------------------------
    async get(params) {
        const resp = await new ApiCaller().get(`/api/${this.kind}s/${this.id}`, params)
        console.log("KanbearEntity.get()", "<resp.data>", resp.data)
        this.fromDb = resp.data
        return (resp.data)
    }

    //-------------------------------------------------------------------------------
    getAuditData(audit) {
        return({
            id : this?.id,
            kind : this.kind,
            workspaceName : Kontext.getWorkspaceName() ?? "?",
            workspaceId : Kontext.getWorkspaceId() ?? "0",
            projectName : Kontext.getCurrentProjectName() ?? "?",
            projectId : Kontext.getCurrentProjectId() ?? "0",
            name:this?.fromDb?.name??"",
            ...audit
        })
    }

    //-------------------------------------------------------------------------------
    async patch(params) {
        const data = {}
        console.log("KanbearEntity.patch()", "<kind>", this.kind, "<id>", this.id, "<this.data>", this.data)
        await this.prePatch()
        Object.entries(this.data).forEach(([key, val]) => {
            val ? data[key] = val : 1
        })
        console.log("KanbearEntity.patch() effective <data>", data)
        console.log("KanbearEntity.patch() this", this)
        // !!!! send this.data and noot data (not useful) ??????????
        
        this.data._audit=this.getAuditData(params?.audit??{})

        const resp = await new ApiCaller().patch(`/api/${this.kind}s/${this.id}`, this.data)
        console.log("KanbearEntity.patch()", "<resp.data>", resp.data)
        await this.postPatch(params)
        sendEvent("dbModified",{ kind : this.kind, action : "patched"})
        return (resp.data)
    }

    //-------------------------------------------------------------------------------------
    // once saved in db, maybe need something to do 
    async prePatch(params) {
        //console.log("KanbearEntity prePatch()")
    }

    //-------------------------------------------------------------------------------------
    // once saved in db, maybe need something to do 
    async postPatch(params) {
    }

    //-------------------------------------------------------------------------------------
    // once deleted in db, maybe need something to do 
    async postDelete() {
    }

    //-------------------------------------------------------------------------------
    async delete(params) {
        const data = {}
        Object.entries(this.data).forEach(([key, val]) => {
            val ? data[key] = val : 1
        })
        console.log("KanbearEntity.delete() this",this)
        data._audit=this.getAuditData({action:"delete",name:this?.fromDb?.name})
        const resp = await new ApiCaller().erase(`/api/${this.kind}s/${this.id}`, data)
        console.log("KanbearEntity.delete() <resp>", resp)
        await this.postDelete()
        sendEvent("dbModified",{ kind : this.kind, action : "deleted"})
        return (resp.data)
    }

}

export { KanbearEntity }
