

export function extractAuditMiddleware(req, res, next) {
  // 1. On vérifie si req.body existe et contient _audit
  if (req.body && typeof req.body === 'object' && '_audit' in req.body) {
    
    // 2. On extrait les données d'audit pour Winston (via req ou res.locals)
    req._audit = req.body._audit; 

    // 3. On supprime définitivement _audit de req.body
    delete req.body._audit;
  }

  next();
}
