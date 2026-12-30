import winston from 'winston';
import WebSocketTransport from './WebSocketTransport.mjs';
import DailyRotateFileModule from 'winston-daily-rotate-file';

const DailyRotateFile = DailyRotateFileModule?.default || DailyRotateFileModule;

class AuditLogger { 
  constructor() {
    if (!AuditLogger.instance) {
      // Configuration interne de Winston
      this.logger = winston.createLogger({
        level: 'info',
        format: winston.format.combine(
          winston.format.timestamp({ format: 'YYYY-MM-DDTHH:mm:ss.SSSZ' }),
          winston.format.json()
        ),
        transports: [
          new winston.transports.Console(),
          new DailyRotateFile({
            filename: 'logs/audit-%DATE%.log',
            datePattern: 'YYYY-MM-DD',
            zippedArchive: true, // Compresse les vieux fichiers en .gz
            maxSize: '20m',      // Coupe le fichier s'il dépasse 20 Mo
            maxFiles: '90d'      // Garde 90 jours d'historique
          })
          /*
          new winston.transports.File({
            filename: 'audit.log',
            maxsize: 5242880, // 5 Mo
            maxFiles: 5
          }),
          // For future use : websocket
          new WebSocketTransport({
            url: process.env.AUDIT_WS_URL || 'ws://localhost:4000/ws/audits',
            token: process.env.AUDIT_SECRET_TOKEN,
            pingIntervalMs: 30000 // Envoie un ping toutes les 30 secondes
          })
            */
        ]
      });

      AuditLogger.instance = this;
    }

    return AuditLogger.instance;
  }

  // Méthode standard pour enregistrer un log d'audit
  log(level, data) {
    this.logger.log(level, data);
  }

  // Raccourci pour les logs de succès/information
  info(data) {
    this.logger.info(data);
  }

  // Raccourci pour les logs d'avertissement / erreurs clients
  warn(data) {
    this.logger.warn(data);
  }

  // Raccourci pour les erreurs critiques
  error(data) {
    this.logger.error(data);
  }
}

// Export d'une instance unique (Singleton)
const auditLogger = new AuditLogger();
export { auditLogger };
