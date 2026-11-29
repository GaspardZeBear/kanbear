import { KanboardFilter } from "./KanboardFilter.mjs"
import { Kontext } from "./Kontext.mjs"
import { Task } from "./Task.mjs"
import { Project } from "./Project.mjs"
import { ProjectManager } from "./ProjectManager.mjs"
import { ProjectDialog } from "./ProjectDialog.mjs"
import { SwimlaneDialog } from "./SwimlaneDialog.mjs"
import { WorkspaceDialog } from "./WorkspaceDialog.mjs"
import { ColumnDialog } from "./ColumnDialog.mjs"
import { Columns } from "./Columns.mjs"
import { TaskDialog } from "./TaskDialog.mjs"
import { buildProjectLink, buildSwimlaneLink, buildColumnLink } from "../utils/linkBuilder.mjs"
import { getFiltersMap } from "../utils/filters.mjs"
import { Ref } from "./Ref.mjs"
import { buildAddColumnButton, buildCollapseSwimlanesButton, buildAddTaskButton, buildAddSwimlaneButton, buildDeleteEntityButton } from "../utils/buttonBuilder.mjs"
import { getOpenCloseSymbol } from "../utils/openClose.mjs"
import { KanbearEntityFactory } from "./KanbearEntityFactory.mjs"
import { sendEvent } from "../utils/sendEvent.mjs"
import { createElement, getIdentityDiv } from "../utils/createHtml.mjs"
import { Swimlane } from "./Swimlane.mjs"
import { Column } from "./Column.mjs"
import { mustDisable, REFERENCE, READ, WRITE, DELETE, ISADMIN } from "../utils/rights.mjs"
import { KanbearProjectCleanor } from "./KanbearProjectCleanor.mjs"

class KanbanPanel {
  //------------------------------------------------------------------------
  // Please, dont call it directly, use builder
  constructor() {
    //this.projects = Kontext.getJsonBulkData()
    console.log("KanbanPanel.constructor() projectId", Kontext.getCurrentProjectId())
    this.project = undefined
    if (Kontext.getCurrentProjectId()) {
      console.log("KanbanPanel.constructor() ", Kontext.getJsonBulkData())
      this.project = Kontext.getJsonBulkData()[Kontext.getCurrentProjectId()]
      this.projectEntity = new Project(this.project)
    }


    this.orderedColumnsList = this.buildOrderedList(
      this.project?.jsonColumnsOrder,
      this.project?.columns,
      "column"
    )
    this.orderedSwimlanesList = this.buildOrderedList(
      this.project?.jsonSwimlanesOrder,
      this.project?.swimlanes,
      "swimlane"
    )
    this.repairInconsistentOrders()
    this.htmlElement = 'results'
    this.kanboardFilter = new KanboardFilter(getFiltersMap())
    this.buttons = {}
    this.table = undefined
    this.kColumns = {}
    this.kSwimlanes = {}
  }

  //------------------------------------------------------------------------
  // hint to have a kind of async construtor
  //----------------------------------------------------------
  static async builder() {
    //console.log("KanbanPanel.builder() reload")
    await Kontext.loadKanbearJsonBulkData()
    //console.log("KanbanPanel.builder() reloaddone")
    Kontext.setPanelClass(KanbanPanel)
    return new KanbanPanel()
  }
  //-------------------------------------------------------------------------
  buildOrderedList(orderIds, entitiesMap, label) {
    if (!orderIds || !entitiesMap) return []
    const seen = new Set()
    const list = []
    for (const id of orderIds) {
      if (entitiesMap[id] && !seen.has(id)) {
        list.push(entitiesMap[id])
        seen.add(id)
      }
    }
    return list
  }

  //----------------------------------------------------------------------
  repairInconsistentOrders() {
    if (!this.project) return
    const columnIds = this.orderedColumnsList.map(c => c.id)
    if (this.project.jsonColumnsOrder.length !== columnIds.length) {
      console.warn("KanbanPanel: ordre de colonnes incohérent, correction",
        this.project.jsonColumnsOrder, "->", columnIds)
      new Project(this.project).resetColumnsOrder(columnIds)
    }
    const swimlaneIds = this.orderedSwimlanesList.map(s => s.id)
    if (this.project.jsonSwimlanesOrder.length !== swimlaneIds.length) {
      console.warn("KanbanPanel: ordre de swimlanes incohérent, correction",
        this.project.jsonSwimlanesOrder, "->", swimlaneIds)
      new Project(this.project).resetSwimlanesOrder(swimlaneIds)
    }
  }

  //------------------------------------------------------------------------
  async render() {
    console.log("KanbanPanel.render() <project>", this.project)
    let [displayable, cause] = new ProjectManager(this.project).isDisplayable()
    if (!displayable) {
      document.getElementById(this.htmlElement).innerHTML = `Project not displayable ${cause}`
      return
    }
    document.getElementById(`${this.htmlElement}Header`).replaceChildren(this.buildTitleLine())
    document.getElementById(this.htmlElement).replaceChildren()
    this.buildKanbanDivsForProject(this.project)
    //this.buildkColumnsQuerySelectors(this.projects[0])
    this.setDropZonesForTasks(this.project.id)
    this.setDropZonesForColumnsHeaders(this.project.id)
    this.setDropZonesForSwimlanesHeaders(this.project.id)
    this.loadTasksForProject(this.project)
  }

  //-----------------------------------------------------------------------------
  buildTitleLine() {
    return createElement('div', {
      classes: ["kanban-item-topline"],
      children: [
        getIdentityDiv(this.projectEntity, new ProjectDialog()),
        buildAddSwimlaneButton(this.project.id),
        buildAddColumnButton(this.project.id),
        buildCollapseSwimlanesButton(this.project.id),
        createElement("span", { innerHTML: " filtered by..." }),
        buildDeleteEntityButton(this.projectEntity, mustDisable(DELETE), async () => {
          return new KanbearProjectCleanor().cleanup()
        })
      ]
    })
  }

  //-----------------------------------------------------------------------------
  getSwimlaneHeaderDiv(swimlaneEntity) {
    const dragId = Ref.getRef('drag', project.id, swimlaneEntity.getId(), "_", "_")

    return (createElement('div', {
      classes: ["kanban-item-topline", "kanban-swimlane-header"],
      "data-swimlane-id": swimlaneEntity.getId(),
      "draggable": true,
      "ondragstart": (ev) => {
        ev.dataTransfer.setData('dragId', dragId);
        ev.target.classList.add("dragging")
        ev.dataTransfer.effectAllowed = 'move';
      },
      "ondragend": (ev) => {
        ev.target.classList.remove("dragging")
      },
      children: [
        getIdentityDiv(swimlaneEntity, new SwimlaneDialog()),
        buildDeleteEntityButton(swimlaneEntity, mustDisable(DELETE), null)]
    }))
  }

  //-----------------------------------------------------------------------------
  getColumnHeaderCounterDiv(projectId, swimlaneId, columnId) {
    return (createElement('div', {
      classes: ["kanban-count"],
      id: `counter:${projectId}:${swimlaneId}:_:${columnId}`,
      textContent: "0"
    })
    )
  }

  //----------------------------------------------------------------------------------------
  buildKanbanDivsForProject(project) {
    console.log("buildKanbanDivsForProject", "this", this, "project", project)
    const kanbanDiv = createElement("div", {
      classes: ["kanban-board"],
      id: project.id,
      "data-projectid": project.id
    })

    console.log("KanbanPanel.buildKanbanDivsForProject() this.orderedSwimlanesList ", this.orderedSwimlanesList)
    console.log("KanbanPanel.buildKanbanDivsForProject() project.swimlanes ", project.swimlanes)

    this.orderedSwimlanesList.forEach(swimlane => {
      if (!this.kanboardFilter.keepSwimlane(swimlane.name)) return
      kanbanDiv.appendChild(this.buildSwimlaneDiv(project, swimlane))
    })
    /*
    this.orderedSwimlanesList.forEach((swimlane) => {
      let swimlaneEntity = new Swimlane(swimlane)
      if (!this.kanboardFilter.keepSwimlane(swimlane.name)) { return }
      const kSwimlaneDiv = createElement('div', {
        classes: ["kanban-swimlane"],
        "data-swimlane-id": swimlane.id,
        children: [this.getSwimlaneHeaderDiv(swimlaneEntity)
        ]
      })

      // create columns for this swimlane
      const kSwimlaneColumnsDiv = createElement('div', {
        classes: ["swimlane-columns"]
      })

      //Object.entries(project.columns).forEach(([tKey, col]) => {
      this.orderedColumnsList.forEach(col => {
        console.log("KanbanPanelbuildKanbanDivsForProject() ", "col", col)
        let columnEntity = new Column(col)
        const kColumnDiv = createElement('div', {
          classes: ["kanban-column"],
          "data-column-id": col.id,
          "data-swimlane-id": swimlane.id,
          "style": `background-color:${col.color}`
        })

        // create kanban-column-header
        const dragId = Ref.getRef('drag', project.id, swimlane.id, "_", col.id)

        console.log("KanbanPanel buildKanbanDivsForProject() columnEntity", columnEntity)
        const kColumnHeaderDiv = createElement('div', {
          classes: ["kanban-column-header", "kanban-item-topline"],
          "data-swimlane-id": swimlane.id,
          "draggable": true,
          "data-column-id": col.id,
          "ondragstart": (ev) => {
            ev.dataTransfer.setData('dragId', dragId);
            ev.target.classList.add("dragging")
            ev.dataTransfer.effectAllowed = 'move';
          },
          "ondragend": (ev) => {
            ev.target.classList.remove("dragging")
          },
          children: [
            getIdentityDiv(columnEntity, new ColumnDialog()),
            this.getColumnHeaderCounterDiv(project.id, swimlane.id, col.id),
            buildAddTaskButton(swimlane.id, col.id),
            buildDeleteEntityButton(columnEntity, mustDisable(DELETE), null)
          ]
        })

        // create kanban-items
        const kColumnItemsDiv = createElement('div', {
          classes: ["kanban-items"],
          "data-column-id": col.id,
          "data-swimlane-id": swimlane.id
        })

        kColumnDiv.appendChild(kColumnHeaderDiv)
        kColumnDiv.appendChild(kColumnItemsDiv)
        kSwimlaneColumnsDiv.appendChild(kColumnDiv)
        kSwimlaneDiv.appendChild(kSwimlaneColumnsDiv)

      })
      kanbanDiv.appendChild(kSwimlaneDiv)
      //console.log(this.kColumns)
    })
      */
    document.getElementById(this.htmlElement).appendChild(kanbanDiv)
  };

  //-------------------------------------------------------------------------
  buildSwimlaneDiv(project, swimlane) {
    const swimlaneEntity = new Swimlane(swimlane)
    const columnsDiv = createElement('div', { classes: ["swimlane-columns"] })

    this.orderedColumnsList.forEach(col =>
      columnsDiv.appendChild(this.buildColumnDiv(project, swimlane, col))
    )

    return createElement('div', {
      classes: ["kanban-swimlane"],
      "data-swimlane-id": swimlane.id,
      children: [
        this.getSwimlaneHeaderDiv(swimlaneEntity),
        columnsDiv
      ]
    })
  }

  //--------------------------------------------------------------------------

  buildColumnDiv(project, swimlane, col) {
    const columnEntity = new Column(col)
    const dragId = Ref.getRef('drag', project.id, swimlane.id, "_", col.id)

    const kColumnDiv = createElement('div', {
      classes: ["kanban-column"],
      "data-column-id": col.id,
      "data-swimlane-id": swimlane.id,
      "style": `background-color:${col.color}`
    })

    const headerDiv = this.makeDraggableHeader({
      classes: ["kanban-column-header", "kanban-item-topline"],
      dataAttributes: {
        "data-column-id": col.id,
        "data-swimlane-id": swimlane.id
      },
      dragId,
      children: [
        getIdentityDiv(columnEntity, new ColumnDialog()),
        this.getColumnHeaderCounterDiv(project.id, swimlane.id, col.id),
        buildAddTaskButton(swimlane.id, col.id),
        buildDeleteEntityButton(columnEntity, mustDisable(DELETE), null)
      ]
    })

    const itemsDiv = createElement('div', {
      classes: ["kanban-items"],
      "data-column-id": col.id,
      "data-swimlane-id": swimlane.id
    })

    kColumnDiv.appendChild(headerDiv)
    kColumnDiv.appendChild(itemsDiv)
    return kColumnDiv
  }

/**
   * Header draggable générique (swimlane ou colonne).
   */
  makeDraggableHeader({ classes, dataAttributes, dragId, children }) {
    return createElement('div', {
      classes,
      "draggable": true,
      "ondragstart": (ev) => {
        ev.dataTransfer.setData('dragId', dragId)
        ev.target.classList.add("dragging")
        ev.dataTransfer.effectAllowed = 'move'
      },
      "ondragend": (ev) => ev.target.classList.remove("dragging"),
      ...dataAttributes,
      children
    })
  }
  
  //----------------------------------------------------------------------------------------
  setDropZonesForTasks(project) {
    //console.log("setDropZones")
    this.kColumns[project.id] = {}
    const qs = `.kanban-items`
    //console.log("qs", qs)
    const zones = document.querySelectorAll(qs)
    //console.log(zones)
    zones.forEach((zone) => {
      //console.log("listener", zone)
      project = this.project
      zone.addEventListener('dragover', (ev) => {
        //console.log("dragover", zone)
        ev.preventDefault()
        zone.classList.add("drag-over")
      })
      zone.addEventListener('dragleave', (ev) => {
        zone.classList.remove("drag-over")
      })
      zone.addEventListener('drop', (ev) => {
        console.log("Drop starting for zone ", zone)
        ev.preventDefault()
        zone.classList.remove("drag-over")
        const data = ev.dataTransfer.getData("dragId");
        console.log("Drop zone ", zone, " data ", data)
        let taskElement = document.getElementById(data)

        //remove old taskElment
        //taskElement.parentElement.removeChild(taskElement)

        //---------------------------------------------------------------------------
        // Todo 
        // - update task in Kontext  
        // - save task to database
        // Beware : swimlane may change, update id too in db and in task div Id !!!!!!!!!!!!!!!
        // - update taskElement dragId :  update dragstart eventListener (remove/add) 
        // - update the DOM
        //------------------------------------------------------------------------------------

        let ref = taskElement.getAttribute("id")
        let [name, pId, sId, tId, cId] = Ref.getIdsFromRef(ref)
        let [name1, project, swimlane, taskO, column] = Ref.getObjectsFromRef(ref)

        const task = new Task(taskO)
        task.setRef(ref)

        let kanbanColumn = ev.target.closest(".kanban-column")
        let targetSwimlaneId = kanbanColumn.getAttribute("data-swimlane-id")
        let targetColumnId = kanbanColumn.getAttribute("data-column-id")
        // get a new ref with new swimlaneId and new columnId
        let newRef = Ref.getRef(name, pId, targetSwimlaneId, tId, targetColumnId)

        // update task in context
        task.setColumn(targetColumnId)
        task.setSwimlane(swimlane.id, targetSwimlaneId)
        task.setRef(newRef)
        task.setData("column_id", targetColumnId)
        task.setData("swimlane_id", targetSwimlaneId)
        task.patch()
        const taskElementNew = task.createKanbanTaskElement()

        // update the DOM
        // If drop over column (ex :empty column, appendChild)
        // Drop over another taskElement : must insert before it (choice, seems most convenient)

        let itemsDiv = ev.target.closest(".kanban-items")
        if (ev.target === itemsDiv) {
          itemsDiv.appendChild(taskElementNew)
        } else {
          itemsDiv.insertBefore(taskElementNew, ev.target)
        }
        taskElement.parentElement.removeChild(taskElement)
        this.updateCounter(cId, sId)
        this.updateCounter(targetColumnId, targetSwimlaneId)
      })

    })
    document.querySelectorAll('.kanban-item-header button, .kanban-item-name, .kanban-item-description').forEach(el => {
      el.addEventListener('dragstart', function (e) {
        e.preventDefault();
        e.stopPropagation();
        return false;
      });
    });
  };


  //----------------------------------------------------------------------------------------
  setDropZonesForColumnsHeaders(project) {
    //console.log("setDropZones")
    this.kColumns[project.id] = {}
    const ch = `.kanban-column-header`
    //console.log("ch", ch)
    const zones = document.querySelectorAll(ch)
    //console.log(zones)
    zones.forEach((zone) => {
      //console.log("listener", zone)
      project = this.project
      zone.addEventListener('dragover', (ev) => {
        //console.log("dragover starting for column ", zone)
        //console.log("dragover", zone)
        ev.preventDefault()
        zone.classList.add("drag-over")
      })
      zone.addEventListener('dragleave', (ev) => {
        zone.classList.remove("drag-over")
      })
      zone.addEventListener('drop', async (ev) => {
        console.log("Drop starting for column ", zone)
        ev.preventDefault()
        zone.classList.remove("drag-over")
        const data = ev.dataTransfer.getData("dragId");
        const target = ev.target
        console.log("Drop data", data)
        let columnId = Ref.getColumnIdFromRef(data)

        //let columnId = target.getAttribute("data-column-id")
        let dropColumnDiv = ev.target.closest(".kanban-column")
        let dropColumnId = dropColumnDiv.getAttribute("data-column-id")

        let projectEntity = await KanbearEntityFactory.generate('project')
        projectEntity.setId(project.id)
        const project0 = await projectEntity.get('project', {})
        console.log("KanbanPanel.drag", project0, projectEntity)
        await projectEntity.dragColumn(project0.columns_order, parseInt(columnId), parseInt(dropColumnId))
        sendEvent(`columnDragged`, { columnId: columnId })
        //await new Columns({columnsList:this.orderedColumnsList}).drag(columnId,dropColumnId)
      })
    })

  };

  //----------------------------------------------------------------------------------------
  setDropZonesForSwimlanesHeaders(project) {
    //console.log("setDropZones")
    this.kSwimlanes[project.id] = {}
    const ch = `.kanban-swimlane-header`
    //console.log("ch", ch)
    const zones = document.querySelectorAll(ch)
    //console.log(zones)
    zones.forEach((zone) => {
      //console.log("listener", zone)
      project = this.project
      zone.addEventListener('dragover', (ev) => {
        //console.log("dragover starting for column ", zone)
        //console.log("dragover", zone)
        ev.preventDefault()
        zone.classList.add("drag-over")
      })
      zone.addEventListener('dragleave', (ev) => {
        zone.classList.remove("drag-over")
      })
      zone.addEventListener('drop', async (ev) => {
        console.log("Drop starting for column ", zone)
        ev.preventDefault()
        zone.classList.remove("drag-over")
        const data = ev.dataTransfer.getData("dragId");
        const target = ev.target
        console.log("Drop data", data)
        let swimlaneId = Ref.getSwimlaneIdFromRef(data)

        //let columnId = target.getAttribute("data-column-id")
        let dropSwimlaneDiv = ev.target.closest(".kanban-swimlane")
        let dropSwimlaneId = dropSwimlaneDiv.getAttribute("data-swimlane-id")

        let projectEntity = await KanbearEntityFactory.generate('project')
        projectEntity.setId(project.id)
        const project0 = await projectEntity.get('project', {})
        console.log("KanbanPanel.drag", project0, projectEntity)
        await projectEntity.dragSwimlane(project0.swimlanes_order, parseInt(swimlaneId), parseInt(dropSwimlaneId))
        sendEvent(`swimlaneDragged`, { swimlaneId: swimlaneId })
        //await new Columns({columnsList:this.orderedColumnsList}).drag(columnId,dropColumnId)
      })
    })

  };


  //------------------------------------------------------------------------
  // Searh if task in swimlane/column
  // status is column 
  //------------------------------------------------------------------------
  loadTasksForProject(project) {
    const kSwimlanes = document.querySelectorAll('.kanban-swimlane');
    kSwimlanes.forEach(kSwimlane => {
      const kSwimlaneId = kSwimlane.dataset.swimlaneId;
      const kColumns = kSwimlane.querySelectorAll('.kanban-column');

      kColumns.forEach(kColumn => {
        //console.log("dataset", kColumn.dataset)
        const columnId = kColumn.dataset.columnId;
        const container = kColumn.querySelector('.kanban-items');
        container.innerHTML = '';

        if (project.swimlanes[kSwimlaneId]) {
          Object.entries(project.swimlanes[kSwimlaneId].tasks).forEach(([tKey, task]) => {
            if (task.column_id == columnId) {
              if (!this.kanboardFilter.keepTask(task.name)) { return }
              const newTask = new Task(task)
              const taskDiv = newTask.createKanbanTaskElement()
              console.log("loadTasksForProject Kontext.getCollapseSwimlanes()", Kontext.getCollapseSwimlanes())
              if (Kontext.getCollapseSwimlanes()) {
                container.appendChild(taskDiv);
                //document.getElementById(project.id).addEventListener("taskModified", (ev) => {
                document.addEventListener("taskModified", (ev) => {
                  console.log("taskModified listener <ev>", ev)
                })
              }

              //Mettre à jour le compteur
              this.updateCounter(columnId, kSwimlaneId);
            }
          })
        }
      })
    }
    );
  }

  //---------------------------------------------------------------------------------------
  updateCounter(columnId, swimlaneId) {
    const column = document.querySelector(`.kanban-column[data-column-id="${columnId}"][data-swimlane-id="${swimlaneId}"]`);
    const countElement = column.querySelector('.kanban-count');
    const count = column.querySelectorAll('.kanban-item').length;
    countElement.textContent = count;
  }

}

export { KanbanPanel }