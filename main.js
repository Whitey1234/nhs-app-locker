const {app,BrowserWindow,ipcMain,powerMonitor,globalShortcut}=require('electron')
const fs=require('fs'),path=require('path'),crypto=require('crypto'),win=require('./windows')
const test=process.argv.includes('--self-test')
const file=path.join(app.getPath('userData'),test?'qa-'+process.pid+'.json':'settings.json')
let cfg={sleep:false,mini:false,start:false},locked=false,main,dummy,previous=new Map(),timer,delay=0
const covers=new Map()
if(!test&&!app.requestSingleInstanceLock())app.quit()
else {
 app.on('second-instance',()=>main?.show())
 app.on('window-all-closed',()=>{})
 app.on('will-quit',()=>{clearInterval(timer);globalShortcut.unregisterAll()})
 app.whenReady().then(start).catch(fail)
}
function fail(e){console.error(e);if(test)fs.writeFileSync('result.txt',String(e.stack));app.exit(1)}
function create(cover){
 const w=new BrowserWindow({show:false,width:490,height:720,minWidth:cover?1:410,minHeight:cover?1:490,
 frame:!cover,movable:!cover,resizable:!cover,skipTaskbar:cover,autoHideMenuBar:true,
 backgroundColor:'#10161e',title:'NHS App Locker',webPreferences:{preload:path.join(__dirname,'preload.js'),sandbox:true,contextIsolation:true}})
 w.webContents.setWindowOpenHandler(()=>({action:'deny'}))
 w.webContents.on('will-navigate',e=>e.preventDefault())
 w.loadFile('index.html',{hash:cover?'cover':'home'})
 return w
}
function state(){return {locked,ready:!!cfg.hash,sleep:!!cfg.sleep,mini:cfg.mini,start:cfg.start,count:previous.size,login:!test&&app.getLoginItemSettings().openAtLogin}}
function notify(){main.webContents.send('update',state())}
function tick(){
 const now=win.scan(test?win.id(dummy):0)
 let change=now.size!==previous.size
 for(const [h,r] of now){
 const old=previous.get(h)
 if(cfg.hash&&!locked&&((cfg.start&&!old)||(cfg.mini&&r.mini&&old&&!old.mini))){locked=true;change=true}
 }
 previous=now
 for(const [h,w] of covers){
 if(!locked||!now.has(h)||w.isDestroyed()){covers.delete(h);if(!w.isDestroyed())w.destroy()}
 else if(now.get(h).mini&&w.isVisible())w.hide()
 }
 if(locked)for(const [h,r] of now){
 if(r.mini||r.w<=0||r.height<=0)continue
 let w=covers.get(h)
 if(!w){
 w=create(true);covers.set(h,w)
 w.on('close',e=>{if(locked)e.preventDefault()})
 }
 win.place(w,h,r)
 }
 if(change)notify()
}
function save(next){
 fs.mkdirSync(path.dirname(file),{recursive:true})
 fs.writeFileSync(file+'.tmp',JSON.stringify(next))
 fs.renameSync(file+'.tmp',file);cfg=next
}
function digest(p,s){return crypto.scryptSync(p,s,32)}
function action(op,data={}){
 if(op==='state')return state()
  if(op==='quit'){quit();return}
 if(op==='minimize'&&locked){
 for(const h of covers.keys())win.minimize(h)
 return state()
 }
 if(op==='unlock'||(op==='password'&&cfg.hash)){
 if(Date.now()<delay)throw Error('Please wait a second.')
 if(!cfg.hash||!crypto.timingSafeEqual(digest(data.old,cfg.salt),Buffer.from(cfg.hash,'hex'))){
 delay=Date.now()+1100;throw Error('Incorrect password.')
 }
 }
 if(op==='unlock')locked=false
 else if(locked)throw Error('Unlock first.')
 else if(op==='password'){
 if(typeof data.pass!=='string'||data.pass.length<8||data.pass!==data.repeat)throw Error('Enter matching passwords of 8+ characters.')
 const salt=crypto.randomBytes(16).toString('hex')
 save({...cfg,salt,hash:digest(data.pass,salt).toString('hex')})
 }else if(!cfg.hash)throw Error('Set your password first.')
 else if(op==='lock')locked=true
 else if(op==='sleep'||op==='mini'||op==='start')save({...cfg,[op]:!!data.on})
 else if(op==='login'&&!test)app.setLoginItemSettings({openAtLogin:!!data.on})
 tick();notify();return state()
}
function quit(){locked=false;clearInterval(timer);for(const w of covers.values())if(!w.isDestroyed())w.destroy();app.exit(0)}
async function start(){
 if(fs.existsSync(file))cfg=JSON.parse(fs.readFileSync(file,'utf8'))
 ipcMain.handle('action',(e,op,data)=>{
 if(e.sender!==main.webContents&&![...covers.values()].some(w=>w.webContents===e.sender))return
 try{return action(op,data)}catch(err){return {error:err.message}}
 })
 main=create(false)
 const {Tray,Menu}=require('electron')
 const icon=await app.getFileIcon(process.execPath,{size:'small'})
 const tray=app.nhsTray=new Tray(icon)
 tray.setToolTip('NHS App Locker - running')
 function openDashboard(){if(main.isMinimized())main.restore();main.show();main.focus()}
 tray.on('click',openDashboard)
 tray.setContextMenu(Menu.buildFromTemplate([
 {label:'Open NHS App Locker',click:openDashboard},
 {label:'Lock now',click:()=>{if(cfg.hash&&!locked)action('lock');else openDashboard()}},
 {type:'separator'},{label:'Exit and remove covers',click:quit}
 ]))
 let exiting=false
 app.on('before-quit',()=>{exiting=true;locked=false})
 main.on('close',e=>{
 if(exiting)return
 e.preventDefault()
 main.webContents.send('reset')
 main.hide()
 })
 function lockForSleep(){
   if(!cfg.sleep || !cfg.hash)return
   locked=true
   main.webContents.send('reset')
   for(const w of covers.values())if(!w.isDestroyed())w.webContents.send('reset')
   tick()
   notify()
 }
 powerMonitor.on('suspend',lockForSleep)
 powerMonitor.on('resume',lockForSleep)
 if(test)return verify()
 main.show()
 globalShortcut.register('Control+Alt+Shift+F12',quit)
 tick();timer=setInterval(tick,150)
}
async function verify(){
 const assert=require('assert/strict'),wait=ms=>new Promise(r=>setTimeout(r,ms))
 dummy=new BrowserWindow({title:'NHS Test',width:620,height:520})
 await dummy.loadURL('data:text/html,<title>NHS Test</title>Locker test')
 dummy.show();await wait(1100);tick();assert.equal(previous.size,1,JSON.stringify([dummy.isVisible(),dummy.getTitle(),win.id(dummy)]))
 main.show();main.close();await wait(400);assert(!main.isDestroyed()&&!main.isVisible());assert(!app.nhsTray.isDestroyed())
 const pass=crypto.randomBytes(12).toString('hex')
 action('password',{pass,repeat:pass});action('mini',{on:true})
 dummy.minimize();await wait(550);tick();assert(locked)
 dummy.restore();await wait(700);tick();await wait(900)
 const w=covers.get(win.id(dummy));assert(w.isVisible())
 assert(await w.webContents.executeJavaScript("!!document.querySelector('#old') && !document.querySelector('#old').hidden"))
 assert.throws(()=>action('unlock',{old:'wrong'}));await wait(1200)
 await w.webContents.executeJavaScript("document.querySelector('#old').value='"+pass+"';document.querySelector('form').requestSubmit()").catch(()=>{})
 await wait(600);assert.equal(covers.size,0);assert(!locked)
 const replacement=crypto.randomBytes(12).toString('hex')
 action('password',{old:pass,pass:replacement,repeat:replacement})
 assert(!fs.readFileSync(file,'utf8').includes(replacement))
 action('mini',{on:false});dummy.minimize();await wait(500);tick();assert(!locked)
 dummy.restore();await wait(500);action('start',{on:true});dummy.destroy();await wait(300)
dummy=new BrowserWindow({title:'Reopened Test',width:620,height:520})
await dummy.loadURL('data:text/html,<title>Reopened Test</title>Reopened')
dummy.show();await wait(700);tick();await wait(600);assert(locked);assert(covers.get(win.id(dummy)).isVisible())
 action('unlock',{old:replacement});powerMonitor.emit('suspend');powerMonitor.emit('resume');assert(!locked)
await main.webContents.executeJavaScript("document.querySelector('#sleep').click()")
await wait(400)
assert(state().sleep && JSON.parse(fs.readFileSync(file)).sleep)
powerMonitor.emit('suspend');assert(locked && covers.size===1)
powerMonitor.emit('resume');assert(locked && covers.size===1)
action('unlock',{old:replacement})
powerMonitor.emit('resume');assert(locked && covers.size===1)
action('unlock',{old:replacement})
action('sleep',{on:false});powerMonitor.emit('resume');assert(!locked)
action('lock');assert(locked)
 fs.unlinkSync(file);fs.writeFileSync('result.txt','PASS SLEEP AND RESUME');quit()
}




