
// KSession.mjs
// Session de l'utilisateur courant : identité, admin, jetons.

import { TokensManager } from '../TokensManager.mjs'
import { KanbearEntityFactory } from '../KanbearEntityFactory.mjs'
import * as KRights from './KRights.mjs'
import * as KConfig from './KConfig.mjs'

let currentUserId = null
let currentUserName = null
let isAdmin = null
let tokensManager = null

// --------------------------------------------------------------
// Cycle de vie
// --------------------------------------------------------------
export function initSession() {
  currentUserId = null
  currentUserName = null
  isAdmin = null
  tokensManager = new TokensManager(
    `${KConfig.getKanbearUrl()}/api/auth/refresh`,
    null,
    null,
    processAccessToken
  )
}

export function getTokensManager() {
  return tokensManager
}

// --------------------------------------------------------------
// Identité
// --------------------------------------------------------------
export function getUserId() {
  return currentUserId
}

export function getUserName() {
  return currentUserName
}

export function isAdminUser() {
  return isAdmin
}

// --------------------------------------------------------------
// Mise à jour depuis le token décodé
// --------------------------------------------------------------
function processAccessToken(decodedToken) {
  currentUserName = decodedToken.userName
  currentUserId = decodedToken.userId
  KRights.setUserRights(decodedToken.rights)
  isAdmin = decodedToken.isAdmin !== 0
}

// --------------------------------------------------------------
// Vérification admin côté serveur
// --------------------------------------------------------------
export async function isUserAdmin() {
  const userEntity = await KanbearEntityFactory.generate('user')
  userEntity.setId(currentUserId)
  const user = await userEntity.get('user', {})
  isAdmin = user.is_admin === 1
  return isAdmin
}