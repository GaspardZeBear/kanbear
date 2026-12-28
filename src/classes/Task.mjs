import { KanbearEntity } from "./KanbearEntity.mjs"
import { TaskDialog } from "./TaskDialog.mjs"
import { Kontext } from "./Kontext.mjs"
import { Ref } from "./Ref.mjs"
import {
    buildAddDummyButton,
    buildAddNoteButton,
    buildAddOpenCloseButton,
    buildTasksCommentsButton,
    buildDeleteEntityButton,
    buildOpenCloseButton,
} from "../utils/buttonBuilder.mjs"
import { buildSelectEntityCheckbox } from "../utils/checkBoxBuilder.mjs"
import { buildTasksCommentsLink } from "../utils/linkBuilder.mjs"
import { getOpenCloseSymbol, getOpenCloseClass } from "../utils/openClose.mjs"
import { mustDisable, REFERENCE, READ, WRITE, DELETE, ISADMIN } from "../utils/rights.mjs"
import { sendEvent } from "../utils/sendEvent.mjs"
import { getIdentityDiv, getDeleteEntityDiv } from "../utils/createHtml.mjs"
import { createElement } from "../utils/createElement.mjs"
//import { buildDeleteEntityButton } from "../utils/buttonBuilder.mjs"
import { diffWithNow } from "../utils/dateAndTime.mjs";
import { DateOffset } from "./DateOffset.mjs"
import { selectBoxBuilder } from "../utils/selectBoxBuilder.mjs"
import { DatePickerDialog } from "./DatePickerDialog.mjs"
import { DateOffsetDialog } from "./DateOffsetDialog.mjs"
import { AssigneePickerDialog } from "./AssigneePickerDialog.mjs"
import e from "cors"


class Task extends KanbearEntity {

    static NODUE = 0
    static DUE_OK = 1
    static DUE_WARNED = 2
    static DUE_LATE = 4
    static statusVisual = {
        [Task.NODUE]: { klass: "", mark: "" },
        [Task.DUE_OK]: { klass: "", mark: "+" },
        [Task.DUE_WARNED]: { klass: "taskLateWarn", mark: "+" },
        [Task.DUE_LATE]: { klass: "taskLate", mark: "-" },
    }

    //------------------------------------------------------------------------
    constructor(task) {
        super('task', task)
        this.task = task
        this.ref = null
    }

    //-------------------------------------------------------------------------
    setRef(ref) {
        this.ref = ref
    }

    //-------------------------------------------------------------------------
    getRef(ref) {
        return (this.ref)
    }

    //-------------------------------------------------------------------------
    setColumn(columnId) {
        this.task.column_id = columnId
    }


    //-------------------------------------------------------------------------------
    static async getAll(params) {
        return (KanbearEntity.getAll('task', params))
    }


    //-------------------------------------------------------------------------------------
    // before saved in db, maybe need something to do 
    async prePatch() {
        console.log("Task prePatch()", this.data)
        const now = new Date(Date.now() - new Date().getTimezoneOffset() * 60000)
            .toISOString()
            .slice(0, 19)
            .replace('T', ' ');
        this.data.date_modified ? 1 : this.data.date_modified = now
        this.data.column_id ? this.data.date_modified = now : 1
    }

    //-------------------------------------------------------------------------------------
    async postPatch(params) {
        console.log("Task postPatch()", params)
        params?.postPatchFunction?.();
        //= ()=>{console.log("Task.postPatch()","fired",this,"id",this.id)}) {
        //  fun()
    }

    //-------------------------------------------------------------------------
    // Move swimlane_id in task and 
    // - add task to new swimlane
    // - remove it from old swimlane
    // Beware : remove works by ref, so duplicate
    setSwimlane(oldSwimlaneId, newSwimlaneId) {
        let project = Kontext.getCurrentProject()
        if (oldSwimlaneId != newSwimlaneId) {
            this.task.swimlane_id = newSwimlaneId

            project.swimlanes[newSwimlaneId].tasks[this.task.id] = {}
            Object.assign(
                project.swimlanes[newSwimlaneId].tasks[this.task.id],
                project.swimlanes[oldSwimlaneId].tasks[this.task.id]
            )
            delete (project.swimlanes[oldSwimlaneId].tasks[this.task.id])
        }
    }

    //-----------------------------------------------------------------------------------------------------
    getTaskDisplayColor(col = undefined) {
        console.log("Task getTaskDisplayColor() col", col, this.task.color)
        if (this.task.color && this.task.color.length > 0) {
            return (this.task.color)
        }
        if (!col) {
            col = Kontext.getCurrentProject().columns[this.task.column_id]
        }
        return (col.color)
    }

    //-----------------------------------------------------------------------------------------------------
    getHeaderDiv() {
        return (createElement("div", {
            classes: ["kanban-item-header"],
            children: [
                createElement("div", {
                    classes: ["kanban-assignee-name"],
                    textContent: `\u{c6c3} ${Kontext.getCurrentProject().assignees[this.task.assignee_id]?.name || ""}`
                }),
                createElement("div", this.getDueElement()),
            ]
        }))

    }

    //---------------------------------------------------------------------------------------------------
    getDeleteDiv() {
        const deleteDiv = document.createElement("div")
        return (deleteDiv.appendChild(buildDeleteTaskButton(this.task.id, this, mustDisable(DELETE), (doIt) => {
            if (doIt) {
                this.delete().catch(() => console.log("Task deleted reject"))
            }
            sendEvent("taskDeleted", {})
        }))
        )
    }

    //---------------------------------------------------------------------
    getTopLineDiv() {
        return (createElement("div", {
            classes: ["kanban-item-topline"],
            children: [
                createElement("div", { children: [getIdentityDiv(this, new TaskDialog())] }),
                createElement("div", { children: [buildTasksCommentsButton(this.task.id, 'Co')] }),
                buildSelectEntityCheckbox({
                    prefix: 'taskCheckbox',
                    project: Kontext.getCurrentProject(),
                    swimlane: Kontext.getCurrentProject().swimlanes[this.task.swimlane_id],
                    task: this.task,
                    column: Kontext.getCurrentProject().columns[this.task.column_id]
                }),
            ]
        }))
    }

    //------------------------------------------------------------------------------------------
    getNoteDiv() {
        return (createElement("div", {
            style: "border:1px solid #ccc",
            children: [
                buildAddNoteButton(this.task.id, this),
                createElement("span", {
                    classes: ["kanban-item-name"],
                    textContent: this.task.note ?? "noNote"
                })
            ]
        })
        )
    }

    //-----------------------------------------------------------------------------------------------------
    createKanbanTaskElement(effectAllowed) {
        //const dragId = `drag-${task.id}`
        console.log("Task createKanbanTaskElement(effectAllowed) ", effectAllowed)
        const dragId = Ref.getRefFromTask('drag', this.task)
        // !!!!!!!!!!!!!!!!!!! Append link to headerDiv does not work !!!! 
        // Must append it to taskElement
        const taskElement = createElement("div", {
            id: dragId,
            classes: ['kanban-item'],
            style: `background-color:${this.getTaskDisplayColor()}`,
            draggable: !mustDisable(WRITE),
            children: [
                this.getTopLineDiv(),
                this.getHeaderDiv(),
                this.getNoteDiv()
            ]
        })

        if (effectAllowed !== 'none') {
            taskElement.addEventListener('dragstart', (ev) => {
                ev.dataTransfer.setData('dragId', dragId);
                ev.target.classList.add("dragging")
                ev.dataTransfer.effectAllowed = effectAllowed;
            })

            taskElement.addEventListener('dragend', (ev) => {
                ev.target.classList.remove("dragging")
            })
        }

        return (taskElement)
    }

    //------------------------------------------------------
    // destructuring input parms
    getDueElement({
        icon = '\u{25F7}',
        date = false,
        delta = true
    } = {}) {

        if (!this.task.date_due) {
            return ({ textContent: `${icon} noDue` })
        }
        console.log("Task this.getDueElement()", this.task)
        const offset = document.getElementById("dueWarning").value
        const dueStatus = this.getDueStatus(offset)
        if (dueStatus.status === Task.NODUE) {
            return ({ textContent: `${icon}` })
        }
        return ({

            children: [
                createElement("span", {
                    classes: [Task.statusVisual[dueStatus.status].klass],
                    textContent: `${icon}`
                }),
                createElement("span", {
                    textContent: `${Task.statusVisual[dueStatus.status].mark}(${dueStatus.diffDue.formatted})`
                })
            ]
        });
    }

    //------------------------------------------------------
    getDueStatus(offset = "") {
        //console.log("Task getDueStatus() offset", offset)
        let diffDue = diffWithNow(this.task.date_due);
        if (!diffDue) {
            return ({ status: Task.NODUE })
        }
        let withOffset = this.task.date_due
        let diffDue1 = diffDue
        if (offset.length > 0) {
            try {
                const dateOffset = new DateOffset(offset)
                withOffset = dateOffset.apply(this.task.date_due)
                diffDue1 = diffWithNow(withOffset);
            } catch (err) {
                console.log("Task getDueStatus err", err, this.task.name, this.task.date_due, "invalid offset", offset)
            }
        }
        //console.log("Task getDueStatus", this.task.name, this.task.date_due, offset, withOffset)
        if (diffDue1.diffMs > 0) {
            return ({ status: Task.DUE_LATE, diffDue: diffDue })
        } else if (-diffDue1.diffMs / 1000 < 86400) {
            return ({ status: Task.DUE_WARNED, diffDue: diffDue })
        }
        return ({ status: Task.DUE_OK, diffDue: diffDue })
    }

    //---------------------------------------------------------------------------------------
    keepDueWarned(offset) {
        let status = this.getDueStatus(offset)

        let keep = status.status === Task.DUE_WARNED || status.status === Task.DUE_LATE
        console.log("Task keepDueWarned() offset", offset, "status", status, "keep", keep)
        if (keep) { return (true) }
        return (false)
    }


}
export { Task }
