import { ApiCaller } from "./ApiCaller.mjs"
import { KanbearEntity } from "./KanbearEntity.mjs"

class User extends KanbearEntity {

    //------------------------------------------------------------------------
    constructor(user) {
        super('user',user)
        this.user = user
    }

    
    //-------------------------------------------------------------------------------
    static async getAll(params) {
        return(KanbearEntity.getAll('user',params))
    }


}

export { User }
