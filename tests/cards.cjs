const assert=require('node:assert/strict'),{Readable}=require('node:stream')
const handler=require(process.cwd()+'/src/server/gifts').handleGift
process.env.SEND_CODE='A'.repeat(18);process.env.GIFT_KEY='B'.repeat(36)
let token
global.fetch=async(_,options)=>{token=JSON.parse(options.body).text.split('#gift=')[1];return {ok:true,json:async()=>({success:true,messageId:'demo'})}}
async function call(url,data){
const req=Readable.from([Buffer.from(JSON.stringify(data))])
Object.assign(req,{url,headers:{'content-type':'application/json'},socket:{},method:'POST'})
let status,body
await handler(req,{writeHead(s){status=s},end(v){body=JSON.parse(v)}})
return {status,body}
}
;(async()=>{
const text={title:'Hello',sender:'A',recipient:'B',message:'Hello',tagline:'Hey',letter:'Dear B'}
const send=gift=>call('/api/send',{to:'test@example.org',code:process.env.SEND_CODE,gift})
const stems=Array.from({length:12},(_,i)=>i%2?{flower:'roses',color:'red'}:{flower:'tulips',color:'blue'})
stems[0].color='#46ad8f'
stems[2].color='#B265E1'
for(const color of ['#abc','#12345678','red;','<script>',123]){
 assert.equal((await send({...text,flower:'roses',color})).status,400)
}
stems[1]={flower:'spiderlily',color:'red'}
stems[0].placement=[-85,120,35,62]
for(const placement of [[126,80,0,25],[1,1],[-1,80,10,91],['0',80,0,25]]){
 assert.equal((await send({...text,design:{wrap:0,stems:[{...stems[0],placement}]}})).status,400)
}
for(const design of [{wrap:5,stems},{wrap:1,stems:[]},{wrap:0,stems:[...stems,stems[0]]},{wrap:2,stems:[{}]}])assert.equal((await send({...text,design})).status,400)
for(const gift of [{...text,design:{wrap:4,stems}},{...text,...stems[2]}]){
assert.equal((await send(gift)).status,200)
assert.deepEqual((await call('/api/open',{token})).body,gift)
}
delete process.env.DB_HOST
process.env.LOCAL_FLOWERS_DB=':memory:'
const gift={...text,design:{wrap:1,stems},music:'data:audio/mpeg;base64,YQ==',scene:'moon',photos:['data:image/jpeg;base64,YQ==']}
const pond={...text,flower:'spiderlily',color:'#fc2442'}
const pondLink=await call('/api/create',{gift:pond})
const pondView=await call('/api/open',{token:pondLink.body.token})
assert.equal(pondView.body.flower,pond.flower)
assert.equal(pondView.body.color,pond.color)
assert.equal(pondView.body.message,pond.message)
const password='test pass'
const made=await call('/api/create',{gift,password})
assert.equal(made.status,200)
const auth={token:made.body.token,owner:made.body.owner}
assert.equal((await call('/api/open',{token:auth.token})).status,401)
assert.equal((await call('/api/open',{token:auth.token,password:'bad'})).status,403)
const view=await call('/api/open',{token:auth.token,password})
assert.equal(view.body.music,gift.music)
assert.deepEqual(view.body.design,gift.design)
assert.equal(view.body.lock,undefined)
assert.equal((await call('/api/manage',{...auth,owner:'bad'})).status,403)
assert.equal((await call('/api/manage',auth)).body.opened,false)
await call('/api/react',{token:auth.token,password,opened:true})
await call('/api/react',{token:auth.token,password,reaction:'♥'})
const status=await call('/api/manage',{...auth,changes:{...text,message:'New'}})
assert.equal(status.body.reaction,'♥')
assert.equal(status.body.opened,true)
assert.equal((await call('/api/open',{token:auth.token,password})).body.message,'New')
const gallery=await call('/api/community',{design:gift.design,letter:'Private'})
assert.deepEqual(gallery.body,[gift.design])
await call('/api/manage',{...auth,remove:true})
assert.equal((await call('/api/open',{token:auth.token,password})).status,404)
const direct={gift,email:true,to:'test2@example.org',code:process.env.SEND_CODE}
assert.equal((await call('/api/create',{...direct,code:'bad'})).status,403)
assert.equal((await call('/api/create',direct)).body.state,'accepted')
const scheduled=await call('/api/create',{...direct,due:Date.now()+60000})
assert.equal(scheduled.body.state,'scheduled')
const db=require('../src/server/store')
await db("UPDATE flower_cards SET due=1 WHERE state='scheduled'")
let deliveries=0
for(let i=0;i<2;i++)require('../src/server/cards').schedule(async(to,link)=>{
  assert.equal(to,direct.to);assert.equal(link,scheduled.body.link);deliveries++
})
await new Promise(resolve=>setTimeout(resolve,120))
assert.equal(deliveries,1)
console.log('Legacy links, password, editing, consent, templates, revocation and scheduling passed')
})()
