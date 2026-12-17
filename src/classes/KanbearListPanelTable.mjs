import { diffWithNow } from "../utils/dateAndTime.mjs";
import { Kontext } from "./Kontext.mjs";
import { Ref } from "./Ref.mjs";
import { Task } from "./Task.mjs";
import { getPastille } from "../utils/openClose.mjs";
import { createElement } from "../utils/createElement.mjs";
import { KanbanPanel } from "./KanbanPanel.mjs";
import { TasksCommentsModal } from "./TasksCommentsModal.mjs";
import { buildOpenCloseButton } from "../utils/buttonBuilder.mjs";
import { TaskDialog } from "./TaskDialog.mjs";
import { mustDisable } from "../utils/rights.mjs";
import { WRITE } from "./RightsDefs.mjs";
import { sendMessage } from "../utils/sendMessage.mjs";
import { sendEvent } from "../utils/sendEvent.mjs";

export class KanbearListPanelTable {
  constructor() {
    this.table = document.createElement('table');
    this.tbody = document.createElement('tbody');
    this._initHeader();
    this.table.appendChild(this.tbody);
    this.taskEntity = null;
  }

  //------------------------------------------------------------------------------------
  _initHeader() {
    const thead = document.createElement('thead');
    const hrow = document.createElement('tr');
    hrow.innerHTML = `
      
      <th>Workspace</th>
      <th>Project</th>
      <th>Swimlane</th>
      <th>Column</th>
      <th>Task</th>
      <th>Note</th>
      <th>Modified</th>
      <th>Due</th>
      <th>Assignee</th>
    `;
    thead.appendChild(hrow);
    this.table.appendChild(thead);
  }

  //------------------------------------------------------------------------------------
  td(p) {
    return createElement('td', {
      innerHTML: p
    });
  }

  //------------------------------------------------------------------------------------
  tdElement(element = {}) {
    return createElement('td', element);
  }

  //-----------------------------------------------------------------------------------
  getSelectBoxTd(project, swimlane, task) {
    const checkBoxId = Ref.getRef('checkbox', project.id, swimlane.id, task.id);
    return this.tdElement({
      children: [createElement("input", {
        type: "checkbox",
        id: checkBoxId,
        classes: ['taskCheckbox']
      })]
    });
  }

  //-----------------------------------------------------------------------------------
  getTaskSelectBox(project, swimlane, task) {
    const checkBoxId = Ref.getRef('checkbox', project.id, swimlane.id, task.id);
    return (createElement("input", {
      type: "checkbox",
      id: checkBoxId,
      classes: ['taskCheckbox']
    }))
  }

  //-----------------------------------------------------------------------------------
  getWorkspaceTd(project) {
    return this.tdElement({
      textContent: `${getPastille(project.workspace.is_open)} ${project.workspace.name}`,
      classes: ["tooltip"],
      "data-tip": `workspace #${project.workspace.id}\n ${project.workspace.description || ""}`,
    });
  }

  //-----------------------------------------------------------------------------------
  getProjectTd(project) {
    const kanban = createElement('a', {
      href: "#",
      textContent: project.name,
      classes: ["tooltip"],
      "data-tip": `project #${project.id}\n ${project.description || ""}`,
      onclick: async () => {
        Kontext.setProject(project.id);
        const k = await KanbanPanel.builder();
        k.render();
      }
    });

    return this.tdElement({
      children: [
        createElement('span', {
          textContent: `${getPastille(project.is_open)}`
        }),
        kanban
      ]
    });
  }

  //-----------------------------------------------------------------------------------
  getSwimlaneTd(swimlane) {
    return this.tdElement({
      textContent: `${getPastille(swimlane.is_open)} ${swimlane.name}`,
      classes: ["tooltip"],
      "data-tip": `swimlane #${swimlane.id}\n ${swimlane.description || ""}`,
    });
  }

  //-----------------------------------------------------------------------------------
  getColumnTd(project, task) {
    return this.tdElement({
      style: `background-color:${project.columns[task.column_id].color}`,
      textContent: `${project.columns[task.column_id].name}`,
      classes: ["tooltip"],
      "data-tip": `columns #${project.columns[task.column_id].id}\n ${project.columns[task.column_id].description || ""}`,
    });
  }

  //-----------------------------------------------------------------------------------
  getTaskTd(project, swimlane, task) {
    const taskEntity = new Task(task);
    const taskDialog = createElement('a', {
      href: "#",
      textContent: task.name,
      classes: ["tooltip"],
      "data-tip": `task #${task.id}\n ${task.description || ""}`,
      onclick: async () => {
        const dialog = new TaskDialog();
        dialog.modify({ taskId: task.id });
      }
    });

    const ocButton = buildOpenCloseButton(taskEntity, mustDisable(WRITE), (doIt) => {
      if (doIt) {
        taskEntity.patch({ is_open: taskEntity.getOpen() })
          .then(() => { })
          .catch(() => { })
          .finally(() => { sendMessage(`task ${task.name} Modified`); });
      }
      sendEvent(`taskModified`, { entity: taskEntity });
    });

    /*
    return (createElement('div', {
      classes :[ "taskCell"],
      children: [this.tdElement({
        style: `background-color:${taskEntity.getTaskDisplayColor(project.columns[task.column_id])}`,
        children: [
          ocButton,
          taskDialog,
          this.getTaskSelectBox(project, swimlane, task)
        ]
      })]
    }))
      */
    //const taskElement=createElement('div', {
      const taskElement= {
          classes: ["taskCell"],
          style: `background-color:${taskEntity.getTaskDisplayColor(project.columns[task.column_id])}`,
          children: [
            ocButton,
            taskDialog,
            this.getCommentsButton(project, swimlane, task),
            this.getTaskSelectBox(project, swimlane, task)
          ]
        }

    return (
      this.tdElement(taskElement)
      )
  }

  //----------------------------------------------------------------------------------
  getNoteTd(task) {
    return this.td(`\u{1F4CC} ${task?.note ?? ""}`);
  }

  //-----------------------------------------------------------------------------------
  getCommentsTd(project, swimlane, task) {
    const commentLinkId = Ref.getRef('commentLink', project.id, swimlane.id, task.id);
    return this.tdElement({
      children: [createElement("button", {
        id: commentLinkId,
        classes: ["comment-btn"],
        innerHTML: "+📝",
        onclick: () => {
          new TasksCommentsModal(task.id);
        }
      })]
    });
  }

  //-----------------------------------------------------------------------------------
  getCommentsButton(project, swimlane, task) {
    const commentLinkId = Ref.getRef('commentLink', project.id, swimlane.id, task.id);
    return(createElement("button", {
        id: commentLinkId,
        classes: ["comment-btn"],
        innerHTML: "+📝",
        onclick: () => {
          new TasksCommentsModal(task.id);
        }
      })
    );
  }

  //-----------------------------------------------------------------------------------
  getModifiedTd(task) {
    const diffModified = diffWithNow(task.date_modified);
    return this.tdElement({
      classes: ["tooltip", "dhm"],
      "data-tip": task.date_modified,
      innerHTML: diffModified?.formatted ?? ""
    });
  }

  //-----------------------------------------------------------------------------------
  getDueTd(task) {
    console.log("KanbearListPanelTable this.getDueTd()", task, this.taskEntity)
    const offset = document.getElementById("dueWarning").value
    const dueStatus = this.taskEntity.getDueStatus(offset)
    if (dueStatus.status === Task.NODUE) {
      return this.td("");
    }
    return this.tdElement(this.taskEntity.getDueElement({}));
  }

  //-----------------------------------------------------------------------------------
  getAssigneeTd(project, task) {
    const assigneeName = project?.assignees?.[task?.assignee_id]?.name ?? "";
    return this.td(`\u{c6c3} ${assigneeName}`);
  }

  //-----------------------------------------------------------------------------------
  getRow(project, swimlane, task) {
    const row = document.createElement('tr');
    row.appendChild(this.getWorkspaceTd(project));
    row.appendChild(this.getProjectTd(project));
    row.appendChild(this.getSwimlaneTd(swimlane));
    row.appendChild(this.getColumnTd(project, task));
    //row.appendChild(this.getSelectBoxTd(project, swimlane, task));
    row.appendChild(this.getTaskTd(project, swimlane, task));
    row.appendChild(this.getNoteTd(task));
    //row.appendChild(this.getCommentsTd(project, swimlane, task));
    row.appendChild(this.getModifiedTd(task));
    row.appendChild(this.getDueTd(task));
    row.appendChild(this.getAssigneeTd(project, task));

    return row;
  }

  //-----------------------------------------------------------------------------------
  addRow(project, swimlane, task) {
    this.taskEntity = new Task(task);
    const row = this.getRow(project, swimlane, task);
    this.tbody.appendChild(row);
    return row;
  }

  //-----------------------------------------------------------------------------------
  getElement() {
    return this.table;
  }
}
