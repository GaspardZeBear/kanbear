import { auditLogger } from '../classes/AuditLogger.mjs'

const auditMiddleware = (req, res, next) => {
  // L'événement 'finish' garantit que la réponse a été envoyée au client
  res.on('finish', () => {
    // Filtre pour ne garder que les actions de modification (Audit)
    const methodsToLog = ['xGET','POST', 'PUT', 'DELETE', 'PATCH'];

    if (methodsToLog.includes(req.method)) {
      const statusCode = res.statusCode;
      let data= {
        body : req.body ?? {},
        params : req.params ?? {},
        query : req.query ?? {}
      }
       
      // Construction stricte de l'objet de réponse d'audit
      const auditLog = {
        timestamp: new Date().toISOString(),
        level: statusCode >= 400 ? 'warn' : 'info',
        category: 'AUDIT_HTTP',
        actor: {
          userId: req?.kanbearKontext?.decodedToken?.userId ??  '-1', // ID utilisateur si authentifié
          userName: req?.kanbearKontext?.decodedToken?.userName ??  'ANONYMOUS', // ID utilisateur si authentifié
          isAdmin: req?.kanbearKontext?.decodedToken?.isAdmin ??  '?', // ID utilisateur si authentifié
          rights: req?.kanbearKontext?.decodedToken?.rights ??  '?', // ID utilisateur si authentifié
        },
        action: `${req.method}_${req.baseUrl}${req.path}`,
        data : data,
        statusCode: statusCode,
        status: statusCode >= 400 ? 'FAILURE' : 'SUCCESS'
      };

      // Si c'est une erreur, on peut ajouter le message d'erreur s'il est disponible
      if (statusCode >= 400 && res.statusMessage) {
        auditLog.meta = { error: res.statusMessage };
      }

      // Envoi direct au logger Winston
      auditLogger.log(auditLog.level, auditLog);
    }
  });

  next();
};

export { auditMiddleware }