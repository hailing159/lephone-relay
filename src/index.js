/*跨域头：只允许你自己填写的站点域名访问*/
const cors=(env)=>({'Access-Control-Allow-Origin':env.ALLOWED_ORIGIN||'*','Access-Control-Allow-Headers':'Content-Type,Authorization','Access-Control-Allow-Methods':'GET,POST,PUT,DELETE,OPTIONS'});

/*统一JSON响应*/
const json=(env,data,status)=>new Response(JSON.stringify(data),{status:status||200,headers:Object.assign({'Content-Type':'application/json'},cors(env))});

/*入口：预检、健康检查、口令验证，然后转给唯一的Hub对象*/
export default{async fetch(request,env){if(request.method==='OPTIONS')return new Response(null,{status:204,headers:cors(env)});const url=new URL(request.url);if(url.pathname==='/health')return json(env,{ok:true});if(!env.AUTH_TOKEN||request.headers.get('Authorization')!=='Bearer '+env.AUTH_TOKEN)return json(env,{error:'unauthorized'},401);const hub=env.HUB.get(env.HUB.idFromName('main'));const resp=await hub.fetch(request);const out=new Response(resp.body,resp);Object.entries(cors(env)).forEach(([k,v])=>out.headers.set(k,v));return out;}};

/*Hub：保存各聊天的快照，POST /sync 写入，GET /status 查看*/
export class Hub{constructor(state,env){this.state=state;this.env=env;}async fetch(request){const url=new URL(request.url);const st=this.state.storage;if(request.method==='POST'&&url.pathname==='/sync'){const body=await request.json();if(!body||!body.chatId)return json(this.env,{error:'missing chatId'},400);await st.put('chat:'+body.chatId,{snapshot:body.snapshot||null,updatedAt:Date.now()});return json(this.env,{ok:true});}if(request.method==='GET'&&url.pathname==='/status'){const all=await st.list({prefix:'chat:'});const chats=[];all.forEach((v,k)=>chats.push({chatId:k.slice(5),updatedAt:v.updatedAt}));return json(this.env,{ok:true,chats:chats});}return json(this.env,{error:'not found'},404);}}
