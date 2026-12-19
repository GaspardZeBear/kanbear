
import { ColorPicker } from "./ColorPicker.mjs";

class ColorPickerDialog {
    constructor(title = "Pick a color") {
        this.dialog = document.createElement("dialog");
        this.dialog.className = "ap-modal";

        const form = document.createElement("form");
        form.method = "dialog";

        this.titleEl = document.createElement("h3");
        this.titleEl.textContent = title;

        document.getElementById("dynamicColorPicker")?.remove();
        this.colorContainer = document.createElement("div");
        this.colorContainer.setAttribute("id", "dynamicColorPicker");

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
        form.append(this.titleEl, this.colorContainer, actions);
        this.dialog.appendChild(form);
        document.body.appendChild(this.dialog);
    }

    //---------------------------------------------------------------------------------------
    async prompt(task, boxName = "colorPicker", customTitle = null) {
        if (customTitle) {
            this.titleEl.textContent = customTitle;
        }

        let pickedColor
        const selectEl = new ColorPicker("dynamicColorPicker", {
            //defaultColor : task.color,
            name: 'taskColor',
            onChange: (color) => {
                pickedColor = color
            }
        });

        // Déclenche immédiatement la validation et la fermeture dès qu'une option est choisie
        console.log("ColorPickerDialog this.gridEl",selectEl)
        //this.colorContainer.replaceChildren(selectEl);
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
                    if (this.dialog.returnValue !== "confirm" || !pickedColor) {
                        resolve(null);
                        return;
                    }
                    resolve(pickedColor);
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

export { ColorPickerDialog }
