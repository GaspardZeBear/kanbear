
class DateOffset {
  /**
   * @param {string} offsetStr - Ex: "+2m5d12h", "-4h", ou "" pour maintenant
   */
  constructor(offsetStr = '') {
    this.raw = '';
    this.months = 0;
    this.days = 0;
    this.hours = 0;
    this.isNow = true;

    if (offsetStr !== null && offsetStr !== undefined) {
      this.parse(offsetStr);
    }
  }

  /**
   * Analyse et valide une chaîne d'offset. Lève une erreur si le format est invalide.
   * @param {string} offsetStr
   * @returns {DateOffset}
   */
  parse(offsetStr) {
    const raw = String(offsetStr).trim().toLowerCase();

    if (raw === '') {
      this.raw = '';
      this.months = 0;
      this.days = 0;
      this.hours = 0;
      this.isNow = true;
      return this;
    }

    const regex = /^([+-])?(?:(\d+)m)?(?:(\d+)d)?(?:(\d+)h)?$/;
    if (!regex.test(raw) || !/[mdh]/.test(raw)) {
      throw new Error('Format invalide (ex: +2m5d12h, 3d, -4h ou vide pour maintenant).');
    }

    const [, signStr, m, d, h] = raw.match(regex);
    const sign = signStr === '-' ? -1 : 1;

    this.raw = raw;
    this.months = (parseInt(m, 10) || 0) * sign;
    this.days   = (parseInt(d, 10) || 0) * sign;
    this.hours  = (parseInt(h, 10) || 0) * sign;
    this.isNow  = false;

    return this;
  }

  /**
   * Applique l'offset à la date fournie
   * @param {string} dateStr - Date au format "YYYY-MM-DD HH:MM:SS"
   * @returns {string}
   */
  apply(dateStr = '') {
    console.log("DateOffset apply dateStr",dateStr," this.months ",this.months)
    const d = (!this.isNow && dateStr && dateStr.trim())
      ? new Date(dateStr.trim().replace(' ', 'T'))
      : new Date();

    d.setMonth(d.getMonth() + this.months);
    d.setDate(d.getDate() + this.days);
    d.setHours(d.getHours() + this.hours);

    return new Date(d.getTime() - d.getTimezoneOffset() * 60000)
      .toISOString()
      .slice(0, 19)
      .replace('T', ' ');
  }
}

export { DateOffset }