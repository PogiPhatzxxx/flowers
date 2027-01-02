const studio = (() => {
  const $ = id => document.getElementById(id);
  const token = location.hash.slice(6);
  let post,draft,password='',voice='',photos=[],music='',pending=0,recorder;
  const status = message => $('delivery').textContent=message;
  function action(text,handler) {
    const button=document.createElement('button');
    button.type='button';button.textContent=text;
    button.onclick=async()=>{button.disabled=true;try{await handler()}catch{status('Could not complete that action. Check your connection and try again.')}finally{button.disabled=false}};
    return button;
  }
  async function shareBox(box,link){
    const field=document.createElement('input');
    field.readOnly=true; field.value=link;field.onclick=()=>field.select();
    const copy=action('Copy link',async()=>{
      try{await navigator.clipboard.writeText(link);copy.textContent='Copied'}
      catch{field.select();copy.textContent='Select and copy'}
    });
    const email=document.createElement('a');
    email.href='mailto:?subject=Flowers%20for%20you&body='+encodeURIComponent(link);
    email.textContent='Open email app';
    box.hidden=false;box.replaceChildren(field,copy,email);
    if(navigator.share) box.append(action('Share',()=>navigator.share({url:link})));
    try {
      const response=await fetch('/api/qr',{method:'POST',body:link});
      if(!response.ok)throw Error();
      const img=new Image();img.src=URL.createObjectURL(await response.blob());
      img.alt='Scan to open this gift';img.width=168;
      img.onload=()=>URL.revokeObjectURL(img.src);
      if(field.isConnected)box.append(img);
    } catch {box.append('QR unavailable. Use the link above.')}
  }
  function dataURL(blob){
    return new Promise((resolve,reject)=>{
      const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(blob);
    });
  }
  async function resize(file){
    if(file.size>12000000)throw Error();
    const img=await createImageBitmap(file),scale=Math.min(1,920/Math.max(img.width,img.height));
    const canvas=document.createElement('canvas');
    canvas.width=img.width*scale;canvas.height=img.height*scale;
    canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);img.close();
    return canvas.toDataURL('image/jpeg',.76);
  }
  for(const id of ['photos','music'])$(id).onchange=async()=>{
    pending++;$(id).disabled=true;
    try{
      const files=[...$(id).files];
      if(id==='photos'){
        photos=[];if(files.length>3)throw Error();
        for(const file of files)photos.push(await resize(file));
      }else{
        music='';if(files[0]?.size>2700000)throw Error();
        if(files.length)music=await dataURL(files[0]);
      }
      status('Media ready.');
    }catch{
      if(id==='photos')photos=[];else music='';
      $(id).value='';status('Choose up to 3 smaller photos or a short audio file.');
    } finally{pending--;$(id).disabled=false}
  };
  $('record').onclick=async()=>{
    if(pending && recorder?.state!=='recording')return;
    if(recorder?.state==='recording'){recorder.stop();return}
    let stream;
    pending++;
    try{
      stream=await navigator.mediaDevices.getUserMedia({audio:true});
      if(!$('composer').open)throw Error();
      const mic=new MediaRecorder(stream,{audioBitsPerSecond:64000}),chunks=[];
      recorder=mic;
      mic.ondataavailable=e=>chunks.push(e.data);
      mic.onstop=async()=>{
        stream.getTracks().forEach(t=>t.stop());
        try{
          voice=await dataURL(new Blob(chunks,{type:mic.mimeType.split(';')[0]}));
          $('listen').src=voice;$('listen').hidden=$('discard').hidden=false;
        }finally{pending--;$('record').textContent='Record again'}
      };
      mic.start();$('record').textContent='Stop recording';
      setTimeout(()=>{if(mic.state==='recording')mic.stop()},30000);
    }catch{stream?.getTracks().forEach(t=>t.stop());pending--;status('Microphone unavailable. Check browser permissions.')}
  };
  $('composer').addEventListener('close',()=>{if(recorder?.state==='recording')recorder.stop();$('listen').pause()});
  $('discard').onclick=()=>{voice='';$('listen').removeAttribute('src');$('listen').hidden=$('discard').hidden=true};
  $('occasion').onchange=()=>{
    const example=['','Happy birthday! I picked these flowers to celebrate you and all the little ways you brighten my days.',
      'Another year of us. I still smile when I think about the day we met.',
      'Thank you for showing up when it mattered. These flowers are a little reminder of how much that means to me.',
      'No special occasion. I saw these flowers and thought of you.'][$('occasion').selectedIndex];
    if(example&&(!$('letter').value||confirm('Replace the letter with this greeting?')))$('letter').value=example;
  };
  $('scene').onchange=()=>setScene($('scene').value);
  function setScene(name){
    window.sceneIndex=['stars','moon','sunset','sakura'].indexOf(name);
  }
  function settings(){
    return {scene:$('scene').value,paper:$('paperStyle').value,writing:$('writing').value,seal:$('sealStyle').value,voice,photos,music};
  }
  function ready(){
    if(pending){status('Finish recording or wait for media to load.');return false}
    if(JSON.stringify(settings()).length>3600000){status('Media exceeds 2.7 MB. Use shorter audio or fewer photos.');return false}
    return $('secret').reportValidity();
  }
  function decorate(gift){
    setScene(gift.scene);
    $('mail').dataset.paper=gift.paper||'cream';
    $('paper').dataset.writing=gift.writing||'classic';
    document.querySelector('.seal').textContent=({star:'★',flower:'✿'})[gift.seal]||'♥';
    $('memories').replaceChildren();
    for(const image of gift.photos||[]){
      const photo=new Image();photo.alt='Photo from '+gift.sender;photo.src=image;$('memories').append(photo);
    }
    for(const [id,src] of [['voice',gift.voice],['track',gift.music]]){
      $(id).hidden=!src;$(id).removeAttribute('src');if(src)$(id).src=src;
    }
    $('track').volume=.24;
    $('voice').onplay=()=>$('track').pause();
  }
  async function load(api,done){
    post=api;
    async function open(){
      try{
        const opened=await api('/api/open',{token,password});$('unlock').hidden=true;$('sealed').hidden=false;done(opened);
      }catch(error){
        if(['401','403','429'].includes(error.message)){
          $('sealed').hidden=true;$('unlock').hidden=false;
          $('unlockError').textContent=error.message==='401'?'':error.message==='429'?'Try again in a minute.':'Incorrect password.';
          $('pass').focus();
        }else{
          $('mailHint').textContent='This link may be incomplete, expired or unavailable. Try again later.';
          $('envelope').hidden=true;
        }
      }
    }
    $('unlock').onsubmit=e=>{e.preventDefault();password=$('pass').value;open()};
    await open();
  }
  async function create(email){
    const payload=draft();
    $('sharing').hidden=true;
    const result=await post('/api/create',{gift:payload,password:$('secret').value,email,
      ...(email?{code:$('code').value,to:$('address').value.trim(),due:Date.parse($('due').value)||null}:{})});
    const states={shared:'Link ready.',accepted:'Accepted for email delivery.',scheduled:'Scheduled for '+new Date(result.due).toLocaleString(),unconfirmed:'Delivery unconfirmed. Check before retrying.'};
    status(states[result.state]);
    await shareBox($('sharing'),result.link);
  }
  function setup(api,getDraft,valid){
    post=api;draft=getDraft;
    $('composer').addEventListener('keydown',e=>{
      if(e.key==='Enter' && e.target.tagName==='INPUT' && !$('direct').open)e.preventDefault();
    });
    $('shareGift').onclick=async()=>{
      if(!valid()||!ready())return;
      $('shareGift').disabled=true;status('Making your gift…');
      try{await create(false)}catch(e){status(e.message==='503'?'Hosting database unavailable.':e.message==='429'?'Too many requests. Try later.':'Could not create this link. Check your connection and media size.')}
      finally{$('shareGift').disabled=false}
    };
    $('sendForm').addEventListener('input',()=>{$('sharing').hidden=true;status('')});
    $('write').addEventListener('click',()=>{$('sharing').hidden=true});
  }
  return {setup,create,ready,settings,decorate,load,play(){if(!$('track').hidden)$('track').play().catch(()=>{})},
    stop(){for(const id of ['voice','track'])$(id).pause()}};
})();
