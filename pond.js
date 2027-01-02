// Spider lilies at the water's edge. Coordinates are relative to the waterline.
function createPond(canvas, reduced) {
  const ctx = canvas.getContext('2d', {alpha:false});
  const stems = [
    [0,-232,1,0], [-136,-146,.78,2.3], [96,-191,.83,3.4],
    [-74,-286,.72,4.1], [156,-107,.66,4.8], [50,-303,.65,5.2]
  ];
  const tau = Math.PI*2;
  const clamp = n => Math.max(0,Math.min(1,n));
  const ease = n => {const u=clamp(n);return u*u*(3-2*u)};
  const noise = i => Math.abs(Math.sin(i*124.39)*8273)%1;
  let last=-1, cached='', letters=[], turn=0, drag=null;
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=e.clientX};
  canvas.onpointermove=e=>{
    if(drag===null)return;
    turn+=(e.clientX-drag)*.012;
    drag=e.clientX;
    last=-1;
  };
  canvas.onlostpointercapture=()=>{drag=null};
  function draw(time,color,message){
    const t=reduced?15:time;
    const ratio=Math.min(devicePixelRatio||1,1.6);
    const w=Math.round(innerWidth*ratio), h=Math.round(innerHeight*ratio);
    if(t>=last && t-last<1/30 && cached===message+color && w===canvas.width && h===canvas.height)return;
    last=t;
    if(cached!==message+color){
      cached=message+color;
      letters=Array.from(message.replace(/\s/g,'' )||'♥');
    }
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
    const pull=ease((t-.75)/7.5);
    const fit=Math.min(w/502,h/975);
    const scale=fit*Math.exp((1-pull)*1.32);
    const water=Math.round(h*(.54+.018*pull)+scale*(1-pull)*244);
    const half=w/(2*scale);
    ctx.setTransform(1,0,0,1,0,0);
    ctx.fillStyle='#030309';ctx.fillRect(0,0,w,h);
    ctx.setTransform(scale,0,0,scale,w/2,water);
    const sky=ctx.createRadialGradient(0,-183,0,0,-183,390);
    sky.addColorStop(0,'#20111f');sky.addColorStop(.6,'#0b0b17');sky.addColorStop(1,'#030309');
    ctx.fillStyle=sky;ctx.fillRect(-half,-water/scale,2*half,water/scale);
    ctx.textAlign='center';ctx.textBaseline='middle';
    function glyph(x,y,ink,i){
      ctx.fillStyle=ink;ctx.fillText(letters[i%letters.length],x,y);
    }
    ctx.font='5px monospace';
    for(let i=1;i<200;i++){
      const x=(noise(i)-.5)*half*2,y=-noise(i+92)*water/scale;
      ctx.globalAlpha=.35+.32*Math.sin(i+t*1.4);
      glyph(x,y,'#e3d4fa',i);
      if(i%9===0){
        ctx.fillStyle='#888dc4';
        ctx.fillRect(x,y,.48,12+13*noise(i));
      }
    }
    // Low, moss-covered banks, pebbles and fans of grass.
    ctx.globalAlpha=.84;
    for(let i=0;i<450;i++){
      const x=(noise(i+50)-.5)*half*2;
      const y=-13-Math.min(42,Math.abs(x)*.19)-noise(i)*16;
      ctx.fillStyle=['#181a25','#202331','#24202a'][i%3];
      ctx.beginPath();ctx.ellipse(x,y,3+noise(i+1)*11,3+noise(i+3)*5,0,0,tau);ctx.fill();
      glyph(x,y-3,'#516066',i);
    }
    for(let i=0;i<56;i++){
      const x=(i%2?1:-1)*(70+Math.floor(i/14)*48),lean=(noise(i+7)-.5)*75;
      for(let j=0;j<20;j++){
        const u=j/20;
        glyph(x+lean*u,-30-Math.abs(x)*.13-50*u+Math.abs(lean)*u*u,'#335f42',i+j);
      }
    }
    ctx.globalAlpha=1;
    for(const [offset,height,size,delay] of stems){
      const age=t-delay;
      if(age<0)continue;
      const growth=delay===0?1:ease(age/1.45);
      const opening=ease((age-(delay===0?.15:1.03))/1.52);
      const lean=offset*.32;
      const top=offset+3.5*Math.sin(t*.85+delay);
      ctx.font='5px monospace';
      for(let j=0;j<=110*growth;j++){
        const u=j/110;
        const x=lean+(top-lean)*u*u+Math.sin(u*Math.PI)*Math.sin(delay)*10;
        for(let k=-1;k<=1;k++)glyph(x+k*1.7,height*u,['#3c582a','#8b9d47','#526738'][k+1],j+k+1);
      }
      if(growth<.85)continue;
      ctx.save();
      ctx.translate(top,height*growth);
      const bloomSize=1.14*size*ease((growth-.85)/.15);
      ctx.scale(bloomSize,bloomSize);
      ctx.rotate(offset*.002+.035*Math.sin(t+delay));
      const light=ctx.createRadialGradient(0,-17,0,0,-17,79);
      light.addColorStop(0,color+'42');light.addColorStop(1,color+'00');
      ctx.fillStyle=light;ctx.fillRect(-80,-98,160,162);
      // Six florets form an umbel. Each has curled ribbons and long pollen filaments.
      ctx.font='4.5px monospace';
      for(let f=0;f<6;f++){
        const axis=tau*f/6+turn+delay+.09*Math.sin(.32*t);
        const x0=25*Math.cos(axis)*opening,y0=-14+12*Math.sin(axis)*opening;
        ctx.globalAlpha=.74+.24*Math.sin(axis);
        for(let j=0;j<12;j++)glyph(x0*j/12,y0*j/12,color,j);
        for(let p=0;p<6;p++){
          const a=axis+tau*p/6+.2*Math.sin(f*13+p);
          const bend=Math.cos(a),depth=Math.sin(a);
          const open=opening*(.94+.06*Math.sin(p+age));
          const length=35+noise(6*f+p)*14;
          for(let j=0;j<25;j++){
            const u=j/24;
            const reach=length*Math.sin(1.95*u)*open;
            const x=x0+bend*reach+4*u*Math.cos(6*u+a)*open;
            const y=y0-52*u*(1-open)+open*(-24*Math.sin(u*4.1)+depth*reach*.48+7*u*u);
            glyph(x,y,color,j+p+f);
            if(j>3&&j<22)glyph(x+1.6*Math.sin(3*u),y+1,j%6===0?'#ffad85':color,j+1);
          }
          const spread=(Math.cos(axis)*46+bend*36)*opening;
          const rise=46+noise(f*9+p)*37;
          ctx.beginPath();ctx.moveTo(x0,y0);
          ctx.quadraticCurveTo(x0+spread*.64,y0-8,x0+spread,y0-rise);
          ctx.lineWidth=.55;ctx.strokeStyle=color;ctx.stroke();
          for(let j=1;j<17;j++){
            const u=j/17;
            glyph(x0+spread*u*(1.28-.28*u),y0-16*u*(1-u)-rise*u*u,color,j+f);
          }
          ctx.fillStyle='#ffbc68';ctx.fillRect(x0+spread-1.1,y0-rise-1,2.8,1.7);
        }
      }
      ctx.restore();
    }
    // Copy the sky in reversed strips with diminishing reflected light.
    ctx.setTransform(1,0,0,1,0,0);
    if(water<h){
      const step=Math.max(2,Math.round(3*ratio));
      for(let y=0;y<h-water;y+=step){
        const src=water-y-step;
        if(src<0)break;
        const dx=ratio*(.8+5*y/h)*Math.sin(.13*y+t*3)*Math.cos(.043*y-t);
        ctx.globalAlpha=.66*(1-y/h);
        ctx.drawImage(canvas,0,src,w,step,dx,water+y,w,step);
      }
      ctx.setTransform(scale,0,0,scale,w/2,water);
      for(let i=0;i<34;i++){
        const phase=(noise(i)*3+t*.53)%1;
        const x=(noise(i+133)-.5)*half*2,y=5+noise(i+78)*320;
        ctx.globalAlpha=.64*(1-phase);
        ctx.strokeStyle='#888dc0';ctx.lineWidth=.9;
        ctx.beginPath();ctx.ellipse(x,y,2+phase*33,.4+phase*5,0,0,tau);ctx.stroke();
        ctx.fillStyle="#8085b2";if(phase<.22)ctx.fillRect(x,y-120+phase*485,.7,10);
      }
    }
    ctx.globalAlpha=1;
  }
  return {draw};
}
