import { createElement } from "../utils/createElement.mjs";


class ColorPicker {

  constructor(containerSelector, options = {}) {
    //this.container = document.querySelector(containerSelector);
    this.container = document.getElementById(containerSelector)
    if (!this.container) {
      throw new Error(`Conteneur introuvable : ${containerSelector}`);
    }

    // Palette par défaut (16 couleurs)
    this.colors = options.colors || [
      '#FFFFFF', '#FF5733', '#FF8D1A', '#FFC300', '#DAF7A6',
      '#33FF57', '#33FFBD', '#33DBFF', '#3375FF',
      '#581845', '#900C3F', '#C70039', '#FF33A8',
      '#BDBDBD', '#616161', '#212121'
    ];

    this.defaultColor = options.defaultColor || this.colors[0];
    this.selectedColor = options.defaultColor || this.colors[0];
    this.name = options.name
    this.onChange = options.onChange || (() => { });
    this.init();
  }

  //---------------------------------------------------------------------------------------
  init() {
    this.container.classList.add('color-grid');
    console.log("ColorPicker name ", this.name)

    this.render();
    // Déclenche le callback initial avec la couleur par défaut
    this.onChange(this.selectedColor);
  }

  //---------------------------------------------------------------------------------------
  render() {
    this.container.innerHTML = '';
    this.container.appendChild(createElement("div", {
      children: [
        createElement("b", {
          innerHTML: 'Color'
        }),
        createElement("br", {})
      ]
    }))
    if (this.name) {
      console.log("ColorPicker name input hidden", this.name)
      this.hiddenInput = document.createElement('input');
      this.hiddenInput.type = 'hidden';
      this.hiddenInput.name = this.name;
      this.hiddenInput.value = this.selectedColor;
      this.container.appendChild(this.hiddenInput);
    }
    this.colors.forEach((color) => {
      const swatch = document.createElement('div');
      swatch.classList.add('color-swatch');
      swatch.style.backgroundColor = color;
      swatch.dataset.color = color;

      if (color.toLowerCase() === this.defaultColor.toLowerCase()) {
        swatch.classList.add('default');
        swatch.title = 'Couleur par défaut';
      }

      if (color.toLowerCase() === this.selectedColor.toLowerCase()) {
        swatch.classList.add('selected');
      }

      swatch.addEventListener('click', () => this.selectColor(color));
      this.container.appendChild(swatch);
    });
  }

  //---------------------------------------------------------------------------------------
  selectColor(color) {
    this.selectedColor = color;
    if (color === '#FFFFFF') {
      color = -1
    }
    if (this.hiddenInput) {
      this.hiddenInput.value = color;
    }

    // Mise à jour visuelle
    const swatches = this.container.querySelectorAll('.color-swatch');
    swatches.forEach(swatch => {
      swatch.classList.toggle('selected', swatch.dataset.color === color);
    });

    // Exécution du callback
    this.onChange(this.selectedColor);
  }

  //---------------------------------------------------------------------------------------
  reset() {
    this.selectColor(this.defaultColor);
  }

  //---------------------------------------------------------------------------------------
  getValue() {
    return this.selectedColor;
  }
}

export { ColorPicker }

