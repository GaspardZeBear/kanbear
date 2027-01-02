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
import { ColorPickerDialog } from "./ColorPickerDialog.mjs"
import { Task } from './Task.mjs'
import { TasksComments } from "./TasksComments.mjs"


class TaskMass {

    static massActions = {
        assignee: TaskMass.assigneeTask,
        dueShift: TaskMass.dueShiftTask,
        dueChange: TaskMass.dueChangeTask,
        open: TaskMass.openTask,
        close: TaskMass.closeTask,
        openClose: TaskMass.openCloseTask,
        note: TaskMass.noteTask,
        comment: TaskMass.commentTask,
        color: TaskMass.colorTask,
        delete: TaskMass.deleteTask
    };

    //------------------------------------------------------------------------
    constructor() {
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
        //console.log("Task dueChangeTask()", parms)
        //const offsetModal = parms.dueShift.offsetModal
        //const newDate = await offsetModal.applyOffset(taskEntity.fromDb.date_due,);
        //taskEntity.setData("date_due", newDate)
        taskEntity.setData("date_due", parms.dueChanged)
    }

    //-----------------------------------------------------------------------------------------
    static async noteTask(taskEntity, parms) {
        //console.log("Task noteTask()", parms)
        //const offsetModal = parms.dueShift.offsetModal
        //const newDate = await offsetModal.applyOffset(taskEntity.fromDb.date_due,);
        //taskEntity.setData("date_due", newDate)
        taskEntity.setData("note", parms.note)
    }

    //-----------------------------------------------------------------------------------------
    static async colorTask(taskEntity, parms) {
        //console.log("Task noteTask()", parms)
        //const offsetModal = parms.dueShift.offsetModal
        //const newDate = await offsetModal.applyOffset(taskEntity.fromDb.date_due,);
        //taskEntity.setData("date_due", newDate)
        taskEntity.setData("color", parms.color)
    }

    //-----------------------------------------------------------------------------------------
    static async commentTask(taskEntity, parms) {
        //console.log("Task noteTask()", parms)
        //const offsetModal = parms.dueShift.offsetModal
        //const newDate = await offsetModal.applyOffset(taskEntity.fromDb.date_due,);
        //taskEntity.setData("date_due", newDate)
        let tasksComments = new TasksComments()
        tasksComments.setData("comment", parms.comment)
        tasksComments.setData("task_id", taskEntity.id)
        tasksComments.setData("user_id", Kontext.getUserId())
        tasksComments.setData("date_created", Math.floor(Date.now() / 1000));
        tasksComments.setData("date_modified", Math.floor(Date.now() / 1000));
        //taskEntity.setData("note", parms.note)
        tasksComments.create()
    }

    //-----------------------------------------------------------------------------------------
    static async assigneeTask(taskEntity, parms) {
        //console.log("Task assigneeTask()", parms)
        //const offsetModal = parms.dueShift.offsetModal
        //const newDate = await offsetModal.applyOffset(taskEntity.fromDb.date_due,);
        //taskEntity.setData("date_due", newDate)
        taskEntity.setData("assignee_id", parseInt(parms.assigneeId))
    }

    //-----------------------------------------------------------------------------------------
    static async deleteTask(taskEntity, parms) {
        console.log("Task deleteTask()", taskEntity)
        taskEntity.delete()
    }

    //-----------------------------------------------------------------------------------------
    static async openCloseTask(taskEntity, parms) {
        console.log("Task openCloseTask() before", taskEntity, "get", taskEntity.getOpen())
        taskEntity.setOpen(taskEntity.getOpenFromDb() ? 0 : 1)
        console.log("Task closeTask() after", taskEntity, "get", taskEntity.getOpen())
    }

    //-----------------------------------------------------------------------------------------
    static async openTask(taskEntity, parms) {
        console.log("Task openTask() before", taskEntity, "get", taskEntity.getOpen())
        if (taskEntity.getOpenFromDb() === 0) taskEntity.setOpen(1)
        console.log("Task openTask() after", taskEntity, "get", taskEntity.getOpen())
    }

    //-----------------------------------------------------------------------------------------
    static async closeTask(taskEntity, parms) {
        console.log("Task closeTask() before", taskEntity, "get", taskEntity.getOpen())
        if (taskEntity.getOpenFromDb() === 1) taskEntity.setOpen(0)
        console.log("Task closeTask() after", taskEntity, "get", taskEntity.getOpen())
    }

    //-----------------------------------------------------------------------------------------
    static async massAction(action) {

        if (!TaskMass.massActions[action]) {
            console.warn("Action inconnue :", action);
            return
        }
        const checkedBoxes = document.querySelectorAll('.taskCheckbox:checked');
        const checkedIds = Array.from(checkedBoxes).map(checkbox => checkbox.id);
        if (checkedIds.length === 0) {
            document.getElementById("taskMassSelectBox").replaceWith(await TaskMass.buildTaskMassSelectBox())
            return
        }
        const actionParams = {}

        const actionFunctions = {
            'assignee': async () => {
                const assigneePicker = new AssigneePickerDialog('Select assignee');
                actionParams.assigneeId = await assigneePicker.prompt()
                //console.log(`Mass action ${action}  assignee ${actionParams.assigneeId} `);
                if (!actionParams.assigneeId) return false
            },
            'dueShift': async () => {
                const offsetModal = new DateOffsetDialog('#offsetDialog');
                let dueShift = await offsetModal.prompt()
                actionParams.dueShift = { offsetModal: offsetModal }
                //console.log(`TaskMass action ${action} `, actionParams.offsetModal)
                if (!dueShift) return false
            },
            'dueChange': async () => {
                const datePicker = new DatePickerDialog();
                actionParams.dueChanged = await datePicker.prompt()
                if (!actionParams.dueChanged) return false
            },
            'color': async () => {
                const colorPicker = new ColorPickerDialog();
                actionParams.color = await colorPicker.prompt()
                if (actionParams.color === null) return false
            },
            'openClose': async () => {
                if (!confirm("Really toggle " + checkedIds)) return false
            },
            'open': async () => {
                return true
            },
            'close': async () => {
                if (!confirm("Really close " + checkedIds)) return false
            },

            'note': async () => {
                actionParams.note = prompt("Note : ")
                if (!actionParams.note) return false
            },
            'comment': async () => {
                actionParams.comment = prompt("Comment : ")
                if (!actionParams.comment) return false
            },

            'delete': async () => {
                if (!confirm("Really delete " + checkedIds)) return false
                if (!confirm("Really sure to delete " + checkedIds)) return false
            }
        }
        if (await actionFunctions[action]() === false) {
            document.getElementById("taskMassSelectBox").replaceWith(await TaskMass.buildTaskMassSelectBox())
            return
        }

        const start = performance.now();
        const results = await Promise.allSettled(
            checkedIds.map(async (ref) => {
                //const start1 = performance.now();
                const taskId = Ref.getTaskIdFromRef(ref);
                const taskEntity = new Task();
                taskEntity.setId(taskId);
                await taskEntity.get();
                await TaskMass.massActions[action](taskEntity, actionParams);
                if (action !== 'delete') {
                    await taskEntity.patch();
                }
                //const duration1 = (performance.now() - start1).toFixed(2);
                //console.log(`Mass action ${action}  duration1 ${duration1} ms`);
            })
        );
        const duration = (performance.now() - start).toFixed(2);
        console.log(`Mass action ${action}  duration ${duration} ms`);

        // Optionnel : vérifier s'il y a eu des erreurs
        const errors = results.filter((r) => r.status === "rejected");
        if (errors.length > 0) {
            alert(`Something went wrong ${errors.length} errors`)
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
                { id: 'note', name: 'note' },
                { id: 'comment', name: 'comment' },
                { id: 'color', name: 'color' },
                { id: 'assignee', name: 'assignee' },
                { id: 'dueShift', name: 'dueShift' },
                { id: 'dueChange', name: 'dueChange' },
                { id: 'open', name: 'open' },
                { id: 'close', name: 'close' },
                { id: 'openClose', name: 'openClose' },
                { id: 'delete', name: 'delete' }
            ],
            filter: false,
            sort: false,
            labelText: "taskMassAction",
            onselect: TaskMass.massAction
        })
        return (sb)
    }


}
export { TaskMass }
