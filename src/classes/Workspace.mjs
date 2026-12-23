import { ApiCaller } from "./ApiCaller.mjs"
import { KanbearEntity } from "./KanbearEntity.mjs"

class Workspace extends KanbearEntity {

    //------------------------------------------------------------------------
    constructor(workspace) {
        super('workspace')
        this.workspace = workspace
    }

    //-------------------------------------------------------------------------------
    static async getAll(params) {
        return(KanbearEntity.getAll('workspace',params))
    }

}

export { Workspace }
