'use strict';
const {getPasses}=require('./passes');
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const env=process.env, port=Number(env.PORT||8080),base=env.PUBLIC_ORIGIN||('https://'+(env.RAILWAY_PUBLIC_DOMAIN||'localhost')), secret=env.SESSION_SECRET||crypto.randomBytes(32).toString('hex');
const oauthReady=Boolean(env.DISCORD_CLIENT_ID&&env.DISCORD_CLIENT_SECRET&&env.SESSION_SECRET&&secret.length>=32);
const file=path.join(env.DATA_DIR||'/tmp','cmd-dayz-profiles.json');
let profiles={};try{profiles=JSON.parse(fs.readFileSync(file,'utf8'))}catch{}
const sign=x=>crypto.createHmac('sha256',secret).update(x).digest('base64url');
function pack(x){const s=Buffer.from(JSON.stringify(x)).toString('base64url');return s+'.'+sign(s)}
function unpack(x){try{const [p,s]=String(x).split('.');const a=Buffer.from(s),b=Buffer.from(sign(p));if(a.length!==b.length||!crypto.timingSafeEqual(a,b))return null;const v=JSON.parse(Buffer.from(p,'base64url'));return v.exp>Date.now()?v:null}catch{return null}}
const cookie=(r,k)=>(r.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(k+'='))?.slice(k.length+1);
const mkCookie=(k,v,age)=>k+'='+v+'; Path=/; HttpOnly; SameSite=Lax; '+(base.startsWith('https:')?'Secure; ':'')+'Max-Age='+age;
function json(res,obj,code=200){res.writeHead(code,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(obj))}
function redir(res,url, cookies=[]){res.writeHead(303,{'Location':url,'Set-Cookie':cookies,'Cache-Control':'no-store'});res.end()}
async function body(req){let raw='';for await(const s of req){raw+=s;if(raw.length>8192)throw Error('body too big')}return JSON.parse(raw)}
function list(raw){try{const v=JSON.parse(raw||'[]');return Array.isArray(v)?v:[]}catch{return []}}
const safeServer=s=>({name:String(s.name||'Serveur DayZ').slice(0,120),map:String(s.map||'').slice(0,60),platform:String(s.platform||'').slice(0,40),status:['online','offline'].includes(s.status)?s.status:'unknown',players:Number.isInteger(s.players)&&s.players>=0?s.players:null,slots:Number.isInteger(s.slots)&&s.slots>=0?s.slots:null});
let cached=null,cacheTime=0;
async function portal(){let servers=[],connected=false,serverError=false;
if(env.DAYZ_SERVER_FEED_URL){try{if(cached&&Date.now()-cacheTime<30000)servers=cached;else{const r=await fetch(env.DAYZ_SERVER_FEED_URL,{headers:env.DAYZ_SERVER_FEED_TOKEN?{Authorization:'Bearer '+env.DAYZ_SERVER_FEED_TOKEN}:{},signal:AbortSignal.timeout(6000)});if(!r.ok)throw Error('feed');const v=await r.json();const arr=Array.isArray(v)?v:v.servers;if(!Array.isArray(arr))throw Error('feed format');servers=arr.slice(0,100).map(safeServer);cached=servers;cacheTime=Date.now()}connected=true}catch{serverError=true}}
let discordInvite='';try{const u=new URL(env.DISCORD_INVITE||'');if(u.protocol==='https:'&&['discord.gg','discord.com'].includes(u.hostname))discordInvite=u.href}catch{}
return {connected,serverError,servers,shop:list(env.DAYZ_SHOP_JSON).slice(0,300).map(i=>({name:String(i.name||''),category:String(i.category||''),platform:String(i.platform||''),price:String(i.price??'—')})),discordInvite}}
const staticFiles={'/':['index.html','text/html; charset=utf-8'],'/manifest.webmanifest':['manifest.webmanifest','application/manifest+json'],'/sw.js':['sw.js','application/javascript'],'/icon.svg':['icon.svg','image/svg+xml'],'/playstation.webp':['playstation.webp','image/webp'],'/xbox-steam.webp':['xbox-steam.webp','image/webp'],'/app-icon-32.png':['app-icon-32.png','image/png'],'/app-icon-180.png':['app-icon-180.png','image/png'],'/app-icon-192.png':['app-icon-192.png','image/png'],'/app-icon-512.png':['app-icon-512.png','image/png'],'/app-icon-maskable.png':['app-icon-maskable.png','image/png'],'/offline.html':['offline.html','text/html; charset=utf-8']};
http.createServer(async(req,res)=>{res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('X-Frame-Options','DENY');res.setHeader('Referrer-Policy','same-origin');res.setHeader('Content-Security-Policy',"default-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; connect-src 'self'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'");
const u=new URL(req.url,'http://localhost'),route=u.pathname, user=unpack(cookie(req,'cmd_dayz_session'))?.user;
try{
if(req.method==='GET'&&staticFiles[route]){const [name,type]=staticFiles[route];res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-cache'});return res.end(fs.readFileSync(path.join(__dirname,name)))}
if(req.method==='GET'&&route==='/health')return json(res,{ok:true,app:'CMD EXTINCTION DAYZ'});
if(req.method==='GET'&&route==='/api/portal')return json(res,await portal());
if(req.method==='GET'&&route==='/api/passes'){const passes=await getPasses(String(u.searchParams.get('platform')||''),user);return passes?json(res,passes):json(res,{error:'Plateforme inconnue'},400)}
if(req.method==='GET'&&route==='/api/me')return json(res,{oauthReady,user:user||null,profile:user?(profiles[user.id]||{}):null});
if(req.method==='GET'&&route==='/auth/discord'){if(!oauthReady)return json(res,{error:'Discord non configuré'},503);const state=crypto.randomBytes(24).toString('base64url');const p=new URLSearchParams({client_id:env.DISCORD_CLIENT_ID,response_type:'code',redirect_uri:base+'/auth/discord/callback',scope:'identify',state});return redir(res,'https://discord.com/oauth2/authorize?'+p,[mkCookie('cmd_dayz_state',pack({state,exp:Date.now()+600000}),600)])}
if(req.method==='GET'&&route==='/auth/discord/callback'){const st=unpack(cookie(req,'cmd_dayz_state'));if(!oauthReady||!st||u.searchParams.get('state')!==st.state||!u.searchParams.get('code'))return json(res,{error:'Connexion Discord expirée ou invalide'},403);const t=await fetch('https://discord.com/api/oauth2/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({client_id:env.DISCORD_CLIENT_ID,client_secret:env.DISCORD_CLIENT_SECRET,grant_type:'authorization_code',code:u.searchParams.get('code'),redirect_uri:base+'/auth/discord/callback'}),signal:AbortSignal.timeout(8000)});if(!t.ok)throw Error('oauth');const token=await t.json();const response=await fetch('https://discord.com/api/users/@me',{headers:{Authorization:'Bearer '+token.access_token},signal:AbortSignal.timeout(8000)});if(!response.ok)throw Error('identity');const d=await response.json();if(!/^\d{15,22}$/.test(d.id))throw Error('id');return redir(res,'/#compte',[mkCookie('cmd_dayz_state','',0),mkCookie('cmd_dayz_session',pack({user:{id:d.id,name:String(d.global_name||d.username).slice(0,100)},exp:Date.now()+30*86400000}),30*86400)])}
if(req.method==='POST'&&req.headers.origin!==base)return json(res,{error:'Origine refusée'},403);
if(req.method==='POST'&&route==='/api/logout'){res.setHeader('Set-Cookie',mkCookie('cmd_dayz_session','',0));return json(res,{ok:true})}
if(req.method==='POST'&&route==='/api/profile'){if(!user)return json(res,{error:'Connexion requise'},401);if(!env.DATA_DIR)return json(res,{error:'Stockage persistant non configuré'},503);const b=await body(req);const p={};for(const k of ['psn','xbox','steam']){if(typeof b[k]!=='string'||b[k].length>64)return json(res,{error:'Identifiant invalide'},400);p[k]=b[k].trim()}if(p.steam&&!/^\d{17}$/.test(p.steam))return json(res,{error:'Steam64 invalide'},400);fs.mkdirSync(path.dirname(file),{recursive:true});const next={...profiles,[user.id]:p};fs.writeFileSync(file+'.tmp',JSON.stringify(next),{mode:0o600});fs.renameSync(file+'.tmp',file);profiles=next;return json(res,{ok:true})}
return json(res,{error:'Introuvable'},404)
}catch(e){console.error('Request failed',route,e.name);if(!res.headersSent)json(res,{error:'Service temporairement indisponible'},503);else res.end()}
}).listen(port,'0.0.0.0',()=>console.log('CMD EXTINCTION DAYZ listening on '+port));

