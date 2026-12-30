import Transport from 'winston-transport';
import WebSocket from 'ws';

export class WebSocketTransport extends Transport {
  constructor(opts) {
    super(opts);
    this.url = opts.url;
    this.token = opts.token;
    this.maxQueueSize = opts.maxQueueSize || 1000;
    this.pingIntervalMs = opts.pingIntervalMs || 30000; // Ping toutes les 30s par défaut

    this.queue = [];
    this.isConnected = false;
    this.pingTimer = null;
    this.isAlive = false;

    this.connect();
  }

  connect() {
    this.ws = new WebSocket(this.url, {
      headers: this.token ? { Authorization: `Bearer ${this.token}` } : {}
    });

    this.ws.on('open', () => {
      this.isConnected = true;
      this.isAlive = true;
      this.startHeartbeat();
      this.flushQueue();
    });

    // Réponse automatique de la bibliothèque 'ws' aux frames ping/pong
    this.ws.on('pong', () => {
      this.isAlive = true;
    });

    this.ws.on('close', () => {
      this.cleanup();
      // Tentative de reconnexion après 5 secondes
      setTimeout(() => this.connect(), 5000);
    });

    this.ws.on('error', (err) => {
      // Évite un crash Node.js sur erreur réseau non gérée
      console.error('[Audit WS] Erreur de connexion :', err.message);
    });
  }

  startHeartbeat() {
    this.stopHeartbeat();
    this.pingTimer = setInterval(() => {
      if (!this.isAlive) {
        // Aucun pong reçu depuis le dernier ping : connexion fantôme, on force la fermeture
        console.warn('[Audit WS] Connexion inactive (timeout pong), reconnexion...');
        return this.ws.terminate();
      }

      this.isAlive = false;
      if (this.ws.readyState === WebSocket.OPEN) {
        this.ws.ping();
      }
    }, this.pingIntervalMs);
  }

  stopHeartbeat() {
    if (this.pingTimer) {
      clearInterval(this.pingTimer);
      this.pingTimer = null;
    }
  }

  cleanup() {
    this.isConnected = false;
    this.stopHeartbeat();
  }

  flushQueue() {
    while (this.queue.length > 0 && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(this.queue.shift());
    }
  }

  log(info, callback) {
    setImmediate(() => this.emit('logged', info));

    const payload = JSON.stringify(info);

    if (this.isConnected && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(payload);
    } else if (this.queue.length < this.maxQueueSize) {
      this.queue.push(payload);
    } else {
      console.warn('[Audit WS] File d’attente pleine, log ignoré.');
    }

    callback();
  }
}

export default WebSocketTransport;
