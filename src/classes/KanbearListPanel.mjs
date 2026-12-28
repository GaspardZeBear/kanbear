import { KanboardFilter } from "./KanboardFilter.mjs"
import { formatDuration, dateToString, getDurationFromNow, diffWithNow } from "../utils/dateAndTime.mjs";
import { Kontext } from "./Kontext.mjs";
import { Ref } from "./Ref.mjs"
import { getFiltersMap } from "../utils/filters.mjs";
import { Task } from "./Task.mjs"
import { TaskMass } from "./TaskMass.mjs";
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
import { KanbearListPanelTable } from "./KanbearListPanelTable.mjs";
import { buildTaskMassButton } from "../utils/buttonBuilder.mjs";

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
    let parms = {}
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
    const projects = await Project.getAll(parms)
    Kontext.setPanelClass(KanbearListPanel)
    return new KanbearListPanel(projects)
  }

  //-----------------------------------------------------------------
  async render() {

    await this.createTable()

    let t = new SmartTable(this.table)
    const result = document.getElementById(this.htmlElement);
    let resultTitle = createElement('div', {
      classes: ["resultsHeader"],
      style: "display : flex;flex-direction : row;gap : 1em;",

      children: [
        createElement('span', {
          style: "margin-right: 1em",
          innerHTML: `Workspace ${Kontext.getWorkspaceId() ?? ""} ${Kontext.getWorkspaceName() ?? "*"} `,
        }),
        await TaskMass.buildTaskMassSelectBox(),
        createElement("span", {
          innerHTML: "Filtered by "
        }),
        this.kanboardFilter.toHtml()
      ]
    })

    const elementHeader = `${this.htmlElement}Header`
    document.getElementById(this.htmlElement).replaceChildren()
    document.getElementById(elementHeader).replaceChildren(resultTitle)
    result.appendChild(this.table)
  }

  //---------------------------------------------------------------------------------------
  async getJsonBulkData(projectId) {
    let jsonBulkData = await Kontext.loadKanbearJsonBulkData({ useKontext: false, projectId: projectId })
    return (jsonBulkData)
  }

  //-----------------------------------------------------------------------------------------------------
  /**
   * Exécute une fonction asynchrone sur un tableau avec une limite de concurrence.
   * Conserve l'ordre initial des éléments dans le tableau de résultats.
   */
  async mapWithConcurrency(items, limit, asyncFn) {
    const results = new Array(items.length);
    let currentIndex = 0;

    // Chaque "worker" pioche l'élément suivant dès qu'il a terminé le précédent
    async function worker() {
      while (currentIndex < items.length) {
        const index = currentIndex++;
        results[index] = await asyncFn(items[index], index);

      }
    }

    // On lance au maximum `limit` workers en parallèle
    const workers = Array.from(
      { length: Math.min(limit, items.length) },
      () => worker()
    );

    await Promise.all(workers);
    console.log("KanbearListPanel mapWithConcurrency() results", results);
    return results;
  }



  //---------------------------------------------------------------------------------------
  async bulk(forceRefresh = false) {
    const parallel=5
    const results = await this.mapWithConcurrency(this.projects, parallel, async (p) => {
      console.log("KanbearListPanel bulk() projectM id", p);
      try {
        const projectBulkWithKey = await Kontext.getCachedBulk(p.id, { forceRefresh });
        return { project: p, projectBulkWithKey };
      } catch (error) {
        console.log("KanbearListPanel bulk() projectM error", p.id, error);
        return null;
      }
    });
    console.log("KanbearListPanel bulk() results", results);
    // 2. Construction du tableau dans l'ordre exact de this.projects
    const panelTable = new KanbearListPanelTable();
    const openClosedWorkspace = this.kanboardFilter.openCloseFilter('workspace');

    for (const item of results) {
      if (!item) continue;
      console.log("KanbearListPanel bulk() item", item);
      const { project, projectBulkWithKey } = item;
      console.log("KanbearListPanel bulk() project",  project, " projectBulkWithKey",projectBulkWithKey);
      console.log("KanbearListPanel bulk() project",  project, " projectBulkWithKey.name",projectBulkWithKey.name);
      if (!projectBulkWithKey[project.id]) { continue; }
      //const project = projectM[p.id];
      const projectBulk=projectBulkWithKey[project.id]
      if (!this.kanboardFilter.keepProject(projectBulk.name)) { continue; }
      if (!this.kanboardFilter.keepWorkspace(projectBulk.workspace.name)) { continue; }
      if (openClosedWorkspace !== undefined) {
        if (!((projectBulk.workspace.is_open === 1) === openClosedWorkspace)) {
          continue;
        }
      }

      Object.values(projectBulk.swimlanes)
        .filter(swimlane => this.kanboardFilter.keepSwimlane(swimlane.name))
        .forEach(swimlane => {
          Object.values(swimlane.tasks)
            .filter(task => this.kanboardFilter.shouldKeepTask(projectBulk, new Task(task)))
            .forEach(task => {
              const column = projectBulk.columns[task.column_id];
              panelTable.addRow(projectBulk, swimlane, column, task);
            });
        });
    }
    this.table = panelTable.getElement();
  }

  //---------------------------------------------------------------------------------------
  async noBulk() {
    const panelTable = new KanbearListPanelTable();
    const openClosedWorkspace = this.kanboardFilter.openCloseFilter('workspace');

    for (const p of this.projects) {
      let projectM;
      console.log("KanbearListPanel createTable() projectM id", p)
      try {
        projectM = await Kontext.loadKanbearJsonBulkData({ useKontext: false, projectId: p.id });
      } catch (error) {
        console.log("KanbearListPanel createTable() projectM error", error)
        continue;
      }

      if (!projectM[p.id]) { continue; }
      const project = projectM[p.id];
      if (!this.kanboardFilter.keepProject(project.name)) { continue; }
      if (!this.kanboardFilter.keepWorkspace(project.workspace.name)) { continue; }
      if (openClosedWorkspace !== undefined) {
        if (!((project.workspace.is_open === 1) === openClosedWorkspace)) {
          continue;
        }
      }

      Object.values(project.swimlanes)
        .filter(swimlane => this.kanboardFilter.keepSwimlane(swimlane.name))
        .forEach(swimlane => {
          Object.values(swimlane.tasks)
            .filter(task => this.kanboardFilter.shouldKeepTask(project, new Task(task)))
            .forEach(task => {
              const column = project.columns[task.column_id];
              panelTable.addRow(project, swimlane, column, task);
            });
        });
    }
    this.table = panelTable.getElement();
  }



  //-------------------------------------------------------------------------------------------------
  async createTable() {
    const start = performance.now();
    await this.bulk()
    //await this.noBulk()
    const durationMs = performance.now() - start;
    console.log("KanbearListPanel createTable() duration", durationMs)
    //console.log("KanbearListPanel createTable() bulkCache", Kontext.bulkCache)
  }


}

export { KanbearListPanel }
