// KSwimlane.mjs
// État des swimlanes : repli global, repli par swimlane, surlignage.

const collapseSwimlanes = { all: false, collapsed: new Set(), expanded: new Set() }
let highlightedSwimlane = 0

export function resetSwimlanes() {
  collapseSwimlanes.all = false
  collapseSwimlanes.collapsed = new Set()
  collapseSwimlanes.expanded = new Set()
  highlightedSwimlane = 0
}

export function setCollapseSwimlanes(val) {
  collapseSwimlanes.all = val
  collapseSwimlanes.collapsed = new Set()
  collapseSwimlanes.expanded = new Set()
}

export function setCollapseSwimlane(id, val) {
  if (val) {
    collapseSwimlanes.expanded.delete(id)
    collapseSwimlanes.collapsed.add(id)
  } else {
    collapseSwimlanes.collapsed.delete(id)
    collapseSwimlanes.expanded.add(id)
  }
}

export function isSwimlaneCollapsed(id) {
  const { all, collapsed, expanded } = collapseSwimlanes
  if (collapsed.has(id)) return true
  if (expanded.has(id)) return false
  return all
}

export function getCollapseSwimlanes() {
  return collapseSwimlanes.all
}

export function setHighlightedSwimlane(id) {
  highlightedSwimlane = id
}

export function getHighlightedSwimlane() {
  return highlightedSwimlane
}