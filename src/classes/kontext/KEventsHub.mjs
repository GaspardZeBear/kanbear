
// KSession.mjs
// Session de l'utilisateur courant : identité, admin, jetons.

import { EventsHub } from '../EventsHub.mjs'


let eventsHub = null

// --------------------------------------------------------------
// Cycle de vie
// --------------------------------------------------------------
export function init() {
  eventsHub = new EventsHub()
}

export function getEventsHub() {
  return eventsHub
}
