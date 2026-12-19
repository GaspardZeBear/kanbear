
import { Assignee } from "./Assignee.mjs";

class AssigneePickerDialog {
    constructor(title = "Choose an assignee") {
        this.dialog = document.createElement("dialog");
        this.dialog.className = "ap-modal";

        const form = document.createElement("form");
        form.method = "dialog";

        this.titleEl = document.createElement("h3");
        this.titleEl.textContent = title;

        this.selectContainer = document.createElement("div");

        const actions = document.createElement("div");

        const cancelBtn = document.createElement("button");
        cancelBtn.type = "button";
        cancelBtn.textContent = "Annuler";
        cancelBtn.addEventListener("click", () => this.dialog.close(""));

        const confirmBtn = document.createElement("button");
        confirmBtn.type = "submit";
        confirmBtn.value = "confirm";
        confirmBtn.textContent = "Valider";

        actions.append(cancelBtn, confirmBtn);
        form.append(this.titleEl, this.selectContainer, actions);
        this.dialog.appendChild(form);
        document.body.appendChild(this.dialog);
    }

    //---------------------------------------------------------------------------------------
    async prompt(task, boxName = "assigneeSelect", customTitle = null) {
        if (customTitle) {
            this.titleEl.textContent = customTitle;
        }

        let assignee
        const onselect = (ev) => {
            assignee = ev
            //console.log("AssigneePickerDialog onSelect ", selectEl)
            //console.log("AssigneePickerDialog onSelect ev", ev)
            //this.dialog.close("confirm");
        }
        const selectEl = await Assignee.buildAssigneesSelectBox(boxName, task, onselect);

        // Déclenche immédiatement la validation et la fermeture dès qu'une option est choisie

        this.selectContainer.replaceChildren(selectEl);
        this.dialog.showModal();

        // Attend la fermeture (via 'change', bouton Annuler ou touche Échap)
        /*
        await new Promise((resolve) => {
          this.dialog.addEventListener("close", resolve, { once: true });
            });
        return this.dialog.returnValue === "confirm" ? selectEl.value : null;
        */
        return new Promise((resolve) => {
            this.dialog.addEventListener(
                "close",
                () => {
                    if (this.dialog.returnValue !== "confirm" || !assignee) {
                        resolve(null);
                        return;
                    }

                    resolve(assignee);
                },
                { once: true }
            );
        });
    }

    //---------------------------------------------------------------------------------------
    destroy() {
        this.dialog.remove();
    }
}

export { AssigneePickerDialog }
