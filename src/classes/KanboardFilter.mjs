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
    let ocSpan
    let button
    if (regexp) {
      button = createElement('button', {
        classes: ["filterNameButton"],
        innerHTML: ` ${regexp}`,
        onclick: () => {
          document.getElementById(`${label}Filter`).value = ""
          sendEvent("filterReset", {})
        }
      })
    }
    if (oc) {
      ocSpan = createElement('span', {
        innerHTML: ` ${oc}`,
      })
    }

    return (createElement('span', {
      children: [
        createElement('span', {
          classes: ["filterName"],
          innerHTML: ` ${label}`
        }),
        ocSpan,
        button
      ]
    }))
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
        createElement('span', {
        innerHTML: ` dueWarning ${this.dueWarning??"noDue"}`,
      })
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

}
export { KanboardFilter }
