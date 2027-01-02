const crypto = require('node:crypto');
const query = require('./store');
const {promisify}=require('node:util');
const derive=promisify(crypto.scrypt);
const day=86400000;
const random=()=>crypto.randomBytes(24).toString('base64url');
const hash=value=>crypto.createHash('sha256').update(value).digest('hex');
const key=()=>Buffer.from(hash(process.env.GIFT_KEY),'hex');
function encrypt(obj) {
  const iv=crypto.randomBytes(12), cipher=crypto.createCipheriv('aes-256-gcm',key(),iv);
  return Buffer.concat([iv,cipher.update(JSON.stringify(obj)),cipher.final(),cipher.getAuthTag()]).toString('base64');
}
function decrypt(data) {
  const bytes=Buffer.from(data,'base64');
  const cipher=crypto.createDecipheriv('aes-256-gcm',key(),bytes.subarray(0,12));
  cipher.setAuthTag(bytes.subarray(-16));
  return JSON.parse(Buffer.concat([cipher.update(bytes.subarray(12,-16)),cipher.final()]).toString());
}
function extras(gift, input) {
  if(!gift) return false;
  for(const [name,options] of Object.entries({
    scene:['stars','moon','sunset','sakura'], paper:['cream','rose','sage'],
    writing:['classic','script','typewriter'],seal:['heart','flower','star']
  })) {
    gift[name]=input[name] ?? options[0];
    if(!options.includes(gift[name]))return false;
  }
  if(!Array.isArray(input.photos??[]) || input.photos?.length>3)return false;
  gift.photos=input.photos??[];
  const valid=(s,re)=>typeof s==='string' && re.test(s);
  if(gift.photos.some(s=>!valid(s,/^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/)))return false;
  for(const name of ['music','voice']){
    if(input[name]){
      if(!valid(input[name],/^data:audio\/(mpeg|wav|ogg|mp4|webm);base64,[A-Za-z0-9+/]+=*$/))return false;
      gift[name]=input[name];
    }
  }
  return true;
}
function linkFor(id){
  const site=new URL(process.env.PUBLIC_URL||'https://ph4txzh-0x0.xyz/');
  if(site.protocol!=='https:'||site.username||site.password)throw Error('Invalid public URL');
  return site.origin+'/#gift=v2.'+id;
}
async function deliver(id,to,email) {
  let state='accepted';
  try { await email(to,linkFor(id)); } catch {state='unconfirmed'}
  await query('UPDATE flower_cards SET state=?,destination=NULL WHERE id=?',[state,id]);
  return state;
}
async function cards(route,input,reply,{readGift,allowed,email,ip}) {
  if(!process.env.DB_HOST && !process.env.LOCAL_FLOWERS_DB)return reply(503);
  if(!input || typeof input!=='object')return reply(400);
  if(!allowed('cards:'+ip,90,60000))return reply(429);
  if(route==='/api/community'){
    if(input.design){
      if(!allowed('publish:'+ip,6,3600000))return reply(429);
      const design=readGift({design:input.design,letter:'x',title:'x',recipient:'x',message:'x',sender:'x',tagline:'x'})?.design;
      if(!design)return reply(400);
      await query('INSERT INTO flower_cards (id,owner_hash,payload,state,expires) VALUES (?,?,?,?,?)',
        [random(),'',JSON.stringify(design),'template',Date.now()+180*day]);
    }
    const rows=await query("SELECT payload FROM flower_cards WHERE state='template' AND expires>? ORDER BY expires DESC LIMIT 12",[Date.now()]);
    return reply(200,rows.map(row=>JSON.parse(row.payload)));
  }
  if(route==='/api/create'){
    if(!allowed('create:'+ip,25,3600000))return reply(429);
    const gift=readGift(input.gift);
    if(!extras(gift,input.gift))return reply(400);

    const id=random(),owner=random();
    let link;
    try {link=linkFor(id)} catch {return reply(503)}
    if(input.password){
      if(typeof input.password!=='string'||input.password.length<6||input.password.length>100)return reply(400);
      gift.lock=(await derive(input.password,id,32)).toString('hex');
    }
    let to=null,due=null,state='shared';
    if(input.email===true){
      const code=process.env.SEND_CODE;
      if(!code||code.length<16||code===process.env.GIFT_KEY)return reply(503);
      if(typeof input.code!=='string'||!crypto.timingSafeEqual(Buffer.from(hash(code)),Buffer.from(hash(input.code))))return reply(403);
      to=input.to;
      if(typeof to!=='string'||to.length>254||!(/^[a-z0-9._%+-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(to)))return reply(400);
      due=input.due||null;
      if(due && (!Number.isSafeInteger(due)||due<=Date.now()||due>Date.now()+90*day))return reply(400);
      if(!allowed('send',20,3600000)||!allowed(hash(to.toLowerCase()),3,3600000))return reply(429);
      state=due?'scheduled':'sending';
    }
    const expires=(due||Date.now())+180*day;
    await query('INSERT INTO flower_cards (id,owner_hash,payload,state,due,destination,expires) VALUES (?,?,?,?,?,?,?)',
      [id,hash(owner),encrypt(gift),state,due,due?encrypt(to):null,expires]);
    if(to&&!due)state=await deliver(id,to,email);
    return reply(200,{token:'v2.'+id,owner,state,due,expires,link});
  }
  if(!/^v2\.[\w-]{32}$/.test(input.token)||typeof input.token!=='string')return reply(400);
  const id=input.token.slice(3);
  const [row]=await query('SELECT * FROM flower_cards WHERE id=? AND expires>?',[id,Date.now()]);
  if(!row||row.state==='template')return reply(404);
  if(route==='/api/manage'){
    if(typeof input.owner!=='string'||hash(input.owner)!==row.owner_hash)return reply(403);
    if(input.remove){
      await query('DELETE FROM flower_cards WHERE id=?',[id]);
      return reply(200,{removed:true});
    }
    const gift=decrypt(row.payload);
    if(input.changes){
      const {letter,message,tagline,title,recipient,sender}=input.changes;
      Object.assign(gift,{letter,message,tagline,title,recipient,sender});
      if(!readGift(gift))return reply(400);
      await query('UPDATE flower_cards SET payload=? WHERE id=?',[encrypt(gift),id]);
    }
    const {letter,message,tagline,title,recipient,sender}=gift;
    return reply(200,{state:row.state,opened:!!row.opened,reaction:row.reaction?decrypt(row.reaction):'',fields:{letter,message,tagline,title,recipient,sender}});
  }
  const gift=decrypt(row.payload);
  if(gift.lock){
    if(!input.password)return reply(401);
    if(typeof input.password!=='string'||input.password.length>100)return reply(400);
    if(!allowed('unlock:'+id,15,60000))return reply(429);
    if((await derive(input.password,id,32)).toString('hex')!==gift.lock)return reply(403);
    delete gift.lock;
  }
  if(route==='/api/react'){
    if(input.opened===true)await query('UPDATE flower_cards SET opened=1 WHERE id=?',[id]);
    else if(typeof input.reaction==='string' && input.reaction.trim() && input.reaction.length<=240)
      await query('UPDATE flower_cards SET reaction=? WHERE id=?',[encrypt(input.reaction),id]);
    else return reply(400);
    return reply(200,{ok:true});
  }
  return reply(200,gift);
}

function schedule(email){
  if(!process.env.GIFT_KEY || process.env.GIFT_KEY.length<32 || (!process.env.DB_HOST&&!process.env.LOCAL_FLOWERS_DB))return;
  async function run(){
    try {
      await query('DELETE FROM flower_cards WHERE expires<?',[Date.now()]);
      const rows=await query("SELECT id,destination FROM flower_cards WHERE state='scheduled' AND due<=? LIMIT 20",[Date.now()]);
      for(const row of rows){
        const to=decrypt(row.destination);
        const claim=await query("UPDATE flower_cards SET state='sending' WHERE id=? AND state='scheduled'",[row.id]);
        if(claim.affectedRows)await deliver(row.id,to,email);
      }
    } catch {console.error('Flower scheduling unavailable')}
    setTimeout(run,30000).unref();
  }
  run();
}
module.exports={cards,schedule};
