export class BulkCache {
  /**
   * @param {Function} fetcherFn - Fonction asynchrone par défaut pour charger une clé
   * @param {number} ttlMs - Durée de validité en millisecondes (défaut: 30s)
   */
  constructor(fetcherFn, ttlMs = 30000) {
    this.fetcherFn = fetcherFn;
    this.ttl = ttlMs;
    this.cache = new Map();
  }

  /**
   * Récupère une structure depuis le cache ou via le fetcherFn du constructeur.
   *
   * @param {string|number} key - Identifiant unique (ex: projectId)
   * @param {Object} [options] - Options supplémentaires
   * @param {boolean} [options.forceRefresh=false] - Ignore le TTL et force un appel réseau
   */

  //----------------------------------------------------------------------------------
  async get(key,forceRefresh = false) {
    const now = Date.now();
    const entry = this.cache.get(key);

    // 1. Déduplication : un appel est déjà en cours pour cette clé
    if (entry?.promise) {
      return await entry.promise;
    }

    // 2. Cache valide (< 30s) et pas de refresh forcé
    if (!forceRefresh && entry?.data !== undefined && (now - entry.timestamp < this.ttl)) {
      return entry.data;
    }

    // 3. Lancement de l'appel réseau et stockage immédiat de la Promise
    const fetchPromise = this._fetchAndCache(key, entry);

    this.cache.set(key, {
      data: entry?.data,
      timestamp: entry?.timestamp || 0,
      promise: fetchPromise,
    });

    return await fetchPromise;
  }

  //----------------------------------------------------------------------------------
  async _fetchAndCache(key, previousEntry) {
    console.log("BulkCache _fetchAndCache() key",key)
    try {
      const freshData = await this.fetcherFn({projectId:key,persist:false});

      this.cache.set(key, {
        data: freshData,
        timestamp: Date.now(),
        promise: null,
      });

      console.log("BulkCache _fetchAndCache() key",key,"freshdata",freshData)
      return freshData;
    } catch (error) {
      this.cache.set(key, {
        data: previousEntry?.data,
        timestamp: previousEntry?.timestamp || 0,
        promise: null,
      });

      throw error;
    }
  }

  //----------------------------------------------------------------------------------
  set(key, data) {
    this.cache.set(key, {
      data,
      timestamp: Date.now(),
      promise: null,
    });
  }

  //----------------------------------------------------------------------------------
  invalidate(key) {
    this.cache.delete(key);
  }

  //----------------------------------------------------------------------------------
  clear() {
    console.log("BulkCache clear()")
    this.cache.clear();
  }

  //----------------------------------------------------------------------------------
  getLastUpdated(key) {
    return this.cache.get(key)?.timestamp || null;
  }
}

export default BulkCache;
