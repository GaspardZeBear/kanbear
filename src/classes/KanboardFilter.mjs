import { createElement } from "../utils/createElement.mjs"
import { sendEvent } from "../utils/sendEvent.mjs"
import { sendErrorMessage } from "../utils/sendMessage.mjs"

class KanboardFilter {
  constructor(filtersMap) {
    console.log("kanboardFilter() ", filtersMap)
    this.wRx = this.parseRegExp('workspace', filtersMap.workspaceFilter)
    this.pRx = this.parseRegExp('project', filtersMap.projectFilter)
    this.sRx = this.parseRegExp('swimlane', filtersMap.swimlaneFilter)
    this.tRx = this.parseRegExp('task', filtersMap.taskFilter)
    this.cRx = this.parseRegExp('column', filtersMap.columnFilter)
    this.aRx = this.parseRegExp('assignee', filtersMap.assigneeFilter)
    this.dueWarning = filtersMap.dueWarning
    this.dueWarned = filtersMap.dueWarned
    this.OCFilter = filtersMap.OCFilter
  }

  //-------------------------------------------------------------------
  parseRegExp(kind, pattern) {
    try {
      return new RegExp(pattern);
    } catch (e) {
      alert(`Bad ${kind} regExp ${pattern}`)
      return new RegExp()
    } // La syntaxe est invalide (ex: "^+*$", "[abc", etc.)
  }


  //-------------------------------------------------------------------
  filter2Html(label, filter) {
    const regexp = (filter.toString() === '/(?:)/' || filter.toString() === '/.*/') ? null : filter.source
    const oc = this.OCFilter[label]?.val ?? null
    if (regexp === null && oc === null) return null
    //let ocSpan
    let regExpbutton = null
    if (regexp) {
      regExpbutton = createElement('button', {
        classes: ["filterNameButton"],
        innerHTML: ` ${regexp}`,
        onclick: () => {
          document.getElementById(`${label}Filter`).value = ""
          sendEvent("filterReset", {})
        }
      })
    }
    //if (oc) {
    //ocSpan = createElement('span', {
    //  innerHTML: ` ${oc}`,
    //})
    let ocButton=null
    if (oc) {
      ocButton=createElement('button', {
        classes: ["filterOCButton"],
        innerHTML: ` ${oc}`,
        onclick: () => {
          let val = document.getElementById(`${label}sOCSelect`).value
          const nextVal = { All: "Opened", Opened: "Closed", Closed: "All" };
          document.getElementById(`${label}sOCSelect`).value = nextVal[val] ?? "All";
          sendEvent("filterReset", {})
        }
      })
    }
    //}

    return (createElement('span', {
      style: "border : 1px solid black;margin:2px;padding : 2px",
      children: [
        createElement('span', {
          classes: ["filterName"],
          innerHTML: ` ${label}`
        }),
        ocButton,
        regExpbutton
      ]
    }))
  }

  //-------------------------------------------------------------------
  dueWarning2Html() {
    let button = createElement('button', {
      classes: ["filterOCButton"],
      innerHTML: `${this.dueWarning.length === 0 ? "+1d" : this.dueWarning}`,
      onclick: () => {
        let val = document.getElementById("dueWarning").value = "+1d"
        sendEvent("filterReset", {})
      }
    })
    return createElement('span', {
      style: "border : 1px solid black;margin:2px;padding : 2px",
      children: [
        createElement('span', {
          classes: ["filterName"],
          innerHTML: `dueWarning`
        }),
        button]
    })
  }

  //-------------------------------------------------------------------
  dueWarned2Html() {
    let button = createElement('button', {
      classes: ["filterOCButton"],
      innerHTML: `${this.dueWarned}`,
      onclick: () => {
        document.getElementById("dueWarned").checked = document.getElementById("dueWarned").checked ? false : true
        //document.getElementById("dueWarned").checked = true
        sendEvent("filterReset", {})
      }
    })
    return createElement('span', {
      style: "border : 1px solid black;margin:2px;padding : 2px",
      children: [
        createElement('span', {
          classes: ["filterName"],
          innerHTML: `dueWarned`
        }),
        button]
    })
  }

  //-------------------------------------------------------------------
  toHtml() {
    let html = createElement("span", {
      children: [
        this.filter2Html("workspace", this.wRx),
        this.filter2Html("project", this.pRx),
        this.filter2Html("swimlane", this.sRx),
        this.filter2Html("column", this.cRx),
        this.filter2Html("task", this.tRx),
        this.filter2Html("assignee", this.aRx),
        this.dueWarning2Html(),
        this.dueWarned2Html(),
      ]
    }
    )
    return (html)
  }

  //-------------------------------------------------------------------
  openCloseFilter(kind) {
    console.log("kanboardFilter() this.OCFilter", kind, this.OCFilter)
    return (this.OCFilter[kind].bool)
  }

  //-------------------------------------------------------------------
  keepWorkspace(wName) {
    //console.log("KanboardFilter.keepWorkspace()","wName",wName,"filter",this.wRx)
    return ((wName ? this.wRx.test(wName) : true))
  }

  //-------------------------------------------------------------------
  keepProject(pName) {
    return ((pName ? this.pRx.test(pName) : true))
  }

  //-------------------------------------------------------------------
  keepSwimlane(sName) {
    return ((sName ? this.sRx.test(sName) : true))
  }

  //-------------------------------------------------------------------
  keepTask(tName) {
    return ((tName ? this.tRx.test(tName) : true))
  }

  //-------------------------------------------------------------------
  keepColumn(cName) {
    return ((cName ? this.cRx.test(cName) : true))
  }

  //-------------------------------------------------------------------
  keepAssignee(aName) {
    console.log("KanboardFilter.keepAssignee()", "aName", aName, "filter", this.aRx)
    if (this.aRx.source === "(?:)" || this.aRx.source === ".*") {
      return (true)
    }
    //if (aName === null || aName === undefined || aName.trim() === "") {
    if (!this.aRx || this.aRx.source === "(?:)" || this.aRx.source === ".*") {
      return (true)
    }// 2. Normalise null/undefined en chaîne vide "" pour que .test() fonctionne
    const name = aName ?? "";
    // return ((aName ? this.aRx.test(aName) : true))
    console.log("KanboardFilter.keepAssignee() test", "name", name, "filter", this.aRx)
    return (this.aRx.test(name))
  }

  //-------------------------------------------------------------------
  keep(pName, sName, tTitle, cName, aName) {
    //console.log('kanboardFilter.keep()',pName, sName, tTitle, cName)
    console.log('kanboardFilter.keep() aName', aName, ' arx  ', this.aRx, ' test ', this.aRx.test(aName))
    let aNameTest = (aName ? this.aRx.test(aName) : true)
    if (!aName) {
      aNameTest = (aName ? this.aRx.test('') : true)
    }
    return (
      (pName ? this.pRx.test(pName) : true)
      && (sName ? this.sRx.test(sName) : true)
      && (tTitle ? this.tRx.test(tTitle) : true)
      && (cName ? this.cRx.test(cName) : true)
      && aNameTest
    )
  }

  /**
* Vérifie si une tâche passe tous les filtres actifs.
*/
  //------------------------------------------------------------------
  shouldKeepTask(project, taskEntity, targetColumnId = null) {
    // 1. Filtre sur une colonne spécifique (utile pour la vue Kanban)
    console.log("KanboardFiilter shoudKeepTask()", project, taskEntity, targetColumnId)
    if (targetColumnId !== null && taskEntity.task.column_id != targetColumnId) {
      return false;
    }

    // 2. Filtres communs aux deux vues
    if (!this.keepTask(taskEntity.getName())) return false;

    const assigneeName = project?.assignees?.[taskEntity.task?.assignee_id]?.name ?? "";
    if (!this.keepAssignee(assigneeName)) return false;

    const columnName = project.columns?.[taskEntity.task.column_id]?.name;
    if (!this.keepColumn(columnName)) return false;

    // 3. Filtre sur l'échéance (uniquement si actif)
    if (this.getDueWarned()) {
      return taskEntity.keepDueWarned(this.getDueWarning());
    }

    return true;
  }


  //-----------------------------------------------------------------
  getDueWarning() {
    return (this.dueWarning)
  }

  //-----------------------------------------------------------------
  getDueWarned() {
    return (this.dueWarned)
  }

}
export { KanboardFilter }
