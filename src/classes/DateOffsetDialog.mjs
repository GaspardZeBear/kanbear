import { DateOffset } from './DateOffset.mjs'; // Adaptez le chemin si besoin

class DateOffsetDialog {
  constructor(dialogSelector = '#offsetDialog') {
    this.dialog = document.querySelector(dialogSelector);
    this.form = this.dialog.querySelector('form');
    this.input = this.dialog.querySelector('input');
    this.errorMsg = this.dialog.querySelector('.error-msg, #offsetError');
    this.cancelBtn = this.dialog.querySelector('.btn-cancel, #cancelOffset');

    this.dateOffset = null; // Contient l'instance de DateOffset validée
    this.lastInput = '';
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
    try {
      const offsetObj = new DateOffset(this.input.value);
      this.lastInput = offsetObj.raw;
      this.dateOffset = offsetObj;
      this._close(true);
    } catch (err) {
      if (this.errorMsg) {
        this.errorMsg.textContent = err.message;
        this.errorMsg.style.display = 'block';
      }
    }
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
    this.dateOffset = null;
    this.input.value = this.lastInput;
    if (this.errorMsg) this.errorMsg.style.display = 'none';

    this.dialog.showModal();
    this.input.focus();
    this.input.select();

    return new Promise((resolve) => {
      this._resolve = resolve;
    });
  }

  /**
   * Raccourci pratique pour appliquer directement l'offset issu du dialog
   * @param {string} dateStr
   * @returns {string}
   */
  applyOffset(dateStr = '') {
    if (!this.dateOffset) return dateStr;
    return this.dateOffset.apply(dateStr);
  }
}


export { DateOffsetDialog }
