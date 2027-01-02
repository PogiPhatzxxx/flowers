const Wraps = [
  ['Classic Romance','#ff9eb7','#af375f','M6 19 Q18 1 40 24 Q62 1 74 19 L49 66 L57 86 H23 L31 66Z'],
  ['Midnight Elegance','#433951','#ffcd70','M5 12 L53 26 L76 5 L48 66 L55 86 H25 L31 66Z'],
  ['Enchanted Garden','#9fc69a','#386956','M5 24 L16 9 L29 20 L40 6 L52 20 L66 9 L76 24 L48 65 L60 86 H20 L32 65Z'],
  ['Sweet Pastel','#cea6ff','#ffb6ce','M3 20 Q9 4 20 16 Q30 1 40 16 Q51 1 60 16 Q72 4 77 20 L48 65 L59 86 H21 L32 65Z'],
  ['Royal Luxury','#943153','#ffcf76','M4 27 L11 6 L40 23 L69 6 L76 27 L48 65 L54 86 H26 L32 65Z']
];

// Coordinates are in bouquet space, independent of screen size or camera rotation.
function stemLayout(stems,index) {
  const placement=stems[index].placement;
  if(placement) return placement.map(value=>value/100);
      const n=stems.length, columns=Math.ceil(Math.sqrt(n*1.25));
      const row=Math.floor(index/columns), rows=Math.ceil(n/columns);
      const width=Math.min(columns,n-row*columns);
      const spacing=Math.min(.9,2.12/Math.max(1,columns-1));
      const center=[(index%columns-(width-1)/2)*spacing,
        .96+((rows-1)/2-row)*.47-.075*Math.abs(index%columns-(width-1)/2), .18+(row-(rows-1)/2)*.45,
        n===1?.78:Math.min(.51,spacing*.43)];
  return center;
}

function createBuilder(received, defaults, palettes, parseColor, reset, onChange = () => {}) {
  const el = id => document.getElementById(id);
  const key = 'bouquet.builder.v1';
  const ids = ['roses','lily','lavender','peony','bluebell','lotus','daisy','tulips','sunflower','spiderlily'];
  const valid = d => d && Wraps[d.wrap] && Number.isInteger(d.wrap) && Array.isArray(d.stems)
    && d.stems.length <= 12 && d.stems.every(s=>s && ids.includes(s.flower) && (Object.hasOwn(palettes,s.color) || (typeof s.color==='string' && /^#[0-9a-f]{6}$/i.test(s.color))) &&
      (s.placement===undefined || (Array.isArray(s.placement) && s.placement.length===4 &&
      s.placement.every((v,i)=>Number.isInteger(v)&&v>=[-125,25,-65,15][i]&&v<=[125,170,80,90][i]))));
  let design = received?.design || null;
  let draft, active = -1;
  const undo = [];
  const slots = new Map();
  const layout = new Float32Array(48), paint = new Float32Array(48);
  const paper = Wraps.map(w=>[parseColor(w[1]),parseColor(w[2])]);
  const panel = el('builder'), gallery = el('wrapGallery');
  const flower = el('stemFlower'), color = el('stemColor');

  const sliders=['posX','posY','posZ','posSize'].map(el);
  const map=el('flowerMap');
  let editing=false,previewColor=null;
  const customOption=new Option('Custom','');
  function setChoice(name){
    if(name.startsWith('#')){
      customOption.hidden=false;
      customOption.value=customOption.textContent=name;
    }
    color.value=name;
  }
  function paintMap(){
    map.replaceChildren();
    design.stems.forEach((stem,i)=>{
      const [x,y,,size]=stemLayout(design.stems,i);
      const dot=document.createElement('span');
      dot.textContent=i+1;
      dot.style.left=((x+1.25)*40)+'%';
      dot.style.top=((1.70-y)/1.45*100)+'%';
      dot.style.background=petalPalette(palettes,stem.color)[0];
      dot.style.width=(16+size*22)+'px';
      dot.className=i===active?'selected':'';
      map.append(dot);
    });
    el('sizeReadout').textContent=Math.round(Number(sliders[3].value)/.9)+'%';
  }
  function adjust(){
    if(active<0)return;
    if(!editing){
      undo.push(design);
      if(undo.length>40)undo.shift();
      editing=true;
    }
    const old=design.stems[active];
    const updated={...old,placement:sliders.map(input=>Number(input.value))};
    if(slots.has(old)){
      slots.set(updated,slots.get(old));
      slots.delete(old);
    }
    design={...design,stems:design.stems.map((s,i)=>i===active?updated:s)};
    draft=design;
    el('undoStem').disabled=false;
    paintMap();
    onChange(design);
  }
  function finish(){
    if(!editing)return;
    editing=false;
    try {localStorage.setItem(key,JSON.stringify(design))}catch{}
  }
  function render() {
    finish();
    document.body.classList.toggle('custom',!!design);
    onChange(design);
    if (received) return;
    panel.hidden = !design;
    el('write').disabled = !!design && !design.stems.length;
    if (!design) return;
    draft = design;
    try { localStorage.setItem(key,JSON.stringify(design)); } catch {}
    const stems = design.stems;
    el('wrapTitle').textContent = Wraps[design.wrap][0];
    el('total').textContent = stems.length + ' / 12 stems';
    el('addStem').disabled = stems.length >= 12;
    el('undoStem').disabled = !undo.length;
    el('clearStems').disabled = !stems.length;
    el('stemList').replaceChildren();
    for (const [index,stem] of stems.entries()) {
      const button = document.createElement('button');
      button.textContent = index+1;
      button.style.background = petalPalette(palettes,stem.color)[0];
      button.title = stem.color + ' ' + stem.flower;
      button.setAttribute('aria-label', 'Stem '+(index+1)+' '+button.title);
      button.setAttribute('aria-pressed',index===active);
      button.onclick = () => {
        active = index;
        flower.value = stem.flower;
        setChoice(stem.color);
        render();
        el('placement').scrollIntoView?.({block:'nearest'});
      };
      el('stemList').append(button);
    }
    const count = stems.filter(s=>s.flower===flower.value && s.color===color.value).length;
    el('quantity').textContent = count;
    el('removeStem').disabled = !count;
    el('placement').hidden=active<0;
    if(active>=0){
      el('placing').textContent='Stem '+(active+1)+' · '+stems[active].flower;
      stemLayout(stems,active).forEach((v,i)=>sliders[i].value=Math.round(v*100));
      paintMap();
    }
    el('changeStem').hidden = active < 0;
    el('changeStem').textContent = 'Update stem '+(active+1);
  }
  function commit(next) {
    if (design) undo.push(design);
    if (undo.length>40) undo.shift();
    design = next;
    active = -1;
    render();
  }
  function selectWrap(wrap) {
    const entering = !design;
    if(entering) panel.classList.remove('folded');
    if(entering) el('collapse').textContent='Hide';
    commit({wrap,stems:design?.stems || []});
    gallery.close();
    if (entering) reset(true);
  }
  function bind() {
    if (received) { rewind(); render(); return; }
    try { const saved=JSON.parse(localStorage.getItem(key)); if(valid(saved)) draft=saved; } catch {}
    for (const name of Object.keys(defaults)) flower.add(new Option(name==='spiderlily'?'Spider lily':name,name));
    for (const name of Object.keys(palettes)) color.add(new Option(name,name));
    customOption.hidden=true;
    color.add(customOption);
    setChoice(defaults.roses);
    el('stemWheel').onclick=()=>{
      const initial=petalPalette(palettes,color.value)[0];
      pickPetalColor(initial,hex=>{previewColor=hex},hex=>{
        previewColor=null;
        if(!hex)return;
        setChoice(hex);
        if(active>=0){
          const old=design.stems[active],updated={...old,color:hex};
          const index=active;
          if(slots.has(old)){slots.set(updated,slots.get(old));slots.delete(old)}
          commit({...design,stems:design.stems.map((stem,i)=>i===index?updated:stem)});
          active=index;
          flower.value=updated.flower;
        }
        render();
      });
    };
    sliders.forEach(input=>{input.oninput=adjust;input.onchange=finish;input.onblur=finish});
    function drag(event){
      const rect=map.getBoundingClientRect();
      sliders[0].value=Math.round(250*(event.clientX-rect.left)/rect.width-125);
      sliders[1].value=Math.round(170-145*(event.clientY-rect.top)/rect.height);
      adjust();
    }
    map.onpointerdown=event=>{
      if(!event.isPrimary)return;
      map.setPointerCapture(event.pointerId);
      drag(event);
    };
    map.onpointermove=event=>{if(map.hasPointerCapture(event.pointerId))drag(event)};
    map.onlostpointercapture=finish;
    el('donePlace').onclick=()=>{active=-1;render()};
    el('autoPlace').onclick=()=>{
      const {placement,...automatic}=design.stems[active];
      commit({...design,stems:design.stems.map((s,i)=>i===active?automatic:s)});
    };
    flower.onchange=()=>{color.value=defaults[flower.value];render()};
    color.onchange=render;
    el('addStem').onclick=()=>commit({...design,stems:[...design.stems,{flower:flower.value,color:color.value}]});
    el('removeStem').onclick=()=>{
      const index=active>=0 && design.stems[active].flower===flower.value && design.stems[active].color===color.value ? active : design.stems.findLastIndex(s=>s.flower===flower.value && s.color===color.value);
      commit({...design,stems:design.stems.filter((_,i)=>i!==index)});
    };
    el('changeStem').onclick=()=>commit({...design,stems:design.stems.map((s,i)=>i===active?{...s,flower:flower.value,color:color.value}:s)});
    el('clearStems').onclick=()=>commit({...design,stems:[]});
    el('undoStem').onclick=()=>{design=undo.pop();active=-1;render()};
    el('collapse').onclick=()=>{
      const folded=panel.classList.toggle('folded');
      el('collapse').textContent=folded?'Expand':'Hide';
    };
    Wraps.forEach(([title,base,trim,path],index)=>{
      const button=document.createElement('button');
      button.innerHTML='<svg aria-hidden="true" viewBox="0 0 80 90"><path fill="'+base+'" stroke="'+trim+'" stroke-width="2" d="'+path+'"/><path fill="none" stroke="'+trim+'" stroke-width="4" d="M14 32L48 65M66 32L32 65M40 65C7 43 12 78 40 65C68 78 73 43 40 65L53 79M40 65L27 79"/></svg>'+title;
      button.onclick=()=>selectWrap(index);
      el('wrapOptions').append(button);
    });
    el('community').parentElement.ontoggle=async event=>{
      if(!event.target.open)return;
      const box=el('community');
      box.textContent='Loading…';
      try {
        const response=await fetch('/api/community',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});
        if(!response.ok)throw Error();
        const rows=await response.json();
        box.textContent=rows.length?'':'No shared designs yet.';
        for(const row of rows.filter(valid)){
          const button=document.createElement('button');
          button.textContent=Wraps[row.wrap][0]+' · '+row.stems.length+' stems · '+[...new Set(row.stems.map(s=>s.flower))].join(', ');
          button.onclick=()=>{
            commit(structuredClone(row));gallery.close();reset(true);
          };
          box.append(button);
        }
      }catch{box.textContent='Community designs require the hosted database.'}
    };
    function browse(){
      el('resume').hidden=!draft || !!design;
      el('wrapHeading').textContent=design?'Change your wrap':'Start with a wrap';
      gallery.showModal();
    }
    el('build').onclick=browse;
    el('resume').onclick=()=>{active=-1;design=draft;render();gallery.close();reset(true)};
    el('ready').onclick=()=>{design=null;active=-1;undo.length=0;render();gallery.close();reset(false)};
    el('closeWrap').onclick=()=>gallery.close();
    browse();
  }

  // Stable slots keep the same flower on screen while neighboring stems move.
  function frame(dt,instant) {
    if (!design) {slots.clear();return}
    const stems=design.stems;
    const speed=instant?1:Math.min(1,dt*7);
    for (const [stem,slot] of slots) {
      if (!stems.includes(stem)) {
        layout[slot*4+3]*=1-speed;
        if(layout[slot*4+3]<.003){layout[slot*4+3]=0;slots.delete(stem)}
      }
    }
    stems.forEach((stem,index)=>{
      if(!slots.has(stem)){
        const free=Array.from({length:12},(_,i)=>i).find(i=>![...slots.values()].includes(i));
        if(free===undefined)return;
        slots.set(stem,free);
        layout.set([0,.25,0,0],free*4);
      }
      const offset=slots.get(stem)*4;
      const center=stemLayout(stems,index);
      for(let j=0;j<4;j++)layout[offset+j]+=(center[j]-layout[offset+j])*speed;
      paint.set([...parseColor(index===active && previewColor || petalPalette(palettes,stem.color)[0]),ids.indexOf(stem.flower)],offset);
    });
  }
  function uniforms(gl,u) {
    if(u.uWrap==null)return;
    gl.uniform1i(u.uWrap,design?design.wrap+1:0);
    if(!design)return;
    gl.uniform4fv(u['uLayout[0]'],layout);
    gl.uniform4fv(u['uPaint[0]'],paint);
    gl.uniform3fv(u.uPaper,paper[design.wrap][0]);
    gl.uniform3fv(u.uTrim,paper[design.wrap][1]);
  }
  function rewind() {
    slots.clear();
    layout.fill(0);
    frame(0,true);
  }
  return {bind,frame,uniforms,rewind,get design(){return design}};
}

// Custom palettes use the selected RGB value as the petal base.
function petalPalette(palettes,name) {
  if (Object.hasOwn(palettes,name)) return palettes[name];
  const tint = (factor,offset) => name.replace(/[0-9a-f]{2}/gi,pair=>
    Math.round(parseInt(pair,16)*factor+offset).toString(16).padStart(2,'0'));
  return [name,tint(.55,114.75),tint(.27,0)];
}

function pickPetalColor(initial,preview,apply) {
  const get=id=>document.getElementById(id);
  const dialog=get('colorDialog'), disk=get('colorDisk'), marker=get('colorMarker');
  const brightness=get('brightness'), hex=get('hexColor');
  let hue=0,saturation=0,current=initial;
  function draw(exact){
    const value=Number(brightness.value)/100;
    const channel=n=>{
      const k=(n+hue/60)%6;
      const level=value*(1-saturation*Math.max(0,Math.min(k,4-k,1)));
      return Math.round(255*level).toString(16).padStart(2,'0');
    };
    current=exact || '#'+channel(5)+channel(3)+channel(1);
    const angle=hue*Math.PI/180;
    marker.style.left=(50+50*saturation*Math.sin(angle))+'%';
    marker.style.top=(50-50*saturation*Math.cos(angle))+'%';
    disk.style.setProperty('--shade',1-value);
    get('sample').style.background=current;
    hex.value=current;
    hex.setCustomValidity('');
    preview(current);
  }
  function load(color){
    const [r,g,b]=color.match(/[a-f0-9]{2}/gi).map(pair=>parseInt(pair,16)/255);
    const max=Math.max(r,g,b),delta=max-Math.min(r,g,b);
    saturation=max?delta/max:0;
    if(delta)hue=(360+60*(max===r?(g-b)/delta:max===g?(b-r)/delta+2:(r-g)/delta+4))%360;
    brightness.value=max*100;
    draw(color);
  }
  function move(e){
    const box=disk.getBoundingClientRect();
    const x=(e.clientX-box.left)/box.width-.5,y=(e.clientY-box.top)/box.height-.5;
    hue=(Math.atan2(x,-y)*180/Math.PI+360)%360;
    saturation=Math.min(1,2*Math.hypot(x,y));
    draw();
  }
  disk.onpointerdown=e=>{disk.setPointerCapture(e.pointerId);move(e)};
  disk.onpointermove=e=>{if(disk.hasPointerCapture(e.pointerId))move(e)};
  disk.onkeydown=e=>{
    if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
    e.preventDefault();
    hue=(hue+(e.key==='ArrowRight'?3:e.key==='ArrowLeft'?-3:0)+360)%360;
    saturation=Math.min(1,Math.max(0,saturation+(e.key==='ArrowUp'?.05:e.key==='ArrowDown'?-.05:0)));
    draw();
  };
  hex.oninput=()=>{
    if(/^#[0-9a-f]{6}$/i.test(hex.value))load(hex.value.toLowerCase());
    else hex.setCustomValidity('Enter # followed by six hexadecimal digits.');
  };
  brightness.oninput=()=>draw();
  dialog.returnValue='';
  dialog.onclose=()=>apply(dialog.returnValue==='use'?current:null);
  load(initial);
  dialog.showModal();
}
