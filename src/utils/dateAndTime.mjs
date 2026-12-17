//-------------------------------------------------------------------------
function getDurationFromNow(date, string) {
  console.log("getDurationFromNow() date", date, "string", string)
  let d = (Date.now() / 1000) - date
  if (date == 0) {
    return
  }
  if (!string) {
    return (d)
  } else {
    return (formatDuration(d))
  }
}
//---------------------------------------------------------------------------------------------
function diffWithNow(dateStr) {
  // 1. Vérifie que c'est bien une chaîne non vide
  if (typeof dateStr !== "string" || !dateStr.trim()) {
    return null;
  }

  // 2. Valide strictement le format "yyyy:MM:dd hh:mm" et extrait les chiffres
  const match = dateStr.trim().match(/^(\d{4})-(\d{2})-(\d{2})\s+(\d{2}):(\d{2}):(\d{2})$/);
  if (!match) {
    return null;
  }

  const [, year, month, day, hours, minutes, seconds] = match.map(Number);

  // 3. Crée la date et vérifie qu'elle existe réellement (ex: rejette mois 13 ou jour 32)
  const targetDate = new Date(year, month - 1, day, hours, minutes, 0);
  if (
    isNaN(targetDate.getTime()) ||
    targetDate.getFullYear() !== year ||
    targetDate.getMonth() !== month - 1 ||
    targetDate.getDate() !== day ||
    targetDate.getHours() !== hours ||
    targetDate.getMinutes() !== minutes
  ) {
    return null;
  }

  // 4. Calcul de la différence avec maintenant
  const diffMs = Date.now() - targetDate.getTime();
  const absMs = Math.abs(diffMs);

  const days = Math.floor(absMs / (1000 * 60 * 60 * 24));
  const hrs = Math.floor((absMs / (1000 * 60 * 60)) % 24);
  const mins = Math.floor((absMs / (1000 * 60)) % 60);

  const dStr = String(days).padStart(3, ' ').replaceAll(' ', '\u00A0');
  const hStr = String(hrs).padStart(2, ' ').replaceAll(' ', '\u00A0');
  const mStr = String(mins).padStart(2, ' '.replaceAll(' ', '\u00A0'));

  return {
    diffMs,
    isPast: diffMs > 0,
    days,
    hours: hrs,
    minutes: mins,
    formatted: `${dStr}d\u00A0${hStr}h\u00A0${mStr}m`
  };
}

//-----------------------------------------------------------------------
function formatDuration(seconds) {
  const SECONDS_IN_YEAR = 31536000;  // 365 jours
  const SECONDS_IN_MONTH = 2592000;  // 30 jours
  const SECONDS_IN_DAY = 86400;
  const SECONDS_IN_HOUR = 3600;
  const SECONDS_IN_MINUTE = 60;

  const padZero = (num) => String(num).padStart(2, '0');

  if (seconds > SECONDS_IN_YEAR) {
    const years = Math.floor(seconds / SECONDS_IN_YEAR);
    const months = Math.floor((seconds % SECONDS_IN_YEAR) / SECONDS_IN_MONTH);
    const days = Math.floor((seconds % SECONDS_IN_MONTH) / SECONDS_IN_DAY);

    return `${padZero(years)}Y ${padZero(months)}M ${padZero(days)}d`;
  }

  if (seconds > SECONDS_IN_DAY) {
    const days = Math.floor(seconds / SECONDS_IN_DAY);
    const hours = Math.floor((seconds % SECONDS_IN_DAY) / SECONDS_IN_HOUR);
    const minutes = Math.floor((seconds % SECONDS_IN_HOUR) / SECONDS_IN_MINUTE);

    return `${padZero(days)}d ${padZero(hours)}h ${padZero(minutes)}m`;
  }

  const hours = Math.floor(seconds / SECONDS_IN_HOUR);
  const minutes = Math.floor((seconds % SECONDS_IN_HOUR) / SECONDS_IN_MINUTE);
  const remainingSeconds = Math.floor(seconds % SECONDS_IN_MINUTE);

  return `${padZero(hours)}h {padZero(minutes)}m ${padZero(remainingSeconds)}`;
}



//----------------------------------------------------------------------------
function dateToString(sinceEpochMs) {
  // Vérifier que l'entrée est un nombre valide
  console.log("dateToString() sinceEpochMs", sinceEpochMs)
  if (typeof sinceEpochMs !== 'number' || isNaN(sinceEpochMs) || sinceEpochMs < 0) {
    return "?";
  }
  if (sinceEpochMs > 0) {
    return (`${new Date(1000 * sinceEpochMs).toUTCString().slice(4, -7)}`)
  } else {
    return ('')
  }
}

//-----------------------------------------------------------------------------
function toDateTime(yyyymmdd, hhmm) {
  if (yyyymmdd.length == 0) {
    return ('')
  }
  const hhmm1 = (hhmm || "00:00:00").padEnd(8, ":00")
  let d = `${yyyymmdd} ${hhmm1}`
  console.log("toDateTime() <yyymmdd>", yyyymmdd, "<hhmm>", hhmm, "<hhmm1>", hhmm1, "<d>", d)
  return (d)
}

//-----------------------------------------------------------------------------
function fromDateTime(yyyymmddhhmm) {
  if (!yyyymmddhhmm || yyyymmddhhmm.length == 0) {
    return ('', '')
  }
  let t = yyyymmddhhmm.split(' ')
  console.log("fromDateTime() <yyymmddhhmm>", yyyymmddhhmm, "<date>", t[0], "<time>", t[1])
  return ({ date: t[0], time: t[1] })
}

function pickDateTime(defaultValue = "") {
  return new Promise((resolve) => {
    const dialog = document.getElementById("dateModal");
    const input = document.getElementById("dateTimeInput");
    const cancelBtn = document.getElementById("cancelDateBtn");

    input.value = defaultValue; // Format attendu : "YYYY-MM-DDTHH:MM"
    dialog.showModal();

    // Si l'utilisateur clique sur Annuler
    cancelBtn.onclick = () => {
      dialog.close("");
    };

    // À la fermeture (validation, bouton Annuler ou touche Échap)
    dialog.onclose = () => {
      // dialog.returnValue vaut "default" si validé via submit, sinon ""
      resolve(dialog.returnValue ? input.value : null);
    };
  });
}

export { diffWithNow, formatDuration, dateToString, getDurationFromNow, toDateTime, fromDateTime, pickDateTime }