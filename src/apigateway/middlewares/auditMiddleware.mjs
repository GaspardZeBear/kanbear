import { auditLogger } from '../classes/AuditLogger.mjs'

//const auditLogger = require('./auditLogger');

// Traduit la méthode HTTP en verbe métier clair
const ACTION_MAP = {
  POST: 'CREATE',
  PUT: 'UPDATE',
  PATCH: 'UPDATE',
  DELETE: 'DELETE'
};

function XauditMiddleware(req, res, next) {
  res.on('finish', () => {
    // On ignore les lectures (GET) et les requêtes en échec (4xx, 5xx)
    if (!ACTION_MAP[req.method] || res.statusCode >= 400) {
      return;
    }

    // Extrait le nom de la ressource depuis l'URL (ex: "/api/projects/42" -> "projects")
    const resourceName = req.baseUrl.split('/').pop() || req.path.split('/')[2] || 'unknown';

    // Construit l'objet d'audit normalisé
    const logEntry = {
      action: ACTION_MAP[req.method],
      resource: resourceName,
      level: res.statusCode >= 400 ? 'warn' : 'info',
      audit: req._audit,
      target: {
        // Pour un POST, l'ID créé est souvent renvoyé par le contrôleur dans res.locals.createdId
        id: req.params.id || res.locals.createdId || null,
        // Priorité à _audit.name, sinon le name envoyé dans le body (cas du POST)
        name: req._audit?.name || req.body?.name || 'N/A'
      },
      actor: {
        userId: req?.kanbearKontext?.decodedToken?.userId ?? '-1', // ID utilisateur si authentifié
        userName: req?.kanbearKontext?.decodedToken?.userName ?? 'ANONYMOUS', // ID utilisateur si authentifié
        isAdmin: req?.kanbearKontext?.decodedToken?.isAdmin ?? '?', // ID utilisateur si authentifié
        ip: req.ip
      }
    };
    // On n'ajoute le détail des modifications que pour CREATE et UPDATE (inutile pour DELETE)
    if (req.method !== 'DELETE' && req.body && Object.keys(req.body).length > 0) {
      logEntry.changes = sanitizeSensitiveFields(req.body);
    }
    //auditLogger.info('User action', logEntry);
    auditLogger.log(logEntry.level, logEntry);
  });

  next();
}

//--------------------------------------------------------------------------------------------------------------
// Sécurité : masque les mots de passe ou tokens avant d'écrire dans les logs
function XsanitizeSensitiveFields(body) {
  const sanitized = { ...body };
  const sensitiveKeys = ['password', 'token', 'secret', 'apiKey'];
  for (const key of sensitiveKeys) {
    //if (key in sanitized) {
    //  sanitized[key] = '***MASKED***';
    //}
  }
  return sanitized;
}


//---------------------------------------------------------------------------------
function sanitizeSensitiveFields(body) {
  const sensitivePattern = ['password', 'token', 'secret', 'key'];

  // Si ce n'est pas un objet (ou si c'est null), on retourne la valeur telle quelle
  if (typeof body !== 'object' || body === null) {
    return body;
  }

  // Si c'est un tableau, on applique la fonction à chaque élément
  if (Array.isArray(body)) {
    return body.map(item => sanitizeSensitiveFields(item));
  }

  // On crée une copie pour ne pas modifier l'objet original par effet de bord
  const sanitized = {};

  for (const [key, value] of Object.entries(body)) {
    // Vérifie si la clé (en minuscules) contient l'un des mots sensibles
    const isSensitive = sensitivePattern.some(pattern =>
      key.toLowerCase().includes(pattern.toLowerCase())
    );

    if (isSensitive) {
      sanitized[key] = '***';
    } else {
      // Appel récursif au cas où la valeur est un sous-objet ou un tableau
      sanitized[key] = sanitizeSensitiveFields(value);
    }
  }

  return sanitized;
}


//------------------------------------------------------------------------------------------
const auditMiddleware = (req, res, next) => {
  // L'événement 'finish' garantit que la réponse a été envoyée au client
  res.on('finish', () => {
    // Filtre pour ne garder que les actions de modification (Audit)
    const methodsToLog = ['xGET', 'POST', 'PUT', 'DELETE', 'PATCH'];

    if (methodsToLog.includes(req.method)) {
      const statusCode = res.statusCode;
      let data = {
        //  body : req.body ?? {},
        //  params : req.params ?? {},
        //  query : req.query ?? {}
      }

      // Construction stricte de l'objet de réponse d'audit
      const auditLog = {
        timestamp: new Date().toISOString(),
        level: statusCode >= 400 ? 'warn' : 'info',
        category: 'AUDIT',
        actor: {
          userId: req?.kanbearKontext?.decodedToken?.userId ?? '-1', // ID utilisateur si authentifié
          userName: req?.kanbearKontext?.decodedToken?.userName ?? 'ANONYMOUS', // ID utilisateur si authentifié
          isAdmin: req?.kanbearKontext?.decodedToken?.isAdmin ?? '?', // ID utilisateur si authentifié
          //rights: req?.kanbearKontext?.decodedToken?.rights ??  '?', // ID utilisateur si authentifié
        },
        action: {
          method: `${req.method}`,
          url: `${req.baseUrl}${req.path}`,
          statusCode: statusCode,
          status: statusCode >= 400 ? 'FAILURE' : 'SUCCESS'
        },
        target: {
          url: `${req.baseUrl}${req.path}`,
          name: req?._audit?.name ?? "?",
          kind: req?._audit?.kind ?? "?",
        },
        audit: req._audit ?? {},
        details: {},
      };

      // Si c'est une erreur, on peut ajouter le message d'erreur s'il est disponible
      if (statusCode >= 400 && res.statusMessage) {
        auditLog.meta = { error: res.statusMessage };
      }
      //if (req.method !== 'DELETE' && req.body && Object.keys(req.body).length > 0) {
      if (req.method !== 'DELETE') {
        auditLog.details.body = sanitizeSensitiveFields(req.body);
        auditLog.details.params = sanitizeSensitiveFields(req.params);
        auditLog.details.query = sanitizeSensitiveFields(req.query);
      }
      // Envoi direct au logger Winston
      auditLogger.log(auditLog.level, auditLog);
    }
  });

  next();
};



export { auditMiddleware }