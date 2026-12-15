import { createElement } from '../utils/createElement.mjs'
async function selectBoxBuilder(params) {

  //console.log("selectBoxBuilder() <params>", params)
  let domId = params.domId
  let boxLabel = params.boxLabel
  let items = params.items
  let labelText = params.labelText
  let buttons = params.buttons ? params.buttons : []
  let klass = params.klass
  let selected = params.selected
  let selectedOption = params.selectedOption
  ////"filter-group") {

  //console.log("selectBoxBuilder", items)
  const itemDiv = document.createElement("div",{
    
  })
  const classes = klass.split(" ")
  for (let c of classes) {
    itemDiv.classList.add(c)
  }
  //const label = document.createElement(boxLabel)

  const label = document.createElement('label')
  label.setAttribute("for", boxLabel)

  // visible title
  label.innerHTML = labelText
  for (let button of buttons) {
    label.appendChild(button)
  }
  // label.innerHTML = labelText


  const select = createElement("select",{
    classes:["select-wrapper"]
  })

  select.setAttribute("name", boxLabel)
  if (domId && domId.length > 0) {
    select.setAttribute("id", domId)
  }

  const fakeOption = document.createElement('option')
  fakeOption.setAttribute("value", -items.length)
  //fakeOption.setAttribute("selected", "selected")
  fakeOption.innerHTML = '- No selection  -'
  select.appendChild(fakeOption)

  items.sort((a, b) => a.name.localeCompare(b.name)).forEach((item, idx) => {
    //console.log(item)
    const option = document.createElement('option')
    option.setAttribute("value", item.id)
    if (item.id == selectedOption) {
      option.setAttribute("selected", "")
    }
    if (item.name == selected) {
      option.setAttribute("selected", "")
    }
    option.setAttribute("name", item.name)
    if (item.inner) {
      option.innerHTML = item.inner
    } else {
      option.innerHTML = item.name
    }
    select.appendChild(option)
  })
  
  const filterId = `${domId}Filter`
  const filter = createElement("input", {
    id: filterId,
    type: 'text',
    placeholder: 'Search ...'
  })
  //const select = document.getElementById('mon-select');
  // Ouvre sur 5 lignes quand on interagit avec le champ ou le select

  
  const ouvrirListe = () => select.size = items.length+1;
  const fermerListe = () => select.size = 1;

  filter.addEventListener('focus', ouvrirListe);
  select.addEventListener('focus', ouvrirListe);

  // Referme quand on quitte les deux éléments ou après un choix
  select.addEventListener('change', fermerListe);
  select.addEventListener('blur', fermerListe);
  filter.addEventListener('blur', (e) => {
    if (e.relatedTarget !== select) fermerListe();
  });
  


  const options = Array.from(select.options); 
  filter.addEventListener('input', () => {
    const search = filter.value.toLowerCase();
    options.forEach(opt => {
      opt.hidden = !opt.text.toLowerCase().includes(search);
    });
  });
  itemDiv.appendChild(label)
  itemDiv.appendChild(filter)
  itemDiv.appendChild(select)

  //console.log("selectBoxBuilder() <itemDiv>",itemDiv)
  return (itemDiv)
}

//-------------------------------------------------------------------

async function colorBoxBuilder(params) {
  let colors = [
    { id: "red", name: "red", inner: "\u{1F7E5} red" },
    { id: "green", name: "green", inner: "\u{1F7E9}green" },
    { id: "blue", name: "blue", inner: "\u{1F7E6}blue" },
    { id: "purple", name: "purple", inner: "\u{1F7EA}purple" },
    { id: "orange", name: "orange", inner: "\u{1F7E7}orange" },
    { id: "yellow", name: "yellow", inner: "\u{1F7E8}yellow" },
  ]
  params["items"] = colors
  //console.log("colorBox <params>",params)
  let box = await selectBoxBuilder(params)

  return (box)
}

//---------------------------------------------------------------------------
async function buildColorSelectBox(selectedColor, name, labelText) {
  let color = colorBoxBuilder({
    domId: name,
    label: name,
    labelText: labelText,
    boxLabel: name,
    klass: 'filter-group',
    selected: selectedColor
  })
  return (color)
}



export { colorBoxBuilder, buildColorSelectBox, selectBoxBuilder }

