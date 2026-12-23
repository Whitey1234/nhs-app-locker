const el=s=>document.querySelector(s),cover=location.hash==='#cover'
let state,edit=false,mode
function render(s){
 state=s
 const prev=mode
 mode=cover||s.locked?'unlock':!s.ready||edit?'password':'lock'
 const setup=mode==='password',dashboard=mode==='lock'
 if(prev!==mode){el('form').reset();el('#error').textContent=''}
 el('main').hidden=false
 el('h1').textContent=dashboard?'Visual Studio Code':setup?(s.ready?'Change password':'Create a password'):'VS Code is covered by NHS'
 el('#note').textContent=dashboard?s.count+' windows detected | All windows lock together':setup?'Choose a separate password for this device.':'Enter your password to remove the privacy screen.'
 el('section').hidden=!dashboard
 for(const id of ['mini','start','sleep','login'])el('#'+id).checked=s[id]
 el('#old').hidden=dashboard||!s.ready
 el('#pass').hidden=el('#repeat').hidden=!setup
 el('.primary').textContent=dashboard?'Lock now':setup?'Save password':'Unlock'
 el('#change').hidden=!s.ready||mode==='unlock'
 el('#change').textContent=setup?'Cancel':'Change password'
 if(prev!==mode&&!dashboard)el(s.ready?'#old':'#pass').focus()
}
async function send(op,d){
 const s=await locker.send(op,d)
 if(!s)return
 if(s.error){render(state);el('#error').textContent=s.error;return}
 if(op==='password')edit=false
 render(s)
}
el('form').onsubmit=e=>{e.preventDefault();send(mode,{old:el('#old').value,pass:el('#pass').value,repeat:el('#repeat').value})}
el('#change').onclick=()=>{edit=!edit;render(state)}
el('#exit').onclick=()=>{if(confirm('Exit NHS App Locker and remove all covers?'))send('quit')}
for(const box of document.querySelectorAll('input[type=checkbox]'))box.onchange=()=>send(box.id,{on:box.checked})
el('#minimize').hidden=!cover;el('#minimize').onclick=()=>send('minimize');locker.update(render);send('state')


