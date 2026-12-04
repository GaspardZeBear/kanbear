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
import { buildAddColumnButton, buildCollapseSwimlanesButton, buildHighlightSwimlaneButton, buildCollapseSwimlaneButton, buildAddTaskButton, buildAddSwimlaneButton, buildDeleteEntityButton } from "../utils/buttonBuilder.mjs"
import { getOpenCloseSymbol } from "../utils/openClose.mjs"
import { KanbearEntityFactory } from "./KanbearEntityFactory.mjs"
import { sendEvent } from "../utils/sendEvent.mjs"
import { getIdentityDiv } from "../utils/createHtml.mjs"
import { createElement } from "../utils/createElement.mjs"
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
  idsNotInOrdered(ordered, ids) {
    const orderedSet = new Set(ordered)
    const idsSet = new Set(ids)
    const diff = idsSet.difference(orderedSet)
    return (diff)
  }

  //----------------------------------------------------------------------
  repairInconsistentOrders() {
    // ids may have been filtered by back
    if (!this.project) return
    const columnsIds = Object.keys(this.project.columns).map(c => parseInt(c))
    console.warn("KanbanPanel: repairInconsistentOrders() columns", this.project.jsonColumnsOrder, " ", columnsIds)
    const badColumns = this.idsNotInOrdered(this.project.jsonColumnsOrder, columnsIds)
    if (badColumns.size > 0) {
      console.warn("KanbanPanel: repairInconsistentOrders() inconsistent columns order, reset", this.project.jsonColumnsOrder, "->", columnsIds)
      alert("Inconsistent column order, reset !")
      new Project(this.project).resetColumnsOrder(columnsIds)
    }
    //const swimlaneIds = this.orderedSwimlanesList.map(s => s.id)
    const swimlanesIds = Object.keys(this.project.swimlanes).map(s => parseInt(s))
    const badSwimlanes = this.idsNotInOrdered(this.project.jsonSwimlanesOrder, swimlanesIds)
    //console.warn("KanbanPanel: repairInconsistentOrders() swimlaneIds ",swimlanesIds)
    if (badSwimlanes.size > 0) {
      console.warn("KanbanPanel: repairInconsistentOrders() inconsistent, reset ", this.project.jsonSwimlanesOrder, "->", swimlanesIds)
      alert("Inconsistent swimlanes order, reset !")
      new Project(this.project).resetSwimlanesOrder(swimlanesIds)
    }
  }

  //----------------------------------------------------------------------
  XrepairInconsistentOrders() {
    if (!this.project) return
    const columnsIds = Object.keys(this.project.columns)
    console.warn("KanbanPanel: repairInconsistentOrders()", this.project.jsonColumnsOrder.length, " ", columnsIds.length)
    if (this.project.jsonColumnsOrder.length !== columnsIds.length) {
      console.warn("KanbanPanel: inconsistent columns order, reset", this.project.jsonColumnsOrder, "->", columnsIds)
      alert("Inconsistent column order, reset !")
      new Project(this.project).resetColumnsOrder(columnsIds)
    }
    //const swimlaneIds = this.orderedSwimlanesList.map(s => s.id)
    //console.warn("KanbanPanel: repairInconsistentOrders() swimlanes ",this.project.swimlanes)
    const swimlanesIds = Object.keys(this.project.swimlanes)
    //console.warn("KanbanPanel: repairInconsistentOrders() swimlaneIds ",swimlanesIds)
    if (this.project.jsonSwimlanesOrder.length !== swimlanesIds.length) {
      console.warn("KanbanPanel: inconsistent swimlanes order, reset ", this.project.jsonSwimlanesOrder, "->", swimlanesIds)
      alert("Inconsistent swimlanes order, reset !")
      new Project(this.project).resetSwimlanesOrder(swimlanesIds)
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
        createElement("span", { innerHTML: "Filtered by " }),
        this.kanboardFilter.toHtml(),
        buildDeleteEntityButton(this.projectEntity, mustDisable(DELETE), async () => {
          return new KanbearProjectCleanor().cleanup()
        })
      ]
    })
  }

  //-----------------------------------------------------------------------------
  getSwimlaneHeaderDiv(swimlaneEntity) {
    const dragId = Ref.getRef('drag', project.id, swimlaneEntity.getId(), "_", "_")
    const identity = createElement('div', {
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
    })
    return (
      createElement('div', {
        children: [
          identity,
          createElement('div', {
            style: 'display : flex ;flex-direction: row;',
            children: [
              buildCollapseSwimlaneButton(swimlaneEntity.getId()),
              buildHighlightSwimlaneButton(swimlaneEntity.getId(), swimlaneEntity.getName())]
          })
        ]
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
    document.getElementById(this.htmlElement).appendChild(kanbanDiv)
  };

  //-------------------------------------------------------------------------
  buildSwimlaneDiv(project, swimlane) {
    const swimlaneEntity = new Swimlane(swimlane)
    const columnsDiv = createElement('div', { classes: ["swimlane-columns"] })

    this.orderedColumnsList.forEach(col => {
      if (!this.kanboardFilter.keepColumn(col.name)) return
      columnsDiv.appendChild(this.buildColumnDiv(project, swimlane, col))
    }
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

  //--------------------------------------------------------------------------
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
  //--------------------------------------------------------------------------
  /**
   * Attache les listeners dragover / dragleave / drop à un ensemble de zones.
   * Évite la triple duplication de setDropZones*.
   */
  attachDropZoneListeners(selector, onDrop) {
    document.querySelectorAll(selector).forEach(zone => {
      zone.addEventListener('dragover', (ev) => {
        ev.preventDefault()
        zone.classList.add("drag-over")
      })
      zone.addEventListener('dragleave', () => zone.classList.remove("drag-over"))
      zone.addEventListener('drop', async (ev) => {
        ev.preventDefault()
        zone.classList.remove("drag-over")
        await onDrop(ev)
      })
    })
  }

  //--------------------------------------------------------------------------
  setDropZonesForTasks() {
    this.attachDropZoneListeners('.kanban-items', (ev) => this.handleTaskDrop(ev))
  }


  //--------------------------------------------------------------------------
  async handleTaskDrop(ev) {
    const dragRef = ev.dataTransfer.getData("dragId")
    const taskElement = document.getElementById(dragRef)
    if (!taskElement) return

    const [, pId, sId, tId, cId] = Ref.getIdsFromRef(dragRef)
    const [, , , taskObj] = Ref.getObjectsFromRef(dragRef)

    const kanbanColumn = ev.target.closest(".kanban-column")
    const targetSwimlaneId = kanbanColumn.getAttribute("data-swimlane-id")
    const targetColumnId = kanbanColumn.getAttribute("data-column-id")

    // Mise à jour de la tâche (Kontext + db)
    const task = new Task(taskObj)
    task.setRef(dragRef)
    console.log("KanbanPanel handleTaskDrop() dragRef", dragRef)
    const newRef = Ref.getRef(Ref.getNameFromRef(dragRef), pId, targetSwimlaneId, tId, targetColumnId)
    task.setColumn(targetColumnId)
    task.setSwimlane(taskObj.swimlane_id, targetSwimlaneId)
    task.setRef(newRef)
    task.setData("column_id", targetColumnId)
    task.setData("swimlane_id", targetSwimlaneId)
    task.patch()

    // Mise à jour du DOM
    // - drop sur la colonne elle-même (colonne vide) : appendChild
    // - drop sur une autre tâche : insertion avant elle
    const taskElementNew = task.createKanbanTaskElement()
    const itemsDiv = ev.target.closest(".kanban-items")
    if (ev.target === itemsDiv) {
      itemsDiv.appendChild(taskElementNew)
    } else {
      itemsDiv.insertBefore(taskElementNew, ev.target)
    }
    taskElement.remove()

    this.updateCounter(cId, sId)
    this.updateCounter(targetColumnId, targetSwimlaneId)
  }

  //--------------------------------------------------------------------------
  setDropZonesForColumnsHeaders() {
    this.attachDropZoneListeners('.kanban-column-header', async (ev) => {
      const dragRef = ev.dataTransfer.getData("dragId")
      const columnId = Ref.getColumnIdFromRef(dragRef)
      const dropColumnId = ev.target.closest(".kanban-column").getAttribute("data-column-id")
      await this.dragOrder('project', this.project.id, 'dragColumn', 'columns_order', columnId, dropColumnId)
      sendEvent('columnDragged', { columnId })
    })
  }

  //--------------------------------------------------------------------------
  setDropZonesForSwimlanesHeaders() {
    this.attachDropZoneListeners('.kanban-swimlane-header', async (ev) => {
      const dragRef = ev.dataTransfer.getData("dragId")
      const swimlaneId = Ref.getSwimlaneIdFromRef(dragRef)
      const dropSwimlaneId = ev.target.closest(".kanban-swimlane").getAttribute("data-swimlane-id")
      await this.dragOrder('project', this.project.id, 'dragSwimlane', 'swimlanes_order', swimlaneId, dropSwimlaneId)
      sendEvent('swimlaneDragged', { swimlaneId })
    })
  }

  //--------------------------------------------------------------------------
  /**
   * Recharge l'entité projet et applique un drag (colonne ou swimlane).
   */
  async dragOrder(entityName, entityId, dragMethod, orderField, draggedId, droppedOnId) {
    const projectEntity = await KanbearEntityFactory.generate(entityName)
    projectEntity.setId(entityId)
    const freshProject = await projectEntity.get(entityName, {})
    await projectEntity[dragMethod](freshProject[orderField], parseInt(draggedId), parseInt(droppedOnId))
  }
  //--------------------------------------------------------------------------
  //=========================================================================
  // Chargement des tâches + compteurs
  //=========================================================================
  loadTasksForProject(project) {
    document.querySelectorAll('.kanban-swimlane').forEach(kSwimlane => {
      const swimlaneId = kSwimlane.dataset.swimlaneId
      const swimlaneData = project.swimlanes[swimlaneId]
      if (!swimlaneData) return

      // Swimlanes repliées : on ne rend pas les tâches, mais on met
      // quand même à jour les compteurs.
      //const collapsed = Kontext.getCollapseSwimlanes()

      kSwimlane.querySelectorAll('.kanban-column').forEach(kColumn => {
        const columnId = kColumn.dataset.columnId
        const container = kColumn.querySelector('.kanban-items')
        container.innerHTML = ''

        Object.values(swimlaneData.tasks)
          .filter(task => task.column_id == columnId)
          .filter(task => this.kanboardFilter.keepTask(task.name))
          .forEach(task => {
            if (!Kontext.isSwimlaneCollapsed(task.swimlane_id)) {
              container.appendChild(new Task(task).createKanbanTaskElement())
            }
          })
      })

      // Compteurs calculés sur les données : corrects même en collapse
      this.updateCounters(swimlaneId)
    })
  }

  //--------------------------------------------------------------------------
  /**
   * Recalcule les compteurs de toutes les colonnes d'une swimlane
   * à partir des données du projet (indépendant du DOM rendu).
   */
  updateCounters(swimlaneId) {
    const swimlaneData = this.project.swimlanes[swimlaneId]
    if (!swimlaneData) return

    const counts = {}
    Object.values(swimlaneData.tasks)
      .filter(task => this.kanboardFilter.keepTask(task.name))
      .forEach(task => {
        counts[task.column_id] = (counts[task.column_id] ?? 0) + 1
      })

    this.orderedColumnsList.forEach(col => {
      const countEl = document.getElementById(
        `counter:${this.project.id}:${swimlaneId}:_:${col.id}`
      )
      if (countEl) countEl.textContent = counts[col.id] ?? 0
    })
  }

  //--------------------------------------------------------------------------
  /**
   * Variante DOM (utilisée après un drop, où les données du projet ne sont
   * pas encore rechargées) : compte les éléments réellement rendus.
   * Ne rien passer pour mettre à jour toutes les swimlanes.
   */
  updateCounter(columnId, swimlaneId) {
    const column = document.querySelector(
      `.kanban-column[data-column-id="${columnId}"][data-swimlane-id="${swimlaneId}"]`
    )
    if (!column) return
    column.querySelector('.kanban-count').textContent =
      column.querySelectorAll('.kanban-item').length
  }

}


export { KanbanPanel }
