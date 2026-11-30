import {chipFlight} from './impact-flight.js';

// Serialized into both the race export and the editable After Effects template.
export function buildImpactComposition() {
  var comp = app.project.items.addComp('SLOT08 / Frammenti al contatto', 560, 300, 1, .96, 60);
  var colors = [[.16,.19,.2], [.74,.79,.8], [1,.43,.12]];
  for (var i = 0; i < 7; i++) {
    var chip = comp.layers.addShape();
    chip.name = 'Frammento ' + (i+1);
    var group = chip.property('ADBE Root Vectors Group').addProperty('ADBE Vector Group');
    var paths = group.property('ADBE Vectors Group');
    var rect = paths.addProperty('ADBE Vector Shape - Rect');
    rect.property('ADBE Vector Rect Size').setValue([9+(i%3)*2,4+(i%2)]);
    rect.property('ADBE Vector Rect Roundness').setValue(1.25);
    var fill = paths.addProperty('ADBE Vector Graphic - Fill');
    fill.property('ADBE Vector Fill Color').setValue(colors[i%3]);
    var transform = chip.property('ADBE Transform Group');
    var times = [], positions = [], rotations = [], opacity = [];
    for (var frame = 0; frame <= 57; frame += 1) {
      var t = frame / 60;
      var p = chipFlight(i,t,2,{});
      times.push(t);
      positions.push([230+460*p.x,222-490*p.y+116*p.z]);
      rotations.push(p.rotation*180/Math.PI);
      opacity.push(p.fade*100);
    }
    transform.property('ADBE Position').setValuesAtTimes(times,positions);
    transform.property('ADBE Rotate Z').setValuesAtTimes(times,rotations);
    transform.property('ADBE Opacity').setValuesAtTimes(times,opacity);
    chip.motionBlur = true;
  }
  comp.motionBlur = true;
  return comp;
}

export const impactFunctions=()=>String(chipFlight)+'\n'+String(buildImpactComposition)+'\n';

export function impactTemplateScript(){
  return '// SLOT08 / File > Script > Esegui file di script\n(function(){\n'+impactFunctions()+
    "app.beginUndoGroup('SLOT08 / Frammenti');\ntry { if(!app.project)app.newProject(); buildImpactComposition().openInViewer(); } finally { app.endUndoGroup(); }\n})();\n";
}
