//---------------------------------------------------------------------------------
import { getOpenCloseParmBoolean } from "./openClose.mjs"
function getFiltersMap() {
    //console.log("getFiltersMap()",document.getElementById("workspacesOpenedCheckbox").checked)
    //console.log("getFiltersMap()",document.getElementById("projectsOpenedCheckbox").checked)
    //console.log("getFiltersMap()",document.getElementById("swimlanesOpenedCheckbox").checked)
    //console.log("getFiltersMap()",document.getElementById("tasksOpenedCheckbox").checked)
    return ({
        workspaceFilter: document.getElementById('workspaceFilter').value,
        projectFilter: document.getElementById('projectFilter').value,
        swimlaneFilter: document.getElementById('swimlaneFilter').value,
        taskFilter: document.getElementById('taskFilter').value,
        columnFilter: document.getElementById('columnFilter').value,
        assigneeFilter: document.getElementById('assigneeFilter').value,
        dueWarning: document.getElementById('dueWarning').value,
        dueWarned: document.getElementById('dueWarned').checked,
        OCFilter: {
            workspace: {
                val: document.getElementById("workspacesOCSelect").value,
                bool: getOpenCloseParmBoolean('workspace', document.getElementById("workspacesOCSelect").value)
            },
            project: {
                val: document.getElementById("projectsOCSelect").value,
                bool: getOpenCloseParmBoolean('project', document.getElementById("projectsOCSelect").value),
            },
            swimlane: {
                val: document.getElementById("swimlanesOCSelect").value,
                bool: getOpenCloseParmBoolean('swimlane', document.getElementById("swimlanesOCSelect").value),
            },
            task: {
                val: document.getElementById("tasksOCSelect").value,
                bool: getOpenCloseParmBoolean('task', document.getElementById("tasksOCSelect").value)
            },
        }

    })
}

export { getFiltersMap }