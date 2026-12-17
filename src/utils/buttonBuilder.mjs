
import { ProjectDialog } from "../classes/ProjectDialog.mjs"
import { SwimlaneDialog } from "../classes/SwimlaneDialog.mjs"
import { WorkspaceDialog } from "../classes/WorkspaceDialog.mjs"
import { ColumnDialog } from "../classes/ColumnDialog.mjs"
import { TaskDialog } from "../classes/TaskDialog.mjs"
import { Task } from "../classes/Task.mjs"
import { ProjectsRights } from "../classes/ProjectsRights.mjs"
import { Rights } from "../classes/Rights.mjs"
import { WorkspacesRights } from "../classes/WorkspacesRights.mjs"
import { sendEvent } from "./sendEvent.mjs"
import { Kontext } from "../classes/Kontext.mjs"
import { TasksCommentsModal } from "../classes/TasksCommentsModal.mjs"
import { isAdmin, mustDisable, REFERENCE, READ, WRITE } from "../utils/rights.mjs"
import { createElement } from "./createElement.mjs"
import { getOpenCloseClass, getOpenCloseSymbol } from "./openClose.mjs"
import { DateOffsetDialog } from "../classes/DateOffsetDialog.mjs"
import { DatePickerDialog } from "../classes/DatePickerDialog.mjs"
import { Ref } from '../classes/Ref.mjs'

//------------------------------------------------------------------------
function buildCollapseSwimlanesButton(projectId) {
  //let projectId = this.project.id
  const action = Kontext.getCollapseSwimlanes() ? 'expandSwimlanes' : 'collapseSwimlanes'
  let collapseButton = createElement('button', {
    id: "collapseSwimlanesButton",
    innerHTML: action,
  })
  //collapseButton.setAttribute("id", "collapseSwimlanesButton")
  //collapseButton.setAttribute("title", "Collapse swimlanes")
  //collapseButton.setAttribute("data-project-id", projectId)
  //collapseButton.innerHTML = "Collapse"
  let collapseFn = function (ev) {
    console.log("collapseButton event Listener fired collapse", Kontext.getCollapseSwimlanes())
    ev.stopPropagation();
    Kontext.setCollapseSwimlanes(!Kontext.getCollapseSwimlanes())
    sendEvent("collapseSwimlanes", { detail: Kontext.getCollapseSwimlanes() })
  }
  //removeEventListener("click", addSwimlaneFn)
  collapseButton.addEventListener('click', collapseFn, { once: true });
  return (collapseButton)
}

//------------------------------------------------------------------------
function buildCollapseSwimlaneButton(swimlaneId) {
  const action = Kontext.isSwimlaneCollapsed(swimlaneId) ? 'expandSwimlane' : 'collapseSwimlane'
  let collapseButton = createElement('button', {
    id: "collapseSwimlaneButton",
    innerHTML: action,
  })
  let collapseFn = function (ev) {
    console.log("collapseButton event Listener fired collapse", Kontext.getCollapseSwimlanes())
    ev.stopPropagation();
    //Kontext.setCollapseSwimlanes( !Kontext.getCollapseSwimlanes())
    Kontext.setCollapseSwimlane(swimlaneId, !Kontext.isSwimlaneCollapsed(swimlaneId))
    sendEvent("collapseSwimlane", { detail: swimlaneId })
  }
  //removeEventListener("click", addSwimlaneFn)
  collapseButton.addEventListener('click', collapseFn, { once: true });
  return (collapseButton)
}

//------------------------------------------------------------------------
function buildHighlightSwimlaneButton(swimlaneId, swimlaneName) {
  //let projectId = this.project.id
  let action = "highlight"
  if (document.getElementById('swimlaneFilter').value === swimlaneName) {
    action = "lowlight"
  }
  //const action=Kontext.isSwimlaneHighligthted(swimlaneId) ? 'highlight':'lowlight'
  let highlightButton = createElement('button', {
    id: "highlightSwimlaneButton",
    innerHTML: action,
  })
  let highlightFn = function (ev) {
    //console.log("highlightButton event Listener fired collapse",Kontext.getCollapseSwimlanes())
    ev.stopPropagation();
    //Kontext.setCollapseSwimlanes( !Kontext.getCollapseSwimlanes())
    if (action === "highlight") {
      document.getElementById('swimlaneFilter').value = swimlaneName
    } else {
      document.getElementById('swimlaneFilter').value = '.*'
    }
    sendEvent("highlightSwimlane", { detail: swimlaneId })
  }
  //removeEventListener("click", addSwimlaneFn)
  highlightButton.addEventListener('click', highlightFn, { once: true });
  return (highlightButton)
}


//------------------------------------------------------------------------
function buildAddSwimlaneButton(projectId) {
  //let projectId = this.project.id
  const addSwimlaneButton = document.createElement('button')
  addSwimlaneButton.classList.add("add-item-btn")
  addSwimlaneButton.setAttribute("id", "addSwimlaneButton")
  addSwimlaneButton.setAttribute("title", "add swimlane")
  addSwimlaneButton.disabled = mustDisable(WRITE)
  addSwimlaneButton.setAttribute("data-project-id", projectId)
  addSwimlaneButton.innerHTML = "+\u25A4"
  let addSwimlaneFn = function (ev) {
    console.log("addSwimlaneButton event Listener fired")
    ev.stopPropagation();
    const swimlane = new SwimlaneDialog('swimlane')
    swimlane.create({ projectId: projectId });
  }
  //removeEventListener("click", addSwimlaneFn)
  addSwimlaneButton.addEventListener('click', addSwimlaneFn, { once: true });
  return (addSwimlaneButton)
}


//------------------------------------------------------------------------
function buildAddColumnButton(projectId) {
  //let projectId = this.project.id
  const addColumnButton = document.createElement('button')
  addColumnButton.classList.add("add-item-btn")
  addColumnButton.setAttribute("id", "addColumnButton")
  addColumnButton.setAttribute("title", "add column")
  addColumnButton.disabled = mustDisable(WRITE)
  addColumnButton.setAttribute("data-project-id", projectId)
  addColumnButton.innerHTML = "+\u25A5"
  let addColumnFn = function (ev) {
    console.log("addColumnButton event Listener fired")
    ev.stopPropagation();
    const column = new ColumnDialog('column')
    column.create({ projectId: projectId });
  }
  //removeEventListener("click", addColumnFn)
  addColumnButton.addEventListener('click', addColumnFn, { once: true });
  return (addColumnButton)
}

//------------------------------------------------------------------------
function buildAddTaskButton(swimlaneId, columnId) {
  const addTaskButton = document.createElement('button')
  addTaskButton.classList.add("add-item-btn")
  addTaskButton.setAttribute("id", `addTaskButton_${swimlaneId}_${columnId}`)
  addTaskButton.setAttribute("title", `add task`)
  addTaskButton.disabled = mustDisable(WRITE)
  addTaskButton.setAttribute("data-swimlane-id", swimlaneId)
  addTaskButton.setAttribute("data-column-id", columnId)
  //addTaskButton.innerHTML = "+\u{1F3CB}"
  addTaskButton.innerHTML = "+\u{1F0F5}"
  let addTaskFn = function (ev) {
    console.log("addTaskButton event Listener fired <swimlane>", swimlaneId, "<column>", columnId)
    ev.stopPropagation();
    const task = new TaskDialog('task')
    task.create({ swimlaneId: swimlaneId, columnId: columnId });
    Kontext.setCollapseSwimlane(swimlaneId, false)
  }
  addTaskButton.addEventListener('click', addTaskFn, { once: true });
  return (addTaskButton)
}

//------------------------------------------------------------------------
function buildAddProjectButton(workspaceId) {
  const addProjectButton = document.createElement('button')
  addProjectButton.classList.add("add-item-btn")
  //addProjectButton.setAttribute("id", `addProjectButton_${workspaceId}`)
  addProjectButton.setAttribute("id", `addProjectButton`)
  addProjectButton.setAttribute("title", `add project`)
  addProjectButton.disabled = mustDisable(REFERENCE, "workspace")
  addProjectButton.setAttribute("data-workspace-id", workspaceId)
  //addTaskButton.innerHTML = "+\u{1F3CB}"
  addProjectButton.innerHTML = "+P"
  let addProjectFn = function (ev) {
    console.log("addProjectButton event Listener fired <workspaceId>", workspaceId)
    ev.stopPropagation();
    const project = new ProjectDialog('project')
    project.create({ workspaceId: workspaceId });
  }
  addProjectButton.addEventListener('click', addProjectFn, { once: true });
  return (addProjectButton)
}


//------------------------------------------------------------------------
function buildAddRightsButton(boxId, addRightsFn, once = false) {
  console.log("buildAddRightsButton event Listener fired", "boxId", boxId)
  const addRightsButton = document.createElement('button')
  addRightsButton.setAttribute("id", boxId)
  addRightsButton.innerHTML = "+R"
  addRightsButton.addEventListener('click', addRightsFn, { once: once });
  return (addRightsButton)
}

//------------------------------------------------------------------------
function buildAddWorkspaceButton() {
  const addWorkspaceButton = document.createElement('button')
  addWorkspaceButton.classList.add("add-item-btn")
  addWorkspaceButton.setAttribute("id", `addWorkspaceButton`)
  addWorkspaceButton.setAttribute("title", `add workspace`)
  addWorkspaceButton.disabled = !isAdmin()
  //console.log("addWorkspaceButton isAdmin",isAdmin())
  //addTaskButton.innerHTML = "+\u{1F3CB}"
  addWorkspaceButton.innerHTML = "+W"
  let addWorkspaceFn = function (ev) {
    console.log("addWorkspaceButton event Listener fired")
    ev.stopPropagation();
    const workspace = new WorkspaceDialog('workspace')
    workspace.create({});
  }
  addWorkspaceButton.addEventListener('click', addWorkspaceFn, { once: true });
  return (addWorkspaceButton)
}
//------------------------------------------------------------------------
function buildAddDummyButton(parms = { inner: "?", alert: "Message" }) {
  const addDummyButton = document.createElement('button')
  addDummyButton.classList.add("add-item-btn")
  addDummyButton.setAttribute("id", `addDummyButton`)
  //addTaskButton.innerHTML = "+\u{1F3CB}"
  addDummyButton.innerHTML = parms?.inner || "inner"
  let addDummyFn = function (ev) {
    console.log("addDummyButton event Listener fired")
    ev.stopPropagation();
    alert(parms?.message || "message")
  }
  addDummyButton.addEventListener('click', addDummyFn, { once: false });
  return (addDummyButton)
}

//------------------------------------------------------------------------
function buildDeleteEntityButton(entity, disabled, callback = null) {
  const deleteEntityButton = createElement('button', {
    classes: ["del-item-btn"],
    id: `delete-${entity.getKind()}-${entity.getId()}`,
    title: `delete ${entity.getKind()}`,
    innerHTML: "X",
    onclick: [
      async function (ev) {
        console.log(`delete-${entity.getKind()} event Listener fired, will ask confirm`)
        ev.stopPropagation();
        let doIt = confirm(`Confirm ${entity.getKind()} #${entity.getId()} ${entity.getName()} delete`)
        if (doIt) {
          console.log(`delete-${entity.getKind()} event Listener confirmed`)
          if (callback) {
            let deleted = await callback(doIt)
            console.log(`delete-${entity.getKind()} callback called`, deleted)
            sendEvent(`${entity.getKind()}Deleted`, { deleted: deleted })
          } else {
            entity.delete()
              .then(() => {
                console.log(`${entity.getKind()} deleted then`)
                sendEvent(`${entity.getKind()}Deleted`, { deleted: true })
              })
              .catch(() => {
                console.log(`${entity.getKind()} delete error `)
                sendEvent(`${entity.getKind()}Deleted`, { deleted: false })
              })
              .finally(() => {
                //sendEvent(`${entity.getKind()}Deleted`, {}))
              })
            console.log(`${entity.getKind()} deleted over`)
          }
        } else {
          //sendEvent(`${entity.getKind()}Deleted`, {})
          console.log(`delete-${entity.getKind()} event Listener cancelled`)
          sendEvent(`${entity.getKind()}Deleted`, { deleted: false })
        }
      },
      { once: true }]
  })
  //deleteTaskButton.addEventListener('click', deleteTaskFn, { once: false });
  if (disabled) {
    deleteEntityButton.setAttribute("disabled", true)
  }
  return (deleteEntityButton)
}

//------------------------------------------------------------------------
function buildOpenCloseButton(entity, disabled, callback) {
  let openCloseFn = function (ev) {
    console.log("openCloseButton event Listener fired")
    ev.stopPropagation();
    let doIt = false
    if (entity.getOpen() > 0) {
      if (confirm(`Close ${entity.kind} ${entity.getName()} #${entity.getId()} ? `)) {
        entity.setOpen(0)
        doIt = true
      }
    } else {
      entity.setOpen(1)
      doIt = true
    }
    callback(doIt)
  }
  const openCloseButton = createElement('button', {
    textContent: `${getOpenCloseSymbol(entity.getOpen())}`,
    classes: [`${getOpenCloseClass(entity.getOpen())}`],
    onclick: [openCloseFn, { once: true }]
  })
  if (disabled) {
    openCloseButton.setAttribute("disabled", true)
  }
  return (openCloseButton)
}

//------------------------------------------------------------------------
function buildAddNoteButton(taskId, taskEntity) {
  const addNoteButton = document.createElement('button')
  addNoteButton.classList.add("kanban-notepin-btn")
  addNoteButton.setAttribute("id", `addNoteButton_${taskId}`)
  addNoteButton.setAttribute("title", `note`)
  addNoteButton.disabled = mustDisable(WRITE)
  //addTaskButton.innerHTML = "+\u{1F3CB}"
  addNoteButton.innerHTML = "\u{1F4CC}"
  let addNoteFn = async function (ev) {
    console.log("addNoteButton event Listener fired")
    ev.stopPropagation();
    let note = prompt("Note for task ")
    if (note === null) {
      return
    }
    taskEntity.setData("note", note)
    await taskEntity.patch({ "note": note })
    sendEvent("taskModified", { id: taskId, item: { field: 'note', value: note } })
  }
  addNoteButton.addEventListener('click', addNoteFn, { once: false });
  return (addNoteButton)
}

//------------------------------------------------------------------------
function buildTasksCommentsButton(taskId, taskEntity) {
  const tasksCommentsButton = document.createElement('button')
  tasksCommentsButton.classList.add("kanban-addComment-btn")
  tasksCommentsButton.setAttribute("id", `tasksCommentsButton-${taskId}`)
  tasksCommentsButton.setAttribute("title", `add comment`)
  tasksCommentsButton.disabled = mustDisable(WRITE)
  //addTaskButton.innerHTML = "+\u{1F3CB}"
  tasksCommentsButton.innerHTML = "+\u{1F4DD}"
  let tasksCommentsFn = async function (ev) {
    console.log("tasksCommentsButton event Listener fired")
    ev.stopPropagation();
    let modal = new TasksCommentsModal(taskId)
  }
  tasksCommentsButton.addEventListener('click', tasksCommentsFn, { once: false });
  return (tasksCommentsButton)
}

//------------------------------------------------------------------------
function buildAddOpenCloseButton(id, value, callback) {
  const addOpenCloseButton = document.createElement('button')
  addOpenCloseButton.classList.add("add-item-btn")
  addOpenCloseButton.setAttribute("id", `addAddOpenCloseButton_${id}`)
  addOpenCloseButton.disabled = mustDisable(WRITE)
  value ? addOpenCloseButton.innerHTML = 'O/c' : addOpenCloseButton.innerHTML = 'o/C'
  let addOpenCloseFn = function (ev) {
    console.log("addOpenCloseButton event Listener fired")
    ev.stopPropagation();
    callback(!value)
  }
  addOpenCloseButton.addEventListener('click', addOpenCloseFn, { once: false });
  return (addOpenCloseButton)
}

//----------------------------------------------------------------
function buildTaskMassButton(name, func) {
  const button = document.createElement('button')
  button.innerText = name
  button.id = `${name}Button`
  button.disabled = mustDisable(WRITE)
  button.addEventListener('click', async () => {
    const checkedBoxes = document.querySelectorAll('.taskCheckbox:checked');
    const checkedIds = Array.from(checkedBoxes).map(checkbox => checkbox.id);
    let offsetModal
    if (name === 'dueShift') {
      offsetModal = new DateOffsetDialog('#offsetDialog');
      if (!await offsetModal.prompt()) return;
    }
    if (name === 'openClose') {
      if (!confirm("Really toggle " + checkedIds)) return;
    }
    if (name === 'delete') {
      if (!confirm("Really delete " + checkedIds)) return;
      if (!confirm("Really sure to delete " + checkedIds)) return;
    }
    for (let ref of checkedIds) {
      const taskId = Ref.getTaskIdFromRef(ref)
      let taskEntity = new Task()
      taskEntity.setId(taskId)
      await taskEntity.get()
      await func(taskEntity, { dueShift: { offsetModal: offsetModal } })
      await taskEntity.patch()
    }
    sendEvent("taskModified", {})
  }
  )
  return (button)
}

//----------------------------------------------------------------
function buildTaskMassActionButton(name, func) {
  const button = document.createElement('button')

  button.innerText = name
  button.id = `${name}Button`
  button.disabled = mustDisable(WRITE)
  button.addEventListener('click', async () => {
    const action = document.getElementById('taskMaskSelectBox').value
    //alert(action)
    const checkedBoxes = document.querySelectorAll('.taskCheckbox:checked');
    const checkedIds = Array.from(checkedBoxes).map(checkbox => checkbox.id);
    let offsetModal
    if (action === 'dueShift') {
      offsetModal = new DateOffsetDialog('#offsetDialog');
      if (!await offsetModal.prompt()) return;
    }
    let dueChanged
    if (action === 'dueChange') {
      //alert("changeModal")
      const datePicker = new DatePickerDialog();
      dueChanged = await datePicker.prompt()
      //alert("changeModal after",changeModal)
      if (!dueChanged) return;
    }
    if (action === 'openClose') {
      if (!confirm("Really toggle " + checkedIds)) return;
    }
    let note
    if (action === 'note') {
      note = prompt("Note : ")
      if (!note) return;
    }

    if (action === 'delete') {
      if (!confirm("Really delete " + checkedIds)) return;
      if (!confirm("Really sure to delete " + checkedIds)) return;
    }
    /*
    for (let ref of checkedIds) {
      const taskId = Ref.getTaskIdFromRef(ref)
      let taskEntity = new Task()
      taskEntity.setId(taskId)
      await taskEntity.get()
      await func[action](taskEntity, {
        dueShift: { offsetModal: offsetModal },
        dueChange: dueChanged,
        note : note
      })
      await taskEntity.patch()
    }
      */

    const results = await Promise.allSettled(
      checkedIds.map(async (ref) => {
        const taskId = Ref.getTaskIdFromRef(ref);
        const taskEntity = new Task();
        taskEntity.setId(taskId);

        await taskEntity.get();
        await func[action](taskEntity, {
          dueShift: { offsetModal },
          dueChange: dueChanged,
          note
        });
        await taskEntity.patch();
      })
    );

    // Optionnel : vérifier s'il y a eu des erreurs
    const errors = results.filter((r) => r.status === "rejected");
    if (errors.length > 0) {
      console.error(`${errors.length} tâche(s) en erreur`, errors);
    }


    sendEvent("taskModified", {})
  }
  )
  return (button)
}

export {
  buildAddColumnButton,
  buildAddSwimlaneButton,
  buildCollapseSwimlanesButton,
  buildHighlightSwimlaneButton,
  buildCollapseSwimlaneButton,
  buildAddTaskButton,
  buildDeleteEntityButton,
  buildAddProjectButton,
  buildAddRightsButton,
  buildAddWorkspaceButton,
  buildAddDummyButton,
  buildAddNoteButton,
  buildAddOpenCloseButton,
  buildTasksCommentsButton,
  buildOpenCloseButton,
  buildTaskMassButton,
  buildTaskMassActionButton
}
