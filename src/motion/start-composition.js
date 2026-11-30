import {START_SIGNAL} from './start-signal.js';

// These functions are serialized into JSX and must use ExtendScript's ES3 syntax.
function signalFootage(encoded){
  var directory=File($.fileName).parent;
  var original=new File(directory.parent.fsName+'/assets/grid-signal.png');
  if(original.exists)return app.project.importFile(new ImportOptions(original));
  var companion=new File(directory.fsName+'/grid-signal.png');
  if(companion.exists)return app.project.importFile(new ImportOptions(companion));
  if(encoded){
    // Persist beside the user's script so a saved AEP can relink on the next session.
    var expected=encoded.length*3/4-(encoded.slice(-2)==='=='?2:encoded.slice(-1)==='='?1:0);
    var file=new File(directory.fsName+'/SLOT08-semaforo-'+expected+'.png');
    if(!file.exists){
      try{
        file.encoding='BINARY';
        if(file.open('w')){
          var chars='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/',chunk='';
          try{
            for(var i=0;i<encoded.length;i+=4){
              var a=chars.indexOf(encoded.charAt(i)),b=chars.indexOf(encoded.charAt(i+1));
              var c=chars.indexOf(encoded.charAt(i+2)),d=chars.indexOf(encoded.charAt(i+3));
              chunk+=String.fromCharCode((a<<2)|(b>>4));
              if(c>=0)chunk+=String.fromCharCode(((b&15)<<4)|(c>>2));
              if(d>=0)chunk+=String.fromCharCode(((c&3)<<6)|d);
              if(chunk.length>=8192){file.write(chunk);chunk='';}
            }
            if(chunk)file.write(chunk);
          }finally{file.close();}
        }
      }catch(ioError){}
    }
    if(file.exists&&file.length===expected)return app.project.importFile(new ImportOptions(file));
  }
  var selected=File.openDialog('Seleziona grid-signal.png, disponibile in Studio video sotto il pulsante JSX.');
  return selected?app.project.importFile(new ImportOptions(selected)):null;
}
function buildStartComposition(timing,encoded){
  var footage=signalFootage(encoded);
  if(!footage)return null;
  var width=footage.width,height=footage.height/2;
  var comp=app.project.items.addComp('Semaforo / cinque ottiche',width,height,1,timing.duration+timing.release,60);
  // PNGs imported as stills use the user's preferred duration, which can be short.
  var base=comp.layers.add(footage,comp.duration);
  base.name='Corpo e ottiche spente';
  base.property('ADBE Transform Group').property('ADBE Anchor Point').setValue([0,0]);
  base.property('ADBE Transform Group').property('ADBE Position').setValue([0,0]);
  for(var i=0;i<timing.lamps;i++){
    var layer=comp.layers.add(footage,comp.duration);
    layer.name='Ottica '+(i+1);
    var transform=layer.property('ADBE Transform Group');
    transform.property('ADBE Anchor Point').setValue([0,0]);
    transform.property('ADBE Position').setValue([0,-height]);
    var left=i*width/timing.lamps,right=(i+1)*width/timing.lamps;
    var path=new Shape();path.vertices=[[left,height],[right,height],[right,2*height],[left,2*height]];
    path.inTangents=path.outTangents=[[0,0],[0,0],[0,0],[0,0]];path.closed=true;
    var mask=layer.property('ADBE Mask Parade').addProperty('ADBE Mask Atom');
    mask.property('ADBE Mask Shape').setValue(path);
    layer.inPoint=i*timing.interval;layer.outPoint=timing.duration;
  }
  comp.markerProperty.setValueAtTime(timing.duration,new MarkerValue('Via / spegnimento'));
  return comp;
}
export function startFunctions(){
  return 'var startTiming='+JSON.stringify(START_SIGNAL)+';\n'+String(signalFootage)+'\n'+String(buildStartComposition)+'\n';
}
export function startTemplateScript(){
  return '// SLOT08 / Apri con File > Script > Esegui file di script.\n(function(){\n'+startFunctions()+
    "app.beginUndoGroup('SLOT08 / Semaforo');\ntry{if(!app.project)app.newProject();var comp=buildStartComposition(startTiming,'');if(comp)comp.openInViewer();}finally{app.endUndoGroup();}\n})();\n";
}
