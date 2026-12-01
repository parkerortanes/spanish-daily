'use strict';
function setupBackup(){
 const section=document.querySelector('#backup');
 const add=(tag,value)=>{const el=document.createElement(tag);el.textContent=value;section.append(el);return el;};
 add('h2','Backup');
 const status=add('p','Export a file to keep on your device. Import replaces all saved progress.');status.setAttribute('role','status');
 const exportButton=add('button','Export progress');exportButton.type='button';
 exportButton.onclick=async()=>{
  try{
   const json=Backup.exportState(await store.read(),new Date());
   const url=URL.createObjectURL(new Blob([json],{type:'application/json'}));
   const link=document.createElement('a');link.href=url;link.download='spanish-learning-'+Session.localDate()+'.json';link.click();
   setTimeout(()=>URL.revokeObjectURL(url),1000);status.textContent='Progress exported. Keep this file on your device.';
  }catch(error){status.textContent=error.message;}
 };
 const label=add('label','Import progress '),input=document.createElement('input');input.type='file';input.accept='.json,application/json';label.append(input);
 const confirm=add('button','Replace my saved progress');confirm.type='button';confirm.hidden=true;
 const cancel=add('button','Cancel import');cancel.type='button';cancel.hidden=true;
 let pending=null;
 function reset(){pending=null;confirm.hidden=true;cancel.hidden=true;input.value='';}
 cancel.onclick=()=>{reset();status.textContent='Import cancelled. Saved progress is unchanged.';};
 input.onchange=async()=>{
  pending=null;confirm.hidden=true;cancel.hidden=true;
  try{
   const file=input.files[0];if(!file)return;
   if(file.size>5*1024*1024)throw Error('Backup file is too large (maximum 5 MB).');
   const parsed=Backup.parseBackup(await file.text()),current=await store.read();
   pending=parsed;
   status.textContent='Replace '+current.cards.length+' current cards and '+current.history.length+' completed days with '+parsed.state.cards.length+' cards, '+parsed.state.history.length+' completed days and '+(parsed.state.known||[]).length+' known items from '+parsed.exportedAt+'?';
   confirm.hidden=false;cancel.hidden=false;
  }catch(error){reset();status.textContent=error.message;}
 };
 confirm.onclick=async()=>{
  if(!pending)return;
  if(appBusy){status.textContent='Please finish the current action, then confirm the import again.';return;}
  app.inert=true;confirm.disabled=true;input.disabled=true;cancel.disabled=true;
  try{
   // Validate again; only one write occurs after the entire replacement is ready.
   const replacement=Backup.importState(await store.read(),pending);
   await store.write(replacement);speaker.cancel();reset();await load();status.textContent='Progress restored.';
  }catch(error){status.textContent='Could not import: '+error.message;}
  finally{app.inert=false;confirm.disabled=false;input.disabled=false;cancel.disabled=false;}
 };
}
setupBackup();
