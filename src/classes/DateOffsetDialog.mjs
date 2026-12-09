export class DateOffsetDialog {
  constructor(dialogSelector = '#offsetDialog') {
    this.dialog = document.querySelector(dialogSelector);
    this.form = this.dialog.querySelector('form');
    this.input = this.dialog.querySelector('input');
    this.errorMsg = this.dialog.querySelector('.error-msg, #offsetError');
    this.cancelBtn = this.dialog.querySelector('.btn-cancel, #cancelOffset');

    this.offset = null;
    this.lastInput = ''; // Mémorise la dernière saisie valide
    this._resolve = null;
    this._bindEvents();
  }

  _bindEvents() {
    if (this.cancelBtn) {
      this.cancelBtn.addEventListener('click', () => this._close(false));
    }

    this.dialog.addEventListener('cancel', (e) => {
      e.preventDefault();
      this._close(false);
    });

    this.form.addEventListener('submit', (e) => {
      e.preventDefault();
      this._handleSubmit();
    });
  }

  _handleSubmit() {
    const raw = this.input.value.trim().toLowerCase();

    if (raw === '') {
      this.lastInput = '';
      this.offset = { months: 0, days: 0, hours: 0, isNow: true };
      this._close(true);
      return;
    }

    const regex = /^([+-])?(?:(\d+)m)?(?:(\d+)d)?(?:(\d+)h)?$/;

    if (!regex.test(raw) || !/[mdh]/.test(raw)) {
      if (this.errorMsg) {
        this.errorMsg.textContent = 'Format invalide (ex: +2m5d12h, 3d, -4h ou vide pour maintenant).';
        this.errorMsg.style.display = 'block';
      }
      return;
    }

    const [, signStr, m, d, h] = raw.match(regex);
    const sign = signStr === '-' ? -1 : 1;

    this.lastInput = raw;
    this.offset = {
      months: (parseInt(m, 10) || 0) * sign,
      days:   (parseInt(d, 10) || 0) * sign,
      hours:  (parseInt(h, 10) || 0) * sign,
      isNow:  false
    };

    this._close(true);
  }

  _close(isConfirmed) {
    this.dialog.close();
    if (this._resolve) {
      this._resolve(isConfirmed);
      this._resolve = null;
    }
  }

  /**
   * Ouvre la modale pré-remplie avec la dernière saisie valide
   * @returns {Promise<boolean>}
   */
  prompt() {
    this.offset = null;
    this.input.value = this.lastInput;
    if (this.errorMsg) this.errorMsg.style.display = 'none';

    this.dialog.showModal();
    this.input.focus();
    this.input.select(); // Sélectionne le texte pour pouvoir le remplacer d'un coup

    return new Promise((resolve) => {
      this._resolve = resolve;
    });
  }

  /**
   * Applique l'offset mémorisé à la date fournie
   * @param {string} dateStr - Date au format "YYYY-MM-DD HH:MM:SS"
   * @returns {string}
   */
  applyOffset(dateStr = '') {
    if (!this.offset) return dateStr;

    const d = (!this.offset.isNow && dateStr && dateStr.trim())
      ? new Date(dateStr.trim().replace(' ', 'T'))
      : new Date();

    d.setMonth(d.getMonth() + this.offset.months);
    d.setDate(d.getDate() + this.offset.days);
    d.setHours(d.getHours() + this.offset.hours);

    return new Date(d.getTime() - d.getTimezoneOffset() * 60000)
      .toISOString()
      .slice(0, 19)
      .replace('T', ' ');
  }
}
