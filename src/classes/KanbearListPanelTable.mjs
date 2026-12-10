import { formatDuration, diffWithNow } from "../utils/dateAndTime.mjs";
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
  }

  //------------------------------------------------------------------------------------
  _initHeader() {
    const thead = document.createElement('thead');
    const hrow = document.createElement('tr');
    hrow.innerHTML = `
      <th>SelTask</th>
      <th>Workspace</th>
      <th>Project</th>
      <th>Swimlane</th>
      <th>Column</th>
      <th>Task</th>
      <th>Note</th>
      <th>Comments</th>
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
  getRow(project, swimlane, task) {
    const taskEntity = new Task(task);
    const row = document.createElement('tr');

    //------- SELECT BOX
    const checkBoxId = Ref.getRef('checkbox', project.id, swimlane.id, task.id);
    row.appendChild(this.tdElement({
      children: [createElement("input", {
        type: "checkbox",
        id: checkBoxId,
        classes: ['taskCheckbox']
      })]
    }));

    //------- WORKSPACE
    row.appendChild(this.td(`${getPastille(project.workspace.is_open)} ${project.workspace.name}`));

    //------- PROJECT
    const kanban = createElement('a', {
      href: "#",
      textContent: project.name,
      onclick: async () => {
        Kontext.setProject(project.id);
        const k = await KanbanPanel.builder();
        k.render();
      }
    });
    row.appendChild(this.tdElement({
      children: [
        createElement('span', {
          textContent: `${getPastille(project.is_open)}`
        }),
        kanban
      ]
    }));

    //------- SWIMLANE
    row.appendChild(this.td(`${getPastille(swimlane.is_open)} ${swimlane.name}`));

    //------- COLUMN
    row.appendChild(this.tdElement({
      style: `background-color:${project.columns[task.column_id].color}`,
      textContent: `${project.columns[task.column_id].name}`
    }));

    //------- TASK
    const taskDialog = createElement('a', {
      href: "#",
      textContent: task.name,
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

    row.appendChild(this.tdElement({
      style: `background-color:${taskEntity.getTaskDisplayColor(project.columns[task.column_id])}`,
      children: [
        ocButton,
        taskDialog
      ]
    }));

    //------- NOTE
    row.appendChild(this.td(`\u{1F4CC} ${task?.note ?? ""}`));

    //------- COMMENTS
    const commentLinkId = Ref.getRef('commentLink', project.id, swimlane.id, task.id);
    row.appendChild(this.tdElement({
      children: [createElement("button", {
        id: commentLinkId,
        classes: ["comment-btn"],
        innerHTML: "+📝",
        onclick: () => {
          new TasksCommentsModal(task.id);
        }
      })]
    }));

    //------- MODIFIED
    const diffModified = diffWithNow(task.date_modified);
    row.appendChild(this.tdElement({
      classes: ["tooltip", "dhm"],
      "data-tip": task.date_modified,
      innerHTML: diffModified?.formatted ?? ""
    }));

    //------- DUE
    const diffDue = diffWithNow(task.date_due);
    if (diffDue) {
      let klass = "";
      let sign = "+";
      if (diffDue.diffMs > 0) {
        klass = "taskLate";
        sign = "-";
      } else if (-diffDue.diffMs / 1000 < 86400) {
        klass = "taskLateWarn";
      }
      const formatted = diffDue.formatted;
      row.appendChild(this.tdElement({
        classes: [klass],
        children: [
          createElement("span", {
            textContent: `${task.date_due.substring(0, 13)}h`
          }),
          createElement("br", {}),
          createElement("span", {
            textContent: `${sign}(${formatted})`
          })
        ]
      }));
    } else {
      row.appendChild(this.td(task.date_due ?? ""));
    }

    //------- ASSIGNEE
    const assigneeName = project?.assignees?.[task?.assignee_id]?.name ?? "";
    row.appendChild(this.td(assigneeName));

    return row;
  }

  //-----------------------------------------------------------------------------------
  /**
   * Construit et ajoute directement la ligne dans le tbody
   */
  addRow(project, swimlane, task) {
    const row = this.getRow(project, swimlane, task);
    this.tbody.appendChild(row);
    return row;
  }

  //-----------------------------------------------------------------------------------
  getElement() {
    return this.table;
  }
}
