import { Ref } from '../classes/Ref.mjs'
import { createElement } from './createElement.mjs';

//-----------------------------------------------------------------------------------------------------
function buildSelectEntityCheckbox({
  prefix = 'checkbox',
  project = undefined,
  swimlane = undefined,
  column = undefined,
  task = undefined
} = {}) {
  const checkBoxId = Ref.getRef(prefix, project?.id??"_", swimlane?.id??"_", task?.id??"_", column?.id??"_");
  return createElement("input", {
    type: "checkbox",
    id: checkBoxId,
    classes: ['taskCheckbox']
  }
  );
}


export {
  buildSelectEntityCheckbox,
}
