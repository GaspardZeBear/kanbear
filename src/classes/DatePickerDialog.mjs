class DatePickerDialog {
  constructor(title = "Pick date and time (tomorrow)") {
    this.dialog = document.createElement("dialog");
    this.dialog.className = "dp-modal";

    const form = document.createElement("form");
    form.method = "dialog";
    form.className = "dp-content";

    this.titleEl = document.createElement("h3");
    this.titleEl.className = "dp-title";
    this.titleEl.textContent = title;

    this.input = document.createElement("input");
    this.input.type = "datetime-local";
    this.input.className = "dp-input";
    this.input.required = true;

    const hint = document.createElement("small");
    hint.className = "dp-hint";
    hint.textContent = "Choose data and time and validate.";

    const actions = document.createElement("div");
    actions.className = "dp-actions";

    const cancelBtn = document.createElement("button");
    cancelBtn.type = "button";
    cancelBtn.className = "dp-btn dp-btn-cancel";
    cancelBtn.textContent = "Cancel";
    cancelBtn.addEventListener("click", () => this.dialog.close(""));

    const confirmBtn = document.createElement("button");
    confirmBtn.type = "submit";
    confirmBtn.value = "confirm";
    confirmBtn.className = "dp-btn dp-btn-confirm";
    confirmBtn.textContent = "Validate";

    actions.append(cancelBtn, confirmBtn);
    form.append(this.titleEl, this.input, hint, actions);
    this.dialog.appendChild(form);
    document.body.appendChild(this.dialog);
  }

  /**
   * Retourne la date/heure locale courante au format "YYYY-MM-DDTHH:MM"
   */
  #getCurrentLocalInputFormat() {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1); // Ajoute 1 jour (gère automatiquement les fins de mois/d'année)
    tomorrow.setMinutes(tomorrow.getMinutes() - tomorrow.getTimezoneOffset());
    return tomorrow.toISOString().slice(0, 16);
  }

  /**
   * Ouvre la modale (initialisée à maintenant si sqliteDefaultValue est vide)
   * et retourne une date SQLite ("YYYY-MM-DD HH:MM:SS") ou null
   */
  prompt(sqliteDefaultValue = "", customTitle = null) {
    if (customTitle) {
      this.titleEl.textContent = customTitle;
    }

    if (sqliteDefaultValue) {
      // Prend les 16 premiers caractères ("YYYY-MM-DDTHH:MM")
      this.input.value = sqliteDefaultValue.replace(" ", "T").slice(0, 16);
    } else {
      this.input.value = this.#getCurrentLocalInputFormat();
    }

    this.dialog.showModal();

    return new Promise((resolve) => {
      this.dialog.addEventListener(
        "close",
        () => {
          if (this.dialog.returnValue !== "confirm" || !this.input.value) {
            resolve(null);
            return;
          }

          const sqliteDate = this.input.value.replace("T", " ") + ":00";
          resolve(sqliteDate);
        },
        { once: true }
      );
    });
  }

  destroy() {
    this.dialog.remove();
  }
}


export { DatePickerDialog }
