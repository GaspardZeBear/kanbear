import { ApiCaller } from "./ApiCaller.mjs"
import { KanbearEntity } from "./KanbearEntity.mjs"
import { selectBoxBuilder } from "../utils/selectBoxBuilder.mjs"

class Assignee extends KanbearEntity {

    //------------------------------------------------------------------------
    constructor(assignee) {
        super('assignee', assignee)
        this.assignee = assignee
    }

    //-------------------------------------------------------------------------------
    static async getAll(params) {
        return(KanbearEntity.getAll('assignee',params))
    }

    //--------------------------------------------------------------------------------
    static async buildAssigneesSelectBox(boxName,task, onselect=()=>{}) {
        let assignees = await Assignee.getAll('assignees')
        //ass.unshift({ id: -1, name: '* Create new assignee' })
        //let boxName = "kanbearAssigneeSelectBox"
        let boxParams = {
            domId: boxName,
            boxLabel: "taskAssignee",
            items: assignees,
            labelText: "taskAssignee",
            klass: "filter-group",
            selectedOption: task?.assignee_id ?? '',
            onselect : onselect
            //headItems:[['* Create new workspace',-1]]
        }
        let asDiv = await selectBoxBuilder(boxParams)
        return (asDiv)
    }


}

export { Assignee }
