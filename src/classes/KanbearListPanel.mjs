import { KanboardFilter } from "./KanboardFilter.mjs"
import { formatDuration, dateToString, getDurationFromNow, diffWithNow } from "../utils/dateAndTime.mjs";
import { Kontext } from "./Kontext.mjs";
import { Ref } from "./Ref.mjs"
import { getFiltersMap } from "../utils/filters.mjs";
import { Task } from "./Task.mjs"
import { Project } from "./Project.mjs"
import { getPastille, getOpenCloseSymbol, getOpenCloseParmBoolean } from "../utils/openClose.mjs";
import { SmartTable } from "./SmartTable.mjs";
import { createElement } from "../utils/createElement.mjs"
import { KanbanPanel } from "./KanbanPanel.mjs";
import { TasksCommentsModal } from "./TasksCommentsModal.mjs";
import { buildTasksCommentsLink } from "../utils/linkBuilder.mjs";
import { buildOpenCloseButton } from "../utils/buttonBuilder.mjs";
import { TaskDialog } from "./TaskDialog.mjs";
import { mustDisable } from "../utils/rights.mjs";
import { WRITE } from "./RightsDefs.mjs";
import { sendMessage } from "../utils/sendMessage.mjs";
import { sendEvent } from "../utils/sendEvent.mjs";
import { DateOffsetDialog } from "./DateOffsetDialog.mjs";

//import { buildWorkspaceLink } from "../utils/linkBuilder.mjs";

class KanbearListPanel {

  constructor(projects) {
    this.projects = projects
    this.htmlElement = 'results'
    this.kanboardFilter = new KanboardFilter(getFiltersMap())
    this.buttons = {}
    this.table = undefined
  }

  //------------------------------------------------------------------------
  // hint to have a kind of async construtor
  //----------------------------------------------------------
  static async builder() {
    console.log("KanbearListPanel.builder()")
    //if ( !Kontext.getWorkspaceId()) {
    //  throw new Error("No workspace selected")
    //}
    let parms = {}
    //const isOpen = document.getElementById("projectsOpenedCheckbox").checked;
    //const isClosed = document.getElementById("projectsClosedCheckbox").checked;
    //const openClosed = getOpenCloseParmBoolean('project', isOpen, isClosed)

    //if (!(openClosed === undefined)) {
    const filter = new KanboardFilter(getFiltersMap())
    const openClosed = filter.openCloseFilter('project')
    console.log("KanbearListPanel.builder() openClosed project", openClosed)
    if (!(openClosed === undefined)) {
      parms["is_open"] = openClosed
    }
    if (Kontext.getWorkspaceId() > 0) {
      parms = { workspace_id: Kontext.getWorkspaceId() }
    }

    console.log("KanbearListPanel.builder() <parms>", parms)
    const projects = await Project.getAll('projects', parms)
    Kontext.setPanelClass(KanbearListPanel)
    return new KanbearListPanel(projects)
  }

  //-----------------------------------------------------------------------------------------
  XgetObjectsFromRef(ref) {
    let [name, projectId, swimlaneId, taskId] = ref.split(':')
    console.log("KanbearListPanel getObjectsFromRef()", ref)
    console.log(this.projects[projectId].swimlanes[swimlaneId].tasks, " --- ", taskId)
    let columnId = this.projects[projectId].swimlanes[swimlaneId].tasks[taskId].column_id
    let project = this.projects[projectId]
    let task = this.projects[projectId].swimlanes[swimlaneId].tasks[taskId]
    let column = this.projects[projectId].columns[columnId]
    return ([name, project, column, task])
  }

  //-----------------------------------------------------------------------------------------
  async dueShiftTask(ref,parms) {
    console.log("KanbearListPanel dueShiftTask()", ref)
    //let [name, projectId, swimlaneId, taskId] = ref.split(':')
    //let columnId = this.projects[projectId].swimlanes[swimlaneId].tasks[taskId].column_id
    //let task = this.projects[projectId].swimlanes[swimlaneId].tasks[taskId]
    const taskId = Ref.getTaskIdFromRef(ref)
    let taskEntity = new Task()
    taskEntity.setId(taskId)
    await taskEntity.get()

    /*
    // 1. Créer l'objet Date (remplacer l'espace par 'T' assure la compatibilité sur tous les navigateurs)
    const d = taskEntity.fromDb.date_due ? new Date(taskEntity.fromDb.date_due.replace(' ', 'T')) : new Date();
    console.log("KanbearListPanel dueShiftTask() date_due",taskEntity.data," d", d)
    d.setDate(d.getDate() + 1);
    // 3. Reformater en "YYYY-MM-DD HH:MM:SS"
    const nextDay = new Date(d.getTime() - d.getTimezoneOffset() * 60000)
      .toISOString()
      .slice(0, 19)
      .replace('T', ' ');
    console.log("KanbearListPanel dueShiftTask() date_due",taskEntity," nextDay", nextDay)
    taskEntity.setData("date_due", nextDay)
*/
    //const offsetModal = new DateOffsetDialog('#offsetDialog');
    const offsetModal=parms.dueShift.offsetModal
    const newDate = await offsetModal.applyOffset(taskEntity.fromDb.date_due,);
    taskEntity.setData("date_due", newDate)
    await taskEntity.patch()
    //console.log(projects[projectId].swimlanes)
    //console.log(projects[projectId].swimlanes[swimlaneId].tasks)
    //console.log(projects[projectId].swimlanes[swimlaneId].tasks[taskId])
    //console.log(" columnId ", columnId)
    //console.log(" columnId ", this.projects[projectId].columns[columnId])
    //console.log(" task id ", this.projects[projectId].columns[columnId].name)
  }

  //-----------------------------------------------------------------------------------------
  deleteTask(ref,parms) {
    console.log("KanbearListPanel deleteTask()", ref)
    let [projectId, swimlaneId, taskId] = ref.split(':')
  }

  //-----------------------------------------------------------------------------------------
  closeTask(ref,parms) {
    console.log("KanbearListPanel closeTask()", ref)
    let [projectId, swimlaneId, taskId] = ref.split(':')
  }

  //----------------------------------------------------------------
  createButton(name, func) {
    const button = document.createElement('button')
    button.innerText = name
    button.id = `${name}Button`
    button.addEventListener('click', async () => {
      const checkedBoxes = document.querySelectorAll('.taskCheckbox:checked');
      const checkedIds = Array.from(checkedBoxes).map(checkbox => checkbox.id);
      //alert(checkedIds.join(','))
      //checkedIds.forEach((ref) => func(ref))
      let offsetModal
      if ( name === 'dueShift') {
        offsetModal = new DateOffsetDialog('#offsetDialog');
        if (!await offsetModal.prompt()) return;
      }
      for (let ref of checkedIds) {
        await func(ref,{dueShift : {offsetModal : offsetModal}})
      }
      sendEvent("taskModified", {})
    }
    )
    return (button)
  }

  //-----------------------------------------------------------------
  async render() {
    this.createButtons()
    await this.createTable()
    //console.log(this.table)
    let t = new SmartTable(this.table)
    const result = document.getElementById(this.htmlElement);
    //document.getElementById(this.htmlElement).innerHTML = `<h2>${this.project.name} filtered by ...</h2>`

    /*
    let resultTitle = document.createElement('h2')
    resultTitle.innerHTML = `Workspace ${Kontext.getWorkspaceId()??""} ${Kontext.getWorkspaceName()??"*"}`
    resultTitle.appendChild(this.kanboardFilter.toHtml())
*/
    let resultTitle = createElement('span', {
      innerHTML: `Workspace ${Kontext.getWorkspaceId() ?? ""} ${Kontext.getWorkspaceName() ?? "*"} Filtered by `,
      children: [
        this.kanboardFilter.toHtml()
      ]
    })


    const elementHeader = `${this.htmlElement}Header`
    document.getElementById(this.htmlElement).replaceChildren()
    document.getElementById(elementHeader).replaceChildren(resultTitle)
    //  document.body.appendChild(dueShiftButton)
    //result.replaceChildren(this.buttons['dueShift'])
    result.appendChild(this.buttons['dueShift'])
    result.appendChild(this.buttons['close'])
    result.appendChild(this.buttons['delete'])
    result.appendChild(this.table)

    //this.setPopup()
  }

  //-----------------------------------------------------------------
  createButtons() {
    this.buttons['dueShift'] = this.createButton('dueShift', this.dueShiftTask.bind(this))
    this.buttons['close'] = this.createButton('close', this.closeTask.bind(this))
    this.buttons['delete'] = this.createButton('delete', this.deleteTask.bind(this))
  }

  //---------------------------------------------------------------------------------------
  async getJsonBulkData(projectId) {
    let jsonBulkData = await Kontext.loadKanbearJsonBulkData({ useKontext: false, projectId: projectId })
    return (jsonBulkData)
  }

  //------------------------------------------------------------------------------------
  td(p) {
    return (createElement('td', {
      innerHTML: p
    }))
  }

  //------------------------------------------------------------------------------------
  tdElement(element = {}) {
    return (createElement('td', element))
  }

  //-----------------------------------------------------------------------------------
  getRow(project, swimlane, task) {
    let taskEntity = new Task(task)
    const row = document.createElement('tr');
    const duration = formatDuration((Date.now() / 1000 - task.date_moved))
    const checkBoxId = Ref.getRef('checkbox', project.id, swimlane.id, task.id)
    const commentLinkId = Ref.getRef('commentLink', project.id, swimlane.id, task.id)

    //------- SELECT BOX
    row.appendChild(this.tdElement({
      children: [createElement("input", {
        type: "checkbox",
        id: checkBoxId,
        classes: ['taskCheckbox']
      })]
    }))

    //------- WORKSPACE
    row.appendChild(this.td(`${getPastille(project.workspace.is_open)} ${project.workspace.name}`))

    //------- PROJECT 
    const kanban = createElement('a', {
      href: "#",
      textContent: project.name,
      'onclick': async () => {
        Kontext.setProject(project.id)
        const k = await KanbanPanel.builder()
        k.render()
      }
    });
    row.appendChild(this.tdElement({
      children: [
        createElement('span', {
          textContent: `${getPastille(project.is_open)}`
        }),
        kanban]
    }))

    //------- SWIMLANE 
    row.appendChild(this.td(`${getPastille(swimlane.is_open)} ${swimlane.name}`))

    //------- COLUMN 
    row.appendChild(this.tdElement({
      style: `background-color:${project.columns[task.column_id].color}`,
      textContent: `${project.columns[task.column_id].name}`
    }))

    //------- TASK 
    const taskDialog = createElement('a', {
      href: "#",
      textContent: task.name,
      'onclick': async () => {
        let dialog = new TaskDialog()
        dialog.modify({ taskId: task.id })
      }
    });
    const ocButton = buildOpenCloseButton(taskEntity, mustDisable(WRITE), (doIt) => {
      if (doIt) {
        taskEntity.patch({ is_open: taskEntity.getOpen() })
          .then(() => { })
          .catch(() => { })
          .finally(() => { sendMessage(`task ${task.name} Modified`) })
      } //else {
      // Event will be sent twice, to be fixed  !!!!
      // Must be sent even if cancel to reset once on the listener
      sendEvent(`taskModified`, { entity: taskEntity })
    })
    row.appendChild(this.tdElement({
      style: `background-color:${taskEntity.getTaskDisplayColor(project.columns[task.column_id])}`,
      children: [
        //createElement('span', {
        //textContent: `${getPastille(task.is_open)} ${task.name}`
        //  textContent: `${getPastille(task.is_open)}`
        //}),
        ocButton,
        taskDialog]
    }))

    //------- NOTE
    row.appendChild(this.td(`${task?.note ?? ""}`))

    //------- COMMENTS
    row.appendChild(this.tdElement({
      children: [createElement("button", {
        id: commentLinkId,
        classes: ["comment-btn"],
        innerHTML: "+📝",
        onclick: () => {
          new TasksCommentsModal(task.id)
        }
      })]
    }))

    //------- CHANGED
    //row.appendChild(this.td(`${dateToString(task.date_moved)}`))

    //------- MODIFIED
    let diffModified = diffWithNow(task.date_modified)
    row.appendChild(this.tdElement({
      classes: ["tooltip", "dhm"],
      "data-tip": task.date_modified,
      innerHTML: diffModified?.formatted
    })
    )

    //row.appendChild(this.td(`${getDurationFromNow(task.date_moved, true)}`))
    //row.appendChild(this.td(`${dateToString(task.date_due)}`))
    //------- DUE
    let diffDue = diffWithNow(task.date_due)
    if (diffDue) {
      let klass = ""
      if (diffDue.diffMs > 0) {
        klass = "taskLate"
      } else if (-diffDue.diffMs / 1000 < 86400) {
        klass = "taskLateWarn"
      }
      const formatted = diffDue.formatted
      row.appendChild(this.tdElement({
        classes: [klass],
        children: [
          createElement("span", {
            //textContent: `${task.date_due.substring(0,13)}h ${diff.diffMs}`
            textContent: `${task.date_due.substring(0, 13)}h`
          }),
          createElement("br", {}),
          createElement("span", {
            textContent: `(${formatted})`
          })
        ]
      })
      )
      //`${task.date_due}${formatted}`))
    } else {
      row.appendChild(this.td(task.date_due))
    }
    //row.appendChild(this.td(`${getDurationFromNow(task.date_due, true) ?? ''}`))

    //------- ASSIGNEE
    row.appendChild(this.td(`${project.assignees[task.assignee_id]?.name || ""}`))
    return (row)
  }

  //-----------------------------------------------------------------
  async createTable() {
    this.table = document.createElement('table')
    const thead = document.createElement('thead')
    const hrow = document.createElement('tr')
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
      `
    thead.appendChild(hrow)
    this.table.appendChild(thead)
    const tbody = document.createElement('tbody')

    console.log("KanbearListPanel.createTable() <projects>", this.projects)
    //Object.entries(this.projects).forEach(([projectId, project]) => {

    //  const isOpenWorkspace = document.getElementById("workspacesOpenedCheckbox").checked;
    // const isClosedWorkspace = document.getElementById("workspacesClosedCheckbox").checked
    // const openClosedWorkspace = getOpenCloseParmBoolean('workspace', isOpenWorkspace, isClosedWorkspace)
    const openClosedWorkspace = this.kanboardFilter.openCloseFilter('workspace')


    for (let p of this.projects) {
      let projectM
      // maybe an existing project does not meet criterias (ex : open swimlane)
      try {
        projectM = await this.getJsonBulkData(p.id)
      } catch (error) {
        //alert(error)
        continue
      }
      console.log("KanbearListPanel.createTable() <projectM>", projectM)
      if (!projectM[p.id]) { continue }
      const project = projectM[p.id]
      console.log("KanbearListPanel.createTable() <project>", project)
      if (!this.kanboardFilter.keepProject(project.name)) { continue }
      if (!this.kanboardFilter.keepWorkspace(project.workspace.name)) { continue }
      if (!(openClosedWorkspace === undefined)) {
        //console.log("openClosed",openClosed,project.workspace.is_open)
        if (!((project.workspace.is_open === 1) === openClosedWorkspace)) {
          continue
        }
      }

      Object.entries(project.swimlanes).forEach(([sKey, swimlane]) => {
        if (!this.kanboardFilter.keepSwimlane(swimlane.name)) { return }
        Object.entries(swimlane.tasks).forEach(([tKey, task]) => {
          if (!this.kanboardFilter.keepTask(task.name)) { return }
          if (task.assignee_id) {
            if (!this.kanboardFilter.keepAssignee(project.assignees[task.assignee_id].name)) { return }
          } else {
            if (!this.kanboardFilter.keepAssignee("")) { return }
          }
          if (!this.kanboardFilter.keepColumn(project.columns[task.column_id].name)) { return }
          tbody.appendChild(this.getRow(project, swimlane, task));
        })
      });
      //this.table.appendChild(tbody)
    };
    this.table.appendChild(tbody)
  }

}
export { KanbearListPanel }
