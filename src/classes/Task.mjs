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
    static massActions = {
        assignee: Task.assigneeTask,
        dueShift: Task.dueShiftTask,
        dueChange: Task.dueChangeTask,
        open: Task.openTask,
        close: Task.closeTask,
        openClose: Task.openCloseTask,
        note: Task.noteTask,
        delete: Task.deleteTask
    };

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
        if (this.task.color && this.task.color.length > 0) {
            return (this.task.color)
        }
        if (!col) {
            col = Kontext.getCurrentProject().columns[this.task.column_id]
        }
        //console.log("Task.getTaskDisplayColor()", "col", col)
        return (col.color)
    }

    //-----------------------------------------------------------------------------------------------------
    getHeaderDiv() {
        return (createElement("div", {
            classes: ["kanban-item-header"],
            children: [
                //name,
                //createElement("div", {
                //    classes: ["kanban-item-description"],
                //    textContent: this.task.description ?? "noDescription"
                //}),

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

    //-----------------------------------------------------------------------------------------
    static async dueShiftTask(taskEntity, parms) {
        console.log("Task dueShiftTask()", parms)
        const offsetModal = parms.dueShift.offsetModal
        const newDate = await offsetModal.applyOffset(taskEntity.fromDb.date_due,);
        console.log("Task dueShiftTask() newDate", newDate)
        taskEntity.setData("date_due", newDate)
    }

    //-----------------------------------------------------------------------------------------
    static async dueChangeTask(taskEntity, parms) {
        console.log("Task dueChangeTask()", parms)
        //const offsetModal = parms.dueShift.offsetModal
        //const newDate = await offsetModal.applyOffset(taskEntity.fromDb.date_due,);
        //taskEntity.setData("date_due", newDate)
        taskEntity.setData("date_due", parms.dueChanged)
    }

    //-----------------------------------------------------------------------------------------
    static async noteTask(taskEntity, parms) {
        console.log("Task noteTask()", parms)
        //const offsetModal = parms.dueShift.offsetModal
        //const newDate = await offsetModal.applyOffset(taskEntity.fromDb.date_due,);
        //taskEntity.setData("date_due", newDate)
        taskEntity.setData("note", parms.note)
    }

    //-----------------------------------------------------------------------------------------
    static async assigneeTask(taskEntity, parms) {
        console.log("Task assigneeTask()", parms)
        //const offsetModal = parms.dueShift.offsetModal
        //const newDate = await offsetModal.applyOffset(taskEntity.fromDb.date_due,);
        //taskEntity.setData("date_due", newDate)
        taskEntity.setData("assignee_id", parseInt(parms.assigneeId))
    }

    //-----------------------------------------------------------------------------------------
    static async deleteTask(taskEntity, parms) {
        console.log("Task deleteTask()", taskEntity)
    }

    //-----------------------------------------------------------------------------------------
    static async openCloseTask(taskEntity, parms) {
        console.log("Task openCloseTask() before", taskEntity, "get", taskEntity.getOpen())
        taskEntity.setOpen(taskEntity.getOpen() ? 0 : 1)
        console.log("Task closeTask() after", taskEntity, "get", taskEntity.getOpen())
    }

    //-----------------------------------------------------------------------------------------
    static async openTask(taskEntity, parms) {
        console.log("Task openTask() before", taskEntity, "get", taskEntity.getOpen())
        if (taskEntity.getOpen() === 0) taskEntity.setOpen(1)
        console.log("Task openTask() after", taskEntity, "get", taskEntity.getOpen())
    }

    //-----------------------------------------------------------------------------------------
    static async closeTask(taskEntity, parms) {
        console.log("Task closeTask() before", taskEntity, "get", taskEntity.getOpen())
        if (taskEntity.getOpen() === 1) taskEntity.setOpen(0)
        console.log("Task closeTask() after", taskEntity, "get", taskEntity.getOpen())
    }

    //-----------------------------------------------------------------------------------------
    static async massAction(action) {

        if (!Task.massActions[action]) {
            console.warn("Action inconnue :", action);
            return
        }
        const checkedBoxes = document.querySelectorAll('.taskCheckbox:checked');
        const checkedIds = Array.from(checkedBoxes).map(checkbox => checkbox.id);
        if (checkedIds.length === 0) {
            document.getElementById("taskMassSelectBox").replaceWith(await Task.buildTaskMassSelectBox())
            return
        }
        const actionParams = {}
        
        const actionFunctions = {
            'assignee': async () => {
                const assigneePicker = new AssigneePickerDialog('Select assignee');
                actionParams.assigneeId = await assigneePicker.prompt()
                console.log(`Mass action ${action}  assignee ${actionParams.assigneeId} `);
                if (!actionParams.assigneeId) return  false
            },
            'dueShift': async () => {
                const offsetModal = new DateOffsetDialog('#offsetDialog');
                let dueShift = await offsetModal.prompt()
                actionParams.dueShift = { offsetModal: offsetModal }
                console.log(`Mass action ${action} `, actionParams.offsetModal)
                if (!dueShift) return false
            },
            'dueChange': async () => {
                const datePicker = new DatePickerDialog();
                actionParams.dueChanged = await datePicker.prompt()
                
                if (!actionParams.dueChanged) return false
            },
            'openClose': async () => {
                if (!confirm("Really toggle " + checkedIds)) return false
            },

            'note': async () => {
                actionParams.note = prompt("Note : ")
                if (!actionParams.note) return false
            },

            'delete': async () => {
                if (!confirm("Really delete " + checkedIds)) return false
                if (!confirm("Really sure to delete " + checkedIds)) return false
            }
        } 
        if (await actionFunctions[action]() === false) {
            document.getElementById("taskMassSelectBox").replaceWith(await Task.buildTaskMassSelectBox())
            return
        }

        const start = performance.now();
        const results = await Promise.allSettled(
            checkedIds.map(async (ref) => {
                const taskId = Ref.getTaskIdFromRef(ref);
                const taskEntity = new Task();
                taskEntity.setId(taskId);
                await taskEntity.get();
                await Task.massActions[action](taskEntity, actionParams);
                await taskEntity.patch();
            })
        );
        const duration = (performance.now() - start).toFixed(2);
        console.log(`Mass action ${action}  ${duration} ms`);

        // Optionnel : vérifier s'il y a eu des erreurs
        const errors = results.filter((r) => r.status === "rejected");
        if (errors.length > 0) {
            console.error(`${errors.length} tâche(s) en erreur`, errors);
        }
        sendEvent("taskModified", {})
    }

    //---------------------------------------------------------------------------------------
    static buildTaskMassSelectBox() {
        let sb = selectBoxBuilder({
            domId: 'taskMassSelectBox',
            //boxLabel : 'taskMassAction',
            klass: "filter-group",
            items: [
                { id: 'assignee', name: 'assignee' },
                { id: 'dueShift', name: 'dueShift' },
                { id: 'dueChange', name: 'dueChange' },
                { id: 'open', name: 'open' },
                { id: 'close', name: 'close' },
                { id: 'openClose', name: 'openClose' },
                { id: 'note', name: 'note' },
                { id: 'delete', name: 'delete' }
            ],
            filter: false,
            sort: false,
            labelText: "taskMassAction",
            onselect: Task.massAction
        })
        return (sb)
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
                    //style: `background-color:pink;font-style:italic`,
                    textContent: this.task.note ?? "noNote"
                })
            ]
        })
        )
    }

    //-----------------------------------------------------------------------------------------------------
    createKanbanTaskElement() {
        //const dragId = `drag-${task.id}`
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

        taskElement.addEventListener('dragstart', (ev) => {
            ev.dataTransfer.setData('dragId', dragId);
            ev.target.classList.add("dragging")
            ev.dataTransfer.effectAllowed = 'move';
        })

        taskElement.addEventListener('dragend', (ev) => {
            ev.target.classList.remove("dragging")
        })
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
                //createElement("span", {
                //    textContent: `${this.task.date_due.substring(0, 13)}h`
                //}),
                //createElement("br", {}),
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

        console.log("Task getDueStatus", this.task.name, this.task.date_due, offset, withOffset)
        if (diffDue1.diffMs > 0) {
            return ({ status: Task.DUE_LATE, diffDue: diffDue })
        } else if (-diffDue1.diffMs / 1000 < 86400) {
            return ({ status: Task.DUE_WARNED, diffDue: diffDue })
        }
        return ({ status: Task.DUE_OK, diffDue: diffDue })
    }

}
export { Task }
