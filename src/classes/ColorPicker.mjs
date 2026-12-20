import { createElement } from "../utils/createElement.mjs";
import { Kontext } from "./Kontext.mjs";


class ColorPicker {

  constructor(containerSelector, options = {colors:Kontext.kanbearConfig.colors}) {
    //this.container = document.querySelector(containerSelector);
    this.container = document.getElementById(containerSelector)
    if (!this.container) {
      throw new Error(`Conteneur introuvable : ${containerSelector}`);
    }

    // Palette par défaut (16 couleurs)
    this.colors = options.colors 
    /*|| [
      '#FFFFFF', '#b1b1b1', '#5f5f5e', '#3a3a39', 
      '#a1f897', '#91ce80', '#9df98f', '#01f71a', 
      '#f3fa8c', '#f8dd5a', '#feb816', '#C70039', 
      '#bfe2fa', '#93ebfd', '#4dc3fe', '#7447fa'
    ];*/

    //this.defaultColor = options.defaultColor || this.colors[0];
    //this.selectedColor = options.defaultColor || this.colors[0];
    this.transparentValue = String(options.transparentValue ?? '-1');
    this.transparentLabel = options.transparentLabel || 'Transparent';
    this.name = options.name
    this.onChange = options.onChange || (() => { });
    const initial = options.defaultColor !== undefined
      ? String(options.defaultColor)
      : this.colors[0];

    this.isDefaultTransparent = initial === this.transparentValue;
    this.isTransparent = this.isDefaultTransparent;
    this.defaultColor = this.isDefaultTransparent ? this.colors[0] : initial;
    this.selectedColor = this.defaultColor;
    this.init();
  }

  //---------------------------------------------------------------------------------------
  init() {
    //this.container.classList.add('color-grid');
    //console.log("ColorPicker name ", this.name)
    this.container.innerHTML = '';
    this.checkboxEl = document.createElement('input');
    this.checkboxEl.type = 'checkbox';
    this.checkboxEl.checked = this.isTransparent;
    this.checkboxEl.addEventListener('change', (e) => {
      this.setTransparent(e.target.checked);
    });
    const label = document.createElement('label');
    label.classList.add('color-transparent-label');
    label.appendChild(this.checkboxEl);
    label.appendChild(document.createTextNode(this.transparentLabel));
    this.container.appendChild(label);

    this.gridEl = document.createElement('div');
    this.gridEl.classList.add('color-grid');
    this.container.appendChild(this.gridEl);
    // 2. Checkbox Transparent
    
    if (this.name) {
      console.log("ColorPicker name input hidden", this.name)
      this.hiddenInput = document.createElement('input');
      this.hiddenInput.type = 'hidden';
      this.hiddenInput.name = this.name;
      this.hiddenInput.value = this.selectedColor;
      this.container.appendChild(this.hiddenInput);
    }
    this.renderSwatches();
    this.syncState()
  }

//------------------------------------------------------------------------------------
renderSwatches() {
    this.gridEl.innerHTML = '';

    this.colors.forEach((color) => {
      const swatch = document.createElement('div');
      swatch.classList.add('color-swatch');
      swatch.style.backgroundColor = color;
      swatch.dataset.color = color;

      if (!this.isDefaultTransparent && color.toLowerCase() === this.defaultColor.toLowerCase()) {
        swatch.classList.add('default');
        swatch.title = 'Default color';
      }

      swatch.addEventListener('click', () => this.selectColor(color));
      this.gridEl.appendChild(swatch);
    });
    console.log("ColorPicker this.gridEl",this.gridEl)
  }

//--------------------------------------------------------------------------------------------
  selectColor(color) {
    this.selectedColor = color;
    this.isTransparent = false; // Décoche automatiquement "Transparent"
    this.syncState();
  }

  //---------------------------------------------------------------------------------
  syncState() {
    let currentValue = this.getValue();
    // Synchronisation de la checkbox et de la grille
    this.checkboxEl.checked = this.isTransparent;
    this.gridEl.classList.toggle('disabled', this.isTransparent);
    // Synchronisation de la sélection visuelle
    this.gridEl.querySelectorAll('.color-swatch').forEach((swatch) => {
      const isMatch = !this.isTransparent &&
        swatch.dataset.color.toLowerCase() === this.selectedColor.toLowerCase();
      swatch.classList.toggle('selected', isMatch);
    });

    // Synchronisation du champ de formulaire
    if (this.hiddenInput) {
      this.hiddenInput.value = currentValue;
    }
 
    if ( this.isTransparent ) {
      currentValue = ""
    }
    this.onChange(currentValue);
  }

  //-------------------------------------------------------------------------------
  setTransparent(flag) {
    this.isTransparent = Boolean(flag);
    this.syncState();
  }

  //---------------------------------------------------------------------------------------
  reset() {
    this.selectColor(this.defaultColor);
    this.isTransparent = this.isDefaultTransparent;
    this.syncState();
  }

  //---------------------------------------------------------------------------------------
  getValue() {
    return this.isTransparent ? this.transparentValue : this.selectedColor;
  }
}

export { ColorPicker }

