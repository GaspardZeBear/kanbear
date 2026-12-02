import { parseArgs } from 'node:util';
import { readFileSync } from 'node:fs';

export class Konfig {
  // Déclaration des propriétés statiques (autocomplétion IDE)
  static file;
  static port;
  static host;
  static debug;
  static apiKey;

  
  static {
    // Schéma centralisé : source unique de vérité
    const schema = {
      file: { type: 'string', short: 'f', env: 'CONFIG_FILE', default: null },
      port: {
        type: 'number',
        short: 'p',
        env: 'PORT',
        default: 3002,
        validate: (v) => Number.isInteger(v) && v >= 1 && v <= 65535,
        errorMsg: 'Le port doit être un entier entre 1 et 65535.',
      },
      host: { type: 'string', short: 'h', env: 'HOST', default: '127.0.0.1' },
      database: { type: 'string',  default: '../database/kanban.db' },
      debug: { type: 'boolean', short: 'd', env: 'DEBUG', default: false },
      apiKey: {
        type: 'string',
        short: 'k',
        env: 'API_KEY',
        //required: true, // Option obligatoire
      },
    };

    // 1. Préparation des options pour parseArgs (Node attend 'string' ou 'boolean')
    const cliOptions = {};
    for (const [key, def] of Object.entries(schema)) {
      cliOptions[key] = {
        type: def.type === 'boolean' ? 'boolean' : 'string',
        ...(def.short && { short: def.short }),
      };
    }

    const { values: cliArgs } = parseArgs({ options: cliOptions, strict: false });

    // 2. Détermination du fichier de config (CLI > Env > Défaut)
    const configFile = cliArgs.file ?? process.env[schema.file.env] ?? schema.file.default;
    let fileConfig = {};
    if (configFile) {
      try {
        fileConfig = JSON.parse(readFileSync(configFile, 'utf-8'));
      } catch (err) {
        console.error(`[Konfig] Impossible de lire "${configFile}" :`, err.message);
        process.exit(1);
      }
    }

    // 3. Résolution, conversion de type et validation pour chaque option
    const errors = [];

    for (const [key, def] of Object.entries(schema)) {
      // Récupération de la valeur brute selon l'ordre de priorité
      const envVal = def.env ? process.env[def.env] : undefined;
      let rawValue = cliArgs[key] ?? envVal ?? fileConfig[key] ?? def.default;

      // Vérification "required"
      if (def.required && (rawValue === undefined || rawValue === null || rawValue === '')) {
        errors.push(`- "${key}" est obligatoire (CLI: --${key}, Env: ${def.env || 'aucune'}).`);
        continue;
      }

      // Conversion de type si une valeur est présente
      if (rawValue !== undefined && rawValue !== null) {
        if (def.type === 'number') {
          rawValue = Number(rawValue);
        } else if (def.type === 'boolean') {
          // Gère le cas où DEBUG="false" ou DEBUG="0" en variable d'environnement
          if (typeof rawValue === 'string') {
            rawValue = ['true', '1', 'yes'].includes(rawValue.toLowerCase());
          } else {
            rawValue = Boolean(rawValue);
          }
        }

        // Validation personnalisée
        if (def.validate && !def.validate(rawValue)) {
          errors.push(`- "${key}" invalide (${rawValue}) : ${def.errorMsg || 'format incorrect'}`);
          continue;
        }
      }

      this[key] = rawValue;
    }

    // 4. Arrêt immédiat si la configuration est invalide
    if (errors.length > 0) {
      console.error('[Konfig] Erreur de configuration :\n' + errors.join('\n'));
      process.exit(1);
    }

    Object.freeze(this);
  }
}
