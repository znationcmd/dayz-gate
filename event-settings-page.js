module.exports = () => `<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>DAYZ GATE — Salons Discord</title><style>
:root{color-scheme:dark}body{font-family:system-ui,sans-serif;background:#101014;color:#f5f5f5;max-width:640px;margin:36px auto;padding:0 18px}
h1{color:#e94250}label{display:block;margin:20px 0 7px;font-weight:650}select,button{box-sizing:border-box;width:100%;padding:14px;background:#23232c;color:white;border:1px solid #52525d;border-radius:10px;font-size:16px}
button{background:#a92234;border:0;margin-top:24px;cursor:pointer;font-weight:700}
small{color:#bcbcc5}.fixed{border:1px solid #5a3139;border-radius:12px;padding:14px;margin:22px 0}#status{margin-top:14px}
</style></head><body><h1>DAYZ GATE</h1><p>Choisis les salons de ton Discord pour les annonces automatiques.</p>
<div class="fixed"><strong>🔒 Bannière officielle fixe</strong><p>La même image DAYZ GATE est utilisée pour les arrivées, départs et journaux. Elle ne peut pas être remplacée ici.</p></div>
<form id="settings"><label for="welcome">🟢 Salon de bienvenue</label><select id="welcome"></select>
<label for="leave">🔴 Salon des départs</label><select id="leave"></select>
<label for="logs">📋 Salon des logs</label><select id="logs"></select>
<button type="submit">Enregistrer les salons</button></form><p id="status" role="status"></p>
<script>
const status=document.querySelector('#status'),fields=['welcome','leave','logs'];
async function load(){
 const response=await fetch('/api/dayz-gate/event-channels',{credentials:'same-origin'});
 if(!response.ok)throw Error((await response.json().catch(()=>({}))).error||'Connexion requise');
 const data=await response.json();
 for(const field of fields){
  const select=document.getElementById(field);
  select.replaceChildren(new Option('— Désactivé —',''));
  for(const channel of data.channels)select.add(new Option('# '+channel.name,channel.id));
  select.value=data.selected?.[field]||'';
 }
}
load().catch(error=>{status.textContent='❌ '+error.message});
document.getElementById('settings').addEventListener('submit',async event=>{
 event.preventDefault();status.textContent='Enregistrement…';
 try{
  const body=Object.fromEntries(fields.map(field=>[field,document.getElementById(field).value]));
  const response=await fetch('/api/dayz-gate/event-channels',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'same-origin',body:JSON.stringify(body)});
  const data=await response.json();if(!response.ok)throw Error(data.error||'Échec');
  status.textContent='✅ Salons enregistrés pour ce Discord.';
 }catch(error){status.textContent='❌ '+error.message}
});
</script></body></html>`;