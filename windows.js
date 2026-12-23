const k=require('koffi'), u=k.load('user32.dll'), kernel=k.load('kernel32.dll')
const fn=(name,n,rest=[])=>u.func(name,'intptr_t',[...Array(n).fill('intptr_t'),...rest])
const next=fn('GetWindow',2), visible=fn('IsWindowVisible',1), iconic=fn('IsIconic',1),
top=fn('GetTopWindow',1), fg=fn('GetForegroundWindow',0), title=fn('GetWindowTextLengthW',1),
cls=fn('GetClassNameW',1,['void *','int']), rect=fn('GetWindowRect',1,['void *']),
pid=fn('GetWindowThreadProcessId',1,['void *']), owner=fn('SetWindowLongPtrW',3), pos=fn('SetWindowPos',7)
const open=kernel.func('OpenProcess','intptr_t',['int','int','int']),
close=kernel.func('CloseHandle','int',['intptr_t']),
path=kernel.func('QueryFullProcessImageNameW','int',['intptr_t','int','void *','void *'])
function code(h){
 const b=Buffer.alloc(2048), size=Buffer.alloc(4)
 if(b.toString('utf16le',0,cls(h,b,256)*2)!=='Chrome_WidgetWin_1')return false
 pid(h,size)
 const proc=open(4096,0,size.readUInt32LE())
 if(!proc)return false
 try{
 size.writeUInt32LE(1024)
 return !!path(proc,0,b,size)&&/\\Code\.exe$/i.test(b.toString('utf16le',0,2*size.readUInt32LE()))
 }finally{close(proc)}
}
function scan(test){
 const found=new Map(), seen=new Set()
 for(let h=top(0);h&&!seen.has(h)&&seen.size<4000;h=next(h,2)){
 seen.add(h)
 if(!visible(h)||!title(h)||(test?h!==test:!code(h))) continue
 const b=Buffer.alloc(16)
 if(rect(h,b)){
 const [x,y,r,d]=[0,4,8,12].map(i=>b.readInt32LE(i))
 found.set(h,{mini:!!iconic(h),x,y,w:r-x,height:d-y})
 }
 }
 return found
}
const id=w=>Number(w.getNativeWindowHandle().readBigUInt64LE())
function place(w,h,r){
 const a=id(w)
 if(next(a,4)!==h)owner(a,-8,h)
 pos(a,0,r.x,r.y,r.w,r.height,20)
 if(!w.isVisible())w.showInactive()
 if(fg()===h)w.focus()
}
const showAsync=fn('ShowWindowAsync',2)
module.exports={scan,place,id,minimize:h=>showAsync(h,6)}

