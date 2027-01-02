function startBouquet(received) {
const flowerColors = { roses: 'red', tulips: 'orchid', sunflower: 'gold',
  lily: 'white', lavender: 'violet', peony: 'pink', bluebell: 'blue', lotus: 'orchid', daisy: 'white', spiderlily: 'red' };
{
  const getElement = elementId => document.getElementById(elementId),
    prefersReducedMotion = matchMedia('(prefers-reduced-motion:reduce)').matches;
  getElement('openPond').onclick=()=>{
    getElement('ready').click();
    getElement('spiderlily').click();
  };
  // Text editor and browser-local preferences
  const pondCanvas = getElement('pondCanvas');
  const pond = createPond(pondCanvas,prefersReducedMotion);
  function showPond(show) {
    pondCanvas.hidden=!show;
    document.body.classList.toggle('pondMode',show);
  }
  const editor = getElement('editor');
  const storageKey = 'ph4txz.bouquet.text.v1';
  const bouquet = {
    title: getElement('heading').textContent,
    recipient: 'you',
    message: 'Gwapo si Phatz',
    tagline: getElement('tagline').textContent
  };
  const fields = Object.keys(bouquet);
  let refreshBouquet = () => {
    getElement('messageText').textContent = bouquet.message;
  };

  function displayText() {
    document.title = getElement('heading').textContent = bouquet.title;
    getElement('tagline').textContent = bouquet.tagline;
    getElement('caption').classList.toggle('long', bouquet.message.length > 22);
  }

  function storageUnavailable() {
    getElement('saveNote').textContent = 'Browser storage is unavailable. Changes last until you reload.';
  }

  try {
    const saved = received || JSON.parse(localStorage.getItem(storageKey) || 'null');
    for (const field of fields) {
      const value = saved?.[field];
      if (typeof value === 'string' && value.trim() && value.length <= getElement(field + 'Input').maxLength) {
        bouquet[field] = value.trim();
      }
    }
  } catch {
    storageUnavailable();
  }
  displayText();

  getElement('edit').addEventListener('click', () => {
    for (const field of fields) getElement(field + 'Input').value = bouquet[field];
    editor.showModal();
  });
  getElement('cancel').addEventListener('click', () => editor.close());
  getElement('editForm').addEventListener('submit', event => {
    event.preventDefault();
    const changes = {};
    for (const field of fields) {
      const input = getElement(field + 'Input');
      changes[field] = input.value.trim().replace(/\s+/g, ' ');
      if (!changes[field]) {
        input.value = '';
        input.reportValidity();
        return;
      }
    }
    Object.assign(bouquet, changes);
    try {
      localStorage.setItem(storageKey, JSON.stringify(bouquet));
    } catch {
      storageUnavailable();
    }
    displayText();
    refreshBouquet();
    editor.close();
  });

  const colorPalettes = {
    violet: ['#9669eb', '#dac8ff', '#382270'],
    orchid: ['#db48ed', '#ffabdf', '#550d66'],
    pink: ['#ff1f7d', '#ff9cc9', '#5c0530'],
    red: ['#f0102e', '#ff8f8c', '#4c030d'],
    gold: ['#ff9a0f', '#ffdd8f', '#5c2900'],
    white: ['#e9dcf7', '#ffffff', '#463f66'],
    blue: ['#2f86ff', '#a6d2ff', '#06205f']
  };
  // ---- Bouquet components
  const shapeShaders = {
    petalPosition: `
vec3 petalPosition(float petalIndex, float across, float along, float opening) {
  // 9 curled center petals and 4 rings of broad petals
  float ring = 0.0, ringIndex = petalIndex, ringSize = 9.0;
  if (petalIndex > 22.5) {
    ring = 4.0;
    ringIndex = petalIndex - 23.0;
    ringSize = 6.0;
  } else if (petalIndex > 17.5) {
    ring = 3.0;
    ringIndex = petalIndex - 18.0;
    ringSize = 5.0;
  } else if (petalIndex > 12.5) {
    ring = 2.0;
    ringIndex = petalIndex - 13.0;
    ringSize = 5.0;
  } else if (petalIndex > 8.5) {
    ring = 1.0;
    ringIndex = petalIndex - 9.0;
    ringSize = 4.0;
  }
  // Open shape, with length, radius, start and end angles, and width
  float innerFraction = ringIndex / 8.0, petalLength, baseRadius, startAngle, endAngle, halfWidth,
        base = -0.05 * ring;
  if (ring < 0.5) {
    petalLength = 0.66 + 0.14 * innerFraction;
    baseRadius = 0.02 + 0.36 * innerFraction;
    startAngle = 0.70 + 0.35 * innerFraction;
    endAngle = -0.62 - 0.35 * innerFraction;
    halfWidth = 1.15 - 0.50 * innerFraction;
  } else if (ring < 1.5) {
    petalLength = 0.66;
    baseRadius = 0.40;
    startAngle = 1.10;
    endAngle = 0.10;
    halfWidth = 0.84;
  } else if (ring < 2.5) {
    petalLength = 0.80;
    baseRadius = 0.40;
    startAngle = 1.50;
    endAngle = 0.52;
    halfWidth = 0.68;
  } else if (ring < 3.5) {
    petalLength = 1.02;
    baseRadius = 0.36;
    startAngle = 1.70;
    endAngle = 0.98;
    halfWidth = 0.66;
  } else {
    petalLength = 1.24;
    baseRadius = 0.28;
    startAngle = 1.74;
    endAngle = 1.62;
    halfWidth = 0.50;
  }
  float widthSeed = fract(sin(petalIndex * 12.9) * 437.5),
        lengthSeed = fract(sin(petalIndex * 7.7) * 291.3);
  if (ring > 0.5) {
    endAngle += 0.42 * (widthSeed - 0.5);
    petalLength *= 0.93 + 0.16 * lengthSeed;
    halfWidth *= 0.92 + 0.22 * widthSeed;
    base += 0.05 * (lengthSeed - 0.5);
  }
  // Closed shape with a round bud. The outer petals open first.
  float bloom = smoothstep(0.0, 1.0, opening * 1.75 - 0.1875 * (4.0 - ring));
  petalLength = mix(0.86 + 0.02 * ring, petalLength, bloom);
  baseRadius = mix(0.02 + 0.016 * ring, baseRadius, bloom);
  startAngle = mix(1.42, startAngle, bloom);
  endAngle = mix(-1.38, endAngle, bloom);
  halfWidth = mix(max(halfWidth, 0.9), halfWidth, bloom);
  base *= bloom;
  petalLength *= 1.0 - 0.10 * pow(abs(across), 4.0);
  float angleChange = endAngle - startAngle;
  angleChange = abs(angleChange) < 0.03 ? 0.03 : angleChange;
  float angle = startAngle + angleChange * along, edgeCurl = smoothstep(0.70, 1.0, along) * bloom;
  float radius = baseRadius + petalLength * (cos(startAngle) - cos(angle)) / angleChange;
  float height = base + petalLength * (sin(angle) - sin(startAngle)) / angleChange;
  // The edge curls and ripples.
  float ripple = sin(across * 6.0 + petalIndex * 9.0) + 0.5 * sin(across * 11.0 - petalIndex * 4.0);
  if (ring > 0.5) {
    radius += 0.075 * edgeCurl * edgeCurl;
    height += edgeCurl * (0.040 * ripple - 0.050 * edgeCurl) +
              0.10 * bloom * along * across * across * (lengthSeed - 0.35);
  } else {
    radius *= 1.0 + 0.10 * along * sin(across * 7.0 + petalIndex * 5.0);
    height += 0.025 * along * ripple;
  }
  float rotation = ring < 0.5
                       ? petalIndex * 2.39996
                       : (ringIndex + 0.5 * mod(ring, 2.0)) * 6.28318 / ringSize + ring * 0.35;
  rotation += across * halfWidth;
  return vec3(cos(rotation) * radius, height, sin(rotation) * radius);
}
`,
    wrapperPosition: `
vec3 wrapperPosition(float angle, float along) {
  // Flared base, narrow waist at the bow and a cone that rises toward the back
  float waist = 0.34, depth = sin(angle), height, radius;
  if (along < waist) {
    float progress = along / waist;
    height = mix(-1.64, -0.80, progress);
    radius = mix(0.30, 0.155, smoothstep(0.0, 1.0, progress)) *
             (1.0 + 0.10 * (1.0 - progress) * sin(angle * 11.0));
  } else {
    float progress = (along - waist) / (1.0 - waist), fold = abs(sin(angle * 6.5));
    float rimHeight = depth > 0.0 ? mix(0.46, -0.18, pow(depth, 0.55)) + 0.12 * fold * depth
                                  : mix(0.46, 1.64, pow(-depth, 0.62));
    float rimWidth = depth > 0.0 ? mix(1.10, 0.66, depth) : mix(1.10, 0.92, -depth);
    if(uWrap==1) rimHeight+=.24*abs(cos(angle))-.12*cos(4.*angle);
    if(uWrap==2){rimHeight+=.49*cos(angle);rimWidth*=.87;}
    if(uWrap==3){rimHeight+=.31*abs(sin(5.*angle));rimWidth*=1.1;}
    if(uWrap==4){rimHeight+=.19*abs(sin(8.*angle));rimWidth+=.10*cos(16.*angle);}
    if(uWrap==5){rimHeight+=.47*abs(cos(angle));rimWidth+=.15*cos(6.*angle);}
    height = mix(-0.80, rimHeight, progress);
    radius = 0.155 + (rimWidth - 0.155) * mix(1.0 - pow(1.0 - progress, 1.7), progress, 0.35);
    radius *= 1.0 + 0.055 * progress * sin(angle * 13.0);
  }
  return vec3(cos(angle) * radius, height, sin(angle) * radius);
}
`
  };
  const petalsPerRose = 29,
    sharedShader = `#version 300 es
precision highp float;
uniform float uTimeline, uMotionTime, uPulse;
uniform float uFlowerBlend, uSunflower, uFold;
uniform int uWrap;
uniform bool uPond;
uniform vec4 uLayout[12], uPaint[12];
uniform vec3 uPaper, uTrim;
uniform int uSpecies;
const int LILY = 1, LAVENDER = 2, PEONY = 3, BLUEBELL = 4, LOTUS = 5, DAISY = 6;
uniform vec3 uFlowerColor, uHighlightColor, uShadowColor;
int kind;
float tulip;
vec3 baseColor,brightColor,darkColor;
bool prepareGrid(float part,float group,float piece) {
  kind=uSpecies;
  tulip=uFlowerBlend;
  baseColor=uFlowerColor;
  brightColor=uHighlightColor;
  darkColor=uShadowColor;
  if(uPond){
    kind=9;
    tulip=0.;
    return part<.5 || (part>1.5 && part<2.5 && piece<11.5);
  }
  if(uWrap==0) return part>=.5 || group<6.5;
  if(part<.5){
    int slot=int(group);
    vec4 paint=uPaint[slot];
    kind=int(paint.w);
    tulip=kind==7?1.:0.;
    baseColor=paint.rgb;
    brightColor=mix(baseColor,vec3(1.),.59);
    darkColor=baseColor*.24;
    if(kind==7)kind=0;
    return uLayout[slot].w>.001 && (tulip==0. || piece>20.5);
  }
  if(part>1.5 && part<2.5) return piece<11.5 && uLayout[min(11,int(piece))].w>.001;
  if(part>2.5 && part<3.5) return uWrap==3;
  return true;
}
${shapeShaders.petalPosition}
${shapeShaders.wrapperPosition}
vec3 rotateVector(vec3 vectorValue, vec3 axis, float angle) {
  return vectorValue * cos(angle) + cross(axis, vectorValue) * sin(angle) +
         axis * dot(axis, vectorValue) * (1. - cos(angle));
}
float randomValue(float seed) { return fract(sin(seed * 78.233) * 43758.5453); }
// A reversible wave crosses the bouquet, starting at the center.
float tulipWeight(float roseIndex) {
  if(uWrap>0) return tulip;
  float delay = roseIndex * .045;
  return smoothstep(delay, delay + .73, tulip);
}
float arrivalTime(float roseIndex) {
  if(uPond){
    float index=mod(roseIndex,6.);
    return index<.5 ? -.45 : 1.+index*.78;
  }
  if(uWrap>0) return 1.9 + .18 * roseIndex;
  if (roseIndex < .5) return 1.9;
  return mix(7.3 + .55 * (roseIndex - 1.), 1.9, uSunflower);
}
float bloomProgress(float roseIndex) {
  if(uPond) roseIndex=mod(roseIndex,6.);
  float bloom =
      clamp((uTimeline - arrivalTime(roseIndex) - .25) / (roseIndex < .5 ? 1.45 : 1.8), 0., 1.);
  return bloom * bloom * (3. - 2. * bloom);
}
vec3 roseCenter(float roseIndex) {
  if(uWrap>0) return uLayout[min(int(roseIndex),11)].xyz;
  vec3 center = roseIndex < .5    ? vec3(0., .92, .24)
         : roseIndex < 1.5 ? vec3(-.60, 1.20, -.32)
         : roseIndex < 2.5 ? vec3(.62, 1.15, -.30)
         : roseIndex < 3.5 ? vec3(-.92, .80, .02)
         : roseIndex < 4.5 ? vec3(.94, .72, .04)
         : roseIndex < 5.5 ? vec3(.03, 1.33, -.64)
                           : vec3(-.02, .50, .54);
  // The bud rides up with the stem and settles into a gentle sway.
  float growth = smoothstep(-.65, .78, uTimeline - arrivalTime(roseIndex));
  float breeze = sin(uMotionTime * 1.28 + roseIndex * .86);
  center += tulipWeight(roseIndex) * vec3(.055 * breeze * growth,
      -.56 * (1. - growth), .026 * growth * cos(uMotionTime + roseIndex));
  return center;
}
vec3 beadPosition(float pieceIndex) {
  float seed = randomValue(pieceIndex), secondSeed = randomValue(pieceIndex + 40.),
        side = mod(pieceIndex, 2.) * 2. - 1.;
  if (pieceIndex > 27.5) {
    float angle = 1.5708 + side * (.5 + .9 * seed);
    vec3 position = wrapperPosition(angle, .70 + .16 * secondSeed);
    return position * vec3(.92, 1., .8) + vec3(0., .10, 0.);
  }
  float angle =
      1.5708 + side * (1.02 + 2.12 * (floor(pieceIndex * .5) + .5 + .5 * (seed - .5)) / 14.);
  vec3 position = wrapperPosition(angle, .86 + .17 * secondSeed);
  return position + vec3(cos(angle), .25, sin(angle)) * (.07 + .10 * seed);
}
// The first three flower grids become rays, seed spirals and a pair of leaves.
bool extraGrid(float part, float groupIndex, float pieceIndex) {
  if (part < .5)
    return groupIndex > 2.5 || (groupIndex > 1.5 && pieceIndex > 1.5) ||
           (groupIndex > .5 && groupIndex < 1.5 && pieceIndex > 8.5);
  return part > 1.5 && part < 3.5 && (part > 2.5 || pieceIndex > .5);
}
bool hiddenGrid(float part, float groupIndex, float pieceIndex) {
  if (part < .5 && kind == LILY && pieceIndex > 11.5) return true;
  if (uSunflower >= 1.) return extraGrid(part, groupIndex, pieceIndex);
  return uSunflower <= 0. && tulip >= 1. && part < .5 && pieceIndex < 20.5;
}
vec3 sunflowerCenter() {
  return vec3(.045 * sin(uMotionTime), .77, .34);
}
vec3 sunflowerPosition(float groupIndex, float pieceIndex, float across, float along) {
  vec3 center = sunflowerCenter();
  float growth = smoothstep(1.9, 3.2, uTimeline);
  if (groupIndex > 1.5) {
    float side = pieceIndex < .5 ? -1. : 1.;
    float width = .25 * sin(3.14159 * along);
    return vec3(center.x + side * along * 1.10, -.36 + .32 * sin(2.6 * along)
                + .13 * side + across * width, .28 + .12 * along - .10 * abs(across));
  }
  vec3 local;
  if (groupIndex < .5) {
    float phase = pieceIndex * 6.283185 / 29.;
    float opening = smoothstep(2.15, 4.2, uTimeline - .54 * pieceIndex / 29.);
    float angle = phase + .42 * (1. - opening) + .035 * sin(phase * 5.) * along;
    float radius = .36 + along * (.78 + .095 * cos(pieceIndex * 3.03)) * (.18 + .82 * opening);
    float width = .152 * pow(max(0., sin(3.14159 * (.13 + .87 * along))), .72);
    vec2 ray = vec2(cos(angle),sin(angle));
    local = vec3(ray * radius + vec2(-ray.y,ray.x) * across * width,
                 .045 * cos(pieceIndex * 3.03) + .09 * sin(along * 4.)
                 + .52 * (1. - opening) * along + .04 * across * across);
  } else {
    float angle = (pieceIndex + across * .5) * 6.283185 / 9. + along * 1.65;
    float radius = .46 * along;
    local = vec3(radius * cos(angle), radius * sin(angle), .21 - .10 * along * along);
  }
  return center + rotateVector(local, vec3(1.,0.,0.), -.43) * growth;
}
// Tulips use the six densest grids and two adjacent grids for leaves.
vec3 tulipPosition(float pieceIndex, float across, float along, float bloom) {
  if (pieceIndex < 22.5) {
    float side = pieceIndex < 21.5 ? -1. : 1.;
    float width = .23 * sin(3.14159 * along);
    return vec3(side * (.06 + 1.12 * along), -.94 + 1.59 * along,
                width * across + .17 * along + .11 * along * across * across);
  }

  // Two overlapping whorls of three petals curve inward at the lip.
  float petal = pieceIndex - 23.;
  float outer = mod(petal, 2.);
  float opening = smoothstep(.14 * (1. - outer), 1., bloom);
  float tip = smoothstep(.63, 1., along);
  float radius = .065 + (.45 + .065 * outer) * sqrt(max(0., sin(1.94 * along)));
  radius += tip * mix(-.40, .055 + .08 * outer, opening);
  radius += .028 * sin(3.14159 * along) * (1. - across * across);
  float angle = petal * 1.047198 + across * (1.10 - .40 * tip) + .10 * along;
  float height = -.40 + along * (1.50 - .09 * outer + .055 * sin(4.3 * petal));
  height -= tip * (.22 * across * across + .07 * opening);
  return vec3(cos(angle) * radius, height, sin(angle) * radius);
}

// 0 petal, 1 paper, 2 stem, 3 green bead, 5 bow, 6 knot, 7 ribbon, 8 thread, 9 loose petal, 10 point of light
// Flower coordinates use the stem as the vertical axis.
vec3 radialPoint(float angle, float radius, float width, float height) {
  vec2 axis = vec2(cos(angle),sin(angle));
  vec2 horizontal = axis * radius + vec2(-axis.y,axis.x) * width;
  return vec3(horizontal.x,height,horizontal.y);
}
vec3 gardenFlower(float piece, float across, float along, float opening) {
  float curve = sin(3.14159 * clamp(along,0.,1.));
  float edge = across * across;
  float angle = piece * 2.399963;
  float spread = .25 + .75 * opening;
  if(kind==9){
    // Recurved petals under long, rising filaments.
    if(piece<13.5){
      float curl=along*(1.2+opening*2.8);
      return radialPoint(angle+.25*curve,(.07+.89*sin(2.1*along))*spread,
        across*.116*curve,-.19+.51*sin(curl)+.08*sin(3.*angle)*along+.055*edge);
    }
    float radius=(.12+(.96+.19*cos(angle*3.))*along)*spread;
    float height=-.13+.31*along+(.82+.26*sin(angle*4.))*along*along;
    return radialPoint(angle,radius,across*(.009+.046*smoothstep(.93,.99,along)),height);
  }
  if(kind==8){
    if(piece<8.5) return radialPoint((piece+across*.5)*.698132,.42*along,0.,.24-.12*along*along);
    return radialPoint((piece-9.)*.314159,.32+.88*along*spread,
      across*.18*pow(curve,.65),.08+.10*curve+.5*(1.-opening)*along);
  }
  if (kind == LILY) {
    // Six recurved petals surround six stamens.
    if (piece < 5.5) {
      float flare = pow(along, 2.4);
      return radialPoint(piece * 1.0472, (.06 + 1.15 * along) * spread,
          across * .39 * pow(curve,.68), -.33 + 1.46 * along - .99 * flare * opening
          + .12 * edge * curve + .09 * mod(piece,2.));
    }
    return radialPoint(piece * 1.0472, .24 * along, across * (.014 + .055 * smoothstep(.84,.94,along)), -.26 + along * .96);
  }
  if ((kind == LAVENDER && piece > 27.5) || (kind == BLUEBELL && piece > 24.5)) {
    if (piece > 27.5) {
      vec3 stalk = radialPoint(across * 3.14159,.026,0.,-.52 + 1.58 * along);
      if (kind == LAVENDER) stalk.x += .07 * along * sin(uMotionTime);
      return stalk;
    }
    float branch = piece - 24.;
    return radialPoint(branch * 2.4, .27 * along, across * .024,.11 + branch * .213 + .055 * curve);
  }
  if (kind == LAVENDER) {
    // Paired florets taper toward the end of each spike.
    float level = floor(piece / 2.) / 14.;
    float size = (.31 - .13 * level) * smoothstep(.36 * level, .6 + .36 * level, opening);
    float turn = floor(piece / 2.) * 1.57 + mod(piece,2.) * 3.14159;
    return radialPoint(turn, .016 + size * along, across * size * .39 * curve,
        -.47 + 1.44 * level + size * (.83 * along + .15 * edge))
        + vec3(.07 * level * sin(uMotionTime),0.,0.);
  }
  if (kind == PEONY) {
    float ring = piece / 28.;
    float ruffle = sin(10. * across + piece) * .075 + .035 * sin(across * 19.);
    float radius = .06 + (.26 + .77 * ring) * sin(along * 1.88) * (.54 + .46 * opening);
    return radialPoint(angle + .26 * along, radius, across * (.18 + .31 * ring) * sin(2.12 * along),
        -.37 + (1.24 - .44 * ring) * along + ruffle * along * along - .11 * edge);
  }
  if (kind == BLUEBELL) {
    // Five hanging bells with flared, scalloped lips.
    float bell = floor(piece / 5.);
    float turn = bell * 2.4;
    float lip = smoothstep(.73,1.,along);
    float radius = (.03 + .156 * sin(along * 2.14) + .10 * lip) * spread;
    vec3 anchor = radialPoint(turn,(bell < .5 || bell > 3.5) ? .02 : .265,0.,.11 + bell * .213);
    vec3 cup = radialPoint((mod(piece,5.) + across * .5) * 1.256637, radius, 0.,
        -.51 * along + .09 * lip * edge);
    return anchor + cup + radialPoint(turn,.11 * along,0.,0.);
  }
  if (kind == LOTUS) {
    float tier = floor(piece / 8.);
    float tilt = .15 + (.24 + .37 * tier) * opening;
    return radialPoint(angle, .07 + sin(tilt) * along * 1.08 + .18 * curve,
       across * (.24 + .048 * tier) * pow(curve,.75),
       -.26 + cos(tilt) * along + .13 * edge * curve);
  }
  // Daisy disk and twenty rounded rays.
  if (piece < 8.5) {
    return radialPoint((piece + across * .5) * .698132, .307 * along, 0., .20 - .107 * along * along);
  }
  return radialPoint((piece - 9.) * .314159, .225 + .85 * along * spread,
      across * .135 * sqrt(max(0.,1. - pow(abs(2. * along - 1.),4.))),
      .056 + .11 * curve + .58 * (1. - opening) * along + .06 * sin(piece));
}

// Each of the six flowers has a mirrored mesh beneath the pond.
vec3 pondPoint(float part,float group,float piece,float across,float along){
  float slot=part<.5 ? group : piece;
  float index=mod(slot,6.);
  vec3 center=index<.5 ? vec3(0.,1.20,.22) :
              index<1.5 ? vec3(-1.08,.84,.22) :
              index<2.5 ? vec3(.91,1.23,-.18) :
              index<3.5 ? vec3(-.66,1.63,-.38) :
              index<4.5 ? vec3(1.23,.54,.46) : vec3(.37,1.74,-.55);
  float elapsed=uTimeline-arrivalTime(index);
  float size=(index<.5 ? .61 : .46+.026*cos(index))*smoothstep(0.,.46,elapsed);
  center.x+=.035*sin(uMotionTime*1.2+index);
  vec3 root=vec3(center.x*.33,0.,center.z*.55);
  center=mix(root,center,smoothstep(-1.,.24,elapsed));
  vec3 point;
  if(part<.5){
    vec3 flower=gardenFlower(piece,across,along,bloomProgress(index));
    flower.y+=.19;
    flower=rotateVector(flower,vec3(0,1,0),index*1.9);
    point=center+size*rotateVector(flower,vec3(0,0,1),-.22*center.x);
  }else{
    point=mix(root,center,vec3(along*along,along,along*along));
    point+=.018*vec3(cos(across*3.14159),0.,sin(across*3.14159));
  }
  if(slot>=6.){
    point.y=-point.y;
    point.x+=smoothstep(0.,.25,-point.y)*(.018*sin(65.*point.y+2.4*uMotionTime)
                                        +.012*sin(27.*point.y-uMotionTime));
  }
  return point;
}
vec3 surfacePosition(float part, float roseIndex, float pieceIndex, float across, float along) {
  if(uPond) return pondPoint(part,roseIndex,pieceIndex,across,along);
  vec3 position;
  if (part < .5) {
    float bloom = bloomProgress(roseIndex),
          scaleFactor =
              (roseIndex < .5 ? .52 : .385) * mix(.62, 1., bloom) *
              (1. - pow(1. - clamp((uTimeline - arrivalTime(roseIndex)) / .45, 0., 1.), 3.) +
               .0001);
    float opening = min(1., bloom + .012 * sin(uMotionTime * .8 + roseIndex));
    float blend = tulipWeight(roseIndex);
    float swirl = 4. * blend * (1. - blend);
    position = vec3(0.);
    if (kind != 0) {
      position = gardenFlower(pieceIndex, across, along, opening);
    } else if (blend < 1.) {
      position = petalPosition(pieceIndex, across, along, opening) * (1. - blend);
    }
    if (blend > 0. && pieceIndex > 20.5) {
      float elapsed = uTimeline - arrivalTime(roseIndex);
      float unfurl = smoothstep(.42, 2.12, elapsed - .09 * mod(pieceIndex, 3.));
      float lift = sin(3.14159 * unfurl);
      vec3 tulip = tulipPosition(pieceIndex, across, along,
          unfurl * smoothstep(.34, .96, blend));
      tulip.y *= .73 + .27 * unfurl + .13 * lift;
      tulip = rotateVector(tulip, vec3(0,1,0), .82 * (1. - unfurl));
      position += blend * tulip;
    }
    if(uWrap>0) scaleFactor *= uLayout[int(roseIndex)].w / (roseIndex < .5 ? .52 : .385);
    position *= scaleFactor;
    position = rotateVector(position, vec3(0,1,0), swirl * .68);
    position.y += .09 * swirl;
    position = rotateVector(position, vec3(0, 1, 0), roseIndex * 1.9 + (roseIndex < .5 ? .12 : 0.));
    vec3 center = roseCenter(roseIndex),
         normal = normalize(vec3(center.x * .42, 1., center.z * .50 + .16));
    if (kind == DAISY || kind == 8 || kind == LILY)
      normal = normalize(vec3(center.x * .36,.72,.91 + .18 * center.z));
    vec3 tiltAxis = cross(vec3(0, 1, 0), normal);
    position =
        rotateVector(position, normalize(tiltAxis + 1e-6), asin(clamp(length(tiltAxis), 0., 1.)));
    position += center;
  } else if (part < 1.5)
    position = wrapperPosition(across * 3.14159 + 1.5708, along);
  else if (part < 2.5) {
    vec3 stemTop = pieceIndex < 6.5   ? roseCenter(pieceIndex) - vec3(0., .20, 0.)
                   : pieceIndex < 8.5 ? vec3((pieceIndex * 2. - 15.) * .30, .15, .12)
                                      : beadPosition((pieceIndex - 9.) * 2. + mod(pieceIndex, 2.)),
         stemBase = vec3(stemTop.x * .07, -.86, stemTop.z * .07);
    if (uWrap>0 && pieceIndex<11.5) stemTop = roseCenter(pieceIndex);
    if (kind == DAISY && pieceIndex < 6.5) {
      stemTop = roseCenter(pieceIndex);
      stemTop += .065 * normalize(vec3(stemTop.x * .36,.72,.91 + .18 * stemTop.z));
    }
    float progress = along;
    position = mix(stemBase, stemTop, vec3(pow(progress, 1.12), progress, pow(progress, 1.12)));
    float radius = pieceIndex < 8.5 ? .030 : .013;
    position += vec3(cos(across * 3.14159), 0., sin(across * 3.14159)) * radius;
  } else if (part < 3.5) {
    float latitude = (along - .5) * 3.0, angle = across * 3.14159,
          radius = (.066 + .022 * randomValue(pieceIndex + 9.)) *
                   smoothstep(0., .5, uTimeline - 2.3 - .7 * randomValue(pieceIndex));
    position = beadPosition(pieceIndex) +
               vec3(cos(latitude) * sin(angle), sin(latitude), cos(latitude) * cos(angle)) * radius;
    position.y += .008 * sin(uMotionTime + pieceIndex);
  } else if (part < 5.5) {
    float phase = along * 6.28318;
    vec2 bowCenter =
             vec2(pieceIndex * .43 * sin(phase * .5),
                  .172 * sin(phase) * pow(abs(sin(phase * .5)), .7) + .035 * sin(phase * .5)),
         tangent = normalize(vec2(pieceIndex * .215 * cos(phase * .5),
                                  .150 * cos(phase) + .0175 * cos(phase * .5)));
    position = vec3(bowCenter + vec2(-tangent.y, tangent.x) * across * .047,
                    .235 + .05 * sin(phase * .5) + .02 * across);
    position.y -= .80;
  } else if (part < 6.5) {
    float angle = across * 3.14159, latitude = (along - .5) * 3.14159;
    position = vec3(.062 * cos(latitude) * sin(angle), -.80 + .062 * sin(latitude),
                    .235 + .055 * cos(latitude) * cos(angle));
  } else if (part < 7.5)
    position =
        vec3(pieceIndex * (.030 + .21 * pow(along, .8) + .045 * along * along) + across * .044,
             -.82 - .98 * along + .012 * pieceIndex * across,
             .235 + .12 * pow(along, .6) + .012 * sin(along * 9. + uMotionTime * .8));
  else if (part < 8.5) {
    position = mix(vec3(.03, -.83, .31), vec3(.375, -1.085, .385), along);
    position.y -= .025 * sin(3.14159 * along);
  } else {
    float angle = randomValue(pieceIndex) * 6.283, seed = randomValue(pieceIndex + 7.),
          secondSeed = randomValue(pieceIndex + 13.),
          phase = uMotionTime * (.16 + .10 * seed) + secondSeed * 9., y = 2.2 - mod(phase, 4.6),
          radius = (part < 9.5 ? 1.15 : .9) + 1.05 * seed;
    vec3 center = vec3(cos(angle + phase * .22) * radius + .16 * sin(uMotionTime * .7 + pieceIndex),
                       y, sin(angle + phase * .22) * radius);
    position = center;
    if (part < 9.5) {
      vec3 localPosition = vec3(across * .066 * sin(3.0 * (along * .84 + .12)), (along - .5) * .155,
                                .06 * (across * across + (along - .5) * (along - .5) * 2.));
      localPosition = rotateVector(localPosition, normalize(vec3(seed - .5, secondSeed - .3, .4)),
                                   uMotionTime * (.6 + seed) + pieceIndex);
      position = center + localPosition * (.62 + .6 * secondSeed);
    }
  }
  if (uSunflower > 0.) {
    if (extraGrid(part, roseIndex, pieceIndex)) {
      position = mix(position, sunflowerCenter(), uSunflower);
    } else if (part < .5) {
      vec3 target = sunflowerPosition(roseIndex, pieceIndex, across, along);
      position = mix(position, target, uSunflower);
    } else if (part > 1.5 && part < 2.5) {
      vec3 stem = mix(vec3(0.,-.86,0.), sunflowerCenter(), along);
      stem += .058 * vec3(cos(across * 3.14159),0.,sin(across * 3.14159));
      position = mix(position, stem, uSunflower);
    }
  }
  if (uFold > 0. && (part < .5 || (part > 1.5 && part < 3.5))) {
    vec3 pivot = vec3(0.,.39,.12);
    position = pivot + rotateVector(position - pivot,vec3(0,1,0),1.7 * uFold) * (1. - uFold);
  }
  if (part < 8.5) {
    float sway = smoothstep(-1.6, 1.2, position.y);
    position.x += .022 * sin(uMotionTime * .8) * sway;
    position.z += .015 * sin(uMotionTime * .63 + 1.) * sway;
  }
  return position;
}
float revealTime(float part, float roseIndex, float pieceIndex, float along) {
  if(uPond && part>1.5) return -1.;
  return part < .5    ? arrivalTime(roseIndex)
         : part < 1.5 ? (along < .34 ? .05 + 1.3 * along : .55 + 2.6 * (along - .34))
         : part < 2.5 ? (pieceIndex < 8.5 ? 1.55 : 1.75) + .9 * along
         : part < 3.5 ? 2.3 + .7 * randomValue(pieceIndex)
         : part < 5.5 ? .75 + .5 * (1. - abs(2. * along - 1.))
         : part < 6.5 ? .65
         : part < 7.5 ? .75 + .7 * along
         : part < 8.5 ? 1.0 + .3 * along
         : part < 9.5 ? 6.6 + 1.5 * randomValue(pieceIndex)
                      : .1 + 1.5 * randomValue(pieceIndex);
}
vec3 shadeSurface(float part, float roseIndex, float pieceIndex, float across, float along,
                  vec3 normal, vec3 viewDirection) {
  normal = dot(normal, viewDirection) < 0. ? -normal : normal;
  float lighting = .5 + .5 * dot(normal, normalize(vec3(-.30, .75, .60)));
  vec3 color;
  if (part < .5 || (part > 8.5 && part < 9.5)) {
    float bloom = part < .5 ? bloomProgress(roseIndex) : 1., ringFactor = part > 1.           ? .75
                                                                          : pieceIndex < 8.5  ? 0.
                                                                          : pieceIndex < 12.5 ? .25
                                                                          : pieceIndex < 17.5 ? .5
                                                                          : pieceIndex < 22.5 ? .75
                                                                                              : 1.;
    if (ringFactor < .1)
      color = mix(darkColor * .8, baseColor,
                  .12 + .88 * smoothstep(.45, .97, along) * (.35 + .65 * lighting)) +
              brightColor * .10 * smoothstep(.85, 1., along);
    else {
      float shading =
          smoothstep(.55 - .45 * ringFactor, 1.02, along) * (.15 + .85 * lighting * lighting);
      color = mix(darkColor * .42,
                  mix(baseColor, brightColor, .06 + .12 * ringFactor) * .98, shading);
      color = mix(color, mix(baseColor, brightColor, .72) * 1.02,
                  smoothstep(.45, 1., along) * (.05 + .42 * ringFactor) * lighting);
      if (part > 1.)
        color = mix(baseColor * .60, mix(baseColor, brightColor, .55), along) *
                (.45 + .65 * lighting);
      else
        color = mix(color, mix(brightColor, vec3(1.), .55), smoothstep(.945, .99, along) * .80);
    }
    if (part < 1.)
      color = mix(mix(darkColor, baseColor, .12 + .55 * lighting * lighting) *
                      (.75 + .25 * along),
                  color, smoothstep(.12, .75, bloom));
    color *= 1. + .50 * uPulse;
    if (part < .5 && kind != 0) {
      float edge = smoothstep(.64,1.,along);
      color = mix(baseColor, brightColor, .14 + .58 * edge + .14 * cos(7. * across));
      color *= (.51 + .56 * lighting) * (.56 + .5 * along + .29 * uPulse);
      if (kind == 9 && pieceIndex > 13.5)
        color=mix(baseColor,vec3(1.,.68,.21),smoothstep(.91,.98,along));
      if (kind == LAVENDER) color *= .7 + .42 * randomValue(pieceIndex);
      if (kind == LILY && pieceIndex > 5.5)
        color = mix(vec3(.52,.69,.21),vec3(1.,.45,.06),smoothstep(.80,.89,along));
      if ((kind == BLUEBELL && pieceIndex > 24.5) || (kind == LAVENDER && pieceIndex > 27.5))
        color = vec3(.16,.58,.30);
      if(kind==8 && pieceIndex<8.5) color=mix(vec3(.22,.07,.02),vec3(.82,.39,.08),along*lighting);
      if (kind == DAISY && pieceIndex < 8.5)
        color = mix(vec3(.99,.39,.012),vec3(1.,.85,.12),along) * (.8 + .2 * lighting);
    }
    if (part < .5 && pieceIndex > 20.5 && tulip > 0.) {
      float rim = smoothstep(.70, 1., along);
      float stripes = .06 * cos(across * 19. + pieceIndex);
      vec3 tulip = mix(darkColor, baseColor, .30 + .62 * along + stripes);
      tulip = mix(tulip, brightColor, .52 * rim + .24 * lighting);
      tulip *= (.64 + .56 * lighting) * (1. + .45 * uPulse);
      if (pieceIndex < 22.5)
        tulip = mix(vec3(.02,.16,.10), vec3(.20,.78,.47), along) * (.55 + .5 * lighting);
      color = mix(color, tulip, tulipWeight(roseIndex));
    }
    if (part < .5 && uSunflower > 0.) {
      vec3 sunColor;
      if (roseIndex < .5) {
        float ridge = .08 * cos(across * 8. + along * 3.);
        sunColor = mix(baseColor, brightColor, .53 * along + ridge + .13);
        sunColor *= (.68 + .42 * lighting) * (.76 + .34 * along + .24 * uPulse);
      } else if (roseIndex < 1.5) {
        float seed = pow(abs(cos(across * 17. + along * 39.) * sin(along * 63.)), 3.);
        sunColor = mix(vec3(.19,.055,.016),vec3(.94,.49,.105),
                       .36 * along + .47 * seed + .15 * smoothstep(.85,1.,along));
      } else {
        sunColor = mix(vec3(.03,.23,.09),vec3(.38,.85,.32),along) * (.56 + .44 * lighting);
      }
      color = mix(color, sunColor, uSunflower);
    }
    return color;
  }
  if (part < 1.5) {
    float z = normal.z;
    color = (uWrap>0 ? mix(uPaper,uTrim,smoothstep(.94,1.,along)) : vec3(.88, .80, .79)) * (.16 + .80 * lighting * lighting) * (along < .34 ? .80 : 1.);
    return color * (1. + .35 * uPulse);
  }
  if (part < 2.5)
    return vec3(.03, .33, .20) * (.35 + .85 * lighting);
  if (part < 3.5)
    return vec3(.03, .36, .21) * (.22 + .95 * lighting * lighting) +
           vec3(.05, .12, .10) * pow(lighting, 6.);
  return (uWrap>0 ? uTrim : vec3(.90, .88, .86)) * (.26 + .50 * lighting) * (1. + .7 * uPulse);
}
vec3 surfaceColor(float part,float group,float piece,float across,float along,
                  vec3 normal,vec3 viewDirection){
  vec3 color=shadeSurface(part,group,piece,across,along,normal,viewDirection);
  if(uPond && (part<.5 ? group : piece)>=6.) color*=vec3(.32,.41,.55);
  return color;
}
// The glowing tip that draws each component
float tipGlow(float part, float age) {
  return part < .5 || part > 8.5 ? 0.
         : part < 1.5            ? exp(-max(age, 0.) * 3.6)
         : part < 2.5            ? exp(-max(age, 0.) * 7.)
         : part < 3.5            ? .5 * exp(-max(age, 0.) * 5.)
                                 : exp(-max(age - .05, 0.) * 8.);
}
vec3 glowColor(float part) {
  return part > 1.5 && part < 3.5 ? vec3(.35, .95, .70) : vec3(1.3, 1.24, 1.18);
}
`;
  const transformVertexShader = sharedShader + `

layout(location = 0) in vec4 coordinates;
layout(location = 1) in vec4 attributes;
layout(location = 2) in vec2 sizeAndGroup;
uniform mat4 uViewProjection;
uniform vec3 uEye, uCameraRight, uCameraUp;
uniform vec4 uPointer;
uniform float uAspectRatio, uReadingProgress;
uniform vec3 uViewInfo, uMessageLayout;
out vec4 outPosition;
out vec3 outRight, outUp;
out vec4 outColor;
void main() {
  float part = coordinates.x, pieceIndex = coordinates.y, across = coordinates.z,
        along = coordinates.w, seed = attributes.x, secondSeed = attributes.y,
        glyphSize = sizeAndGroup.x, roseIndex = floor(sizeAndGroup.y + .01),
        highlighted = step(.1, sizeAndGroup.y - roseIndex);
  if (!prepareGrid(part,roseIndex,pieceIndex) || hiddenGrid(part, roseIndex, pieceIndex)) {
    outPosition = outColor = gl_Position = vec4(0.);
    outRight = outUp = vec3(0.);
    return;
  }
  // Fill the disk to its center. The original inner rose rows start at 25%.
  if (part < .5 && roseIndex == 1. && pieceIndex < 8.5)
    along = mix(along, max(0., (along - .25) / .75), uSunflower);
  if (part < .5 && kind != 0 && pieceIndex < 8.5) along = max(0., (along - .25) / .75);
  vec3 position = surfacePosition(part, roseIndex, pieceIndex, across, along),
       acrossTangent =
           surfacePosition(part, roseIndex, pieceIndex, across + .012, along) - position,
       alongTangent = surfacePosition(part, roseIndex, pieceIndex, across, along + .012) - position;
  vec3 normal = normalize(cross(alongTangent, acrossTangent) + 1e-9),
       viewDirection = normalize(uEye - position), color;
  if (part > 9.5)
    color = mix(darkColor, baseColor, .35) * (.35 + .5 * seed);
  else
    color = surfaceColor(part, roseIndex, pieceIndex, across, along, normal, viewDirection);
  if (dot(normal, viewDirection) < 0.)
    normal = -normal;
  float age = uTimeline - revealTime(part, roseIndex, pieceIndex, along) -
              (part > .5 && part < 1.5 ? .28 * seed : 0.),
        opacity = smoothstep(0., part < .5 ? .12 : .10, age), glow = tipGlow(part, age);
  if (part > .5 && part < 1.5) {
    float wrapAngle = coordinates.z * 3.14159, frontFactor = .5 + .5 * cos(wrapAngle);
    position += (vec3(seed, secondSeed, fract(seed * 7.3)) - .5) * .10 * exp(-max(age, 0.) * 4.);
    color *= along > .36 ? mix(.80, 1.05, frontFactor) : 1.;
    color *= .62 + .62 * secondSeed;
  }
  if (part > 4.5 && part < 8.5) {
    color *= .62 + .66 * secondSeed;
    color += vec3(1., .97, .93) * .8 * pow(max(0., sin(uMotionTime * 1.7 + seed * 43.)), 26.);
  }
  if (part < .5)
    color *= .88 + .24 * secondSeed;
  color = mix(color, glowColor(part), glow * (part < 1.5 ? .75 : 1.));
  if (part < .5 && uReadingProgress > 0. && (roseIndex < .5 || uSunflower < .5)) {
    vec4 projected = uViewProjection * vec4(position, 1.);
    float glyphUp = projected.y / projected.w;
    float screenDistance = abs(projected.x / projected.w) * min(1., uAspectRatio * 1.35),
          bandOffset = glyphUp - mix(-1.3, 1.2, clamp((uTimeline - 5.9) / 1.3, 0., 1.)),
          lightIntensity = exp(-bandOffset * bandOffset * 5.) * exp(-pow(screenDistance / .80, 6.));
    color = mix(color,
                highlighted > .5 ? mix(mix(baseColor, brightColor, .5) * .34,
                                       mix(brightColor, vec3(1.), .75) * 1.15, lightIntensity)
                                 : color * .10,
                uReadingProgress * (pieceIndex < 8.5 ? .35 : 1.));
  }
  // Letters always face the viewer.
  vec3 randomDirection =
      normalize(vec3(seed - .5, secondSeed - .5, fract(seed * 7.31 + secondSeed) - .5) + 1e-4);
  vec4 clipPosition = uViewProjection * vec4(position, 1.);
  vec2 pointerOffset = clipPosition.xy / clipPosition.w - uPointer.xy;
  pointerOffset.x *= uAspectRatio;
  float displacement =
      exp(-dot(pointerOffset, pointerOffset) / (uPointer.w * uPointer.w)) * uPointer.z;
  vec3 worldPosition = position + (normal * .42 + randomDirection * .30 + vec3(0, .16, 0)) *
                                      displacement * (.25 + seed);
  float spin = displacement * (1. + 3. * secondSeed) * (seed - .5) * 4.;
  // Spare rose letters spiral out as sparks while the shared petals reshape.
  if (part < .5 && tulip > 0. && tulip < 1.) {
    float blend = tulipWeight(roseIndex);
    float shimmer = 4. * blend * (1. - blend);
    if (pieceIndex < 20.5) {
      float phase = seed * 6.28318 + blend * 4.5;
      float radius = shimmer * (.12 + .62 * secondSeed);
      worldPosition += vec3(radius * cos(phase), shimmer * (.12 + seed * .57),
                            radius * sin(phase));
      opacity *= 1. - smoothstep(.04, .88, blend);
      glyphSize *= 1. - .72 * shimmer;
      spin += shimmer * (seed - .5) * 5.;
    }
    color += shimmer * shimmer * mix(brightColor, vec3(1.), .5) * (.25 + .7 * seed);
  }
  vec3 glyphRight = uCameraRight * cos(spin) + uCameraUp * sin(spin),
       glyphUp = uCameraUp * cos(spin) - uCameraRight * sin(spin);
  float glyphIndex = dot(acrossTangent, uCameraRight) < 0. ? attributes.w : attributes.z;
  float displaySize = glyphSize * (1. + .35 * glow);
  float messageSize = 0.;
  if (part > 10.5) { // The message rises from the card, pauses for reading and enters the rose.
    float distanceToText = uViewInfo.z * .5, halfHeight = distanceToText * uViewInfo.x,
          halfWidth = halfHeight * uViewInfo.y,
          spacing = min(min(1.66 * halfWidth / uMessageLayout.y, .20 * halfWidth),
                        min(.15 * halfHeight, 1.10 * halfHeight / (uMessageLayout.x * 1.75)));
    vec3 forwardAxis = cross(uCameraRight, uCameraUp);
    age = uTimeline - 1.75 - .32 * secondSeed - .03 * (seed + uMessageLayout.y * .5);
    float riseProgress = 1. - pow(1. - clamp(age / 1.2, 0., 1.), 3.),
          mergeProgress = clamp((uTimeline - 5.9 - .012 * pieceIndex) / .75, 0., 1.);
    mergeProgress = mergeProgress * mergeProgress * (3. - 2. * mergeProgress);
    vec3 messagePosition =
        uEye - forwardAxis * distanceToText + uCameraRight * seed * spacing +
        uCameraUp * (((uMessageLayout.x - 1.) * .5 - secondSeed) * spacing * 1.75 +
                     .02 * spacing * sin(uMotionTime * 2. + seed));
    worldPosition = mix(vec3(.60, -1.20, .46), messagePosition, riseProgress) +
                    uCameraRight * sin(riseProgress * 3.1416) * .10 * sin(pieceIndex * 2.4);
    // Tulip letters trace a helix on their way into the central cup.
    float arc = 3.14159 * mergeProgress;
    worldPosition += tulipWeight(0.) * sin(arc) * .27 *
        (uCameraRight * cos(2. * arc + seed) + uCameraUp * sin(2. * arc + seed));
    worldPosition =
        mix(worldPosition,
            roseCenter(0.) + vec3(cos(pieceIndex * 2.4) * .45, .05, sin(pieceIndex * 2.4) * .45),
            mergeProgress);
    messageSize = spacing / .62 * mix(.3, 1., riseProgress) * (1. - .75 * mergeProgress);
    opacity =
        secondSeed < 0. ? 0. : smoothstep(0., .12, age) * (1. - smoothstep(.88, 1., mergeProgress));
    color = mix(vec3(1., .97, .98), brightColor, .12) * (1. + .5 * exp(-max(age, 0.) * 2.));
    viewDirection = forwardAxis;
    position = worldPosition;
    glyphIndex = attributes.z;
    glyphRight = uCameraRight;
    glyphUp = uCameraUp;
  }
  if (part < .5)
    displaySize *= mix(.72, 1., along) * mix(.6, 1., bloomProgress(roseIndex)) *
                   smoothstep(0., .4, uTimeline - arrivalTime(roseIndex));
  if (extraGrid(part, roseIndex, pieceIndex)) {
    opacity *= 1. - smoothstep(.04,.82,uSunflower);
  } else if (part < .5) {
    displaySize *= mix(1., roseIndex < .5 ? .90 : roseIndex < 1.5 ? .68 : 1.6, uSunflower);
    if (tulip >= 1. && pieceIndex < 20.5) opacity *= smoothstep(0.,.25,uSunflower);
  }
  if (part < .5) {
    if (kind == LAVENDER || kind == BLUEBELL) displaySize *= .58;
    if (kind == 9 && pieceIndex > 13.5) displaySize *= .44;
    if (kind == LILY && pieceIndex > 5.5) displaySize *= .57;
    float sparkle = sin(3.14159 * uFold);
    worldPosition += randomDirection * sparkle * (.15 + .46 * seed);
    color += brightColor * sparkle * secondSeed;
    opacity *= 1. - smoothstep(.35,.99,uFold);
  }
  if(uWrap>0 && part<.5) {
    float fraction=uLayout[int(roseIndex)].w;
    displaySize*=clamp(fraction/.41,.35,1.3);
    opacity*=smoothstep(.01,.21,fraction);
    worldPosition+=randomDirection*.26*(1.-smoothstep(.01,.22,fraction));
  }
  if (part > 10.5)
    displaySize = messageSize;
  outPosition = vec4(
      worldPosition + viewDirection * (displaySize * .42 + .030 * highlighted * uReadingProgress),
      opacity);
  outRight = glyphRight * displaySize * .31;
  outUp = glyphUp * displaySize * .5;
  outColor = vec4(color * (1. + .5 * min(displacement, 1.)),
                  glyphIndex + (part < .5 || (part > 8.5 && part < 9.5) ||
                                        (part > 4.5 && part < 7.5) || part > 10.5
                                    ? 128.
                                    : 0.));
  gl_Position = vec4(0);
}
`;
  const glyphVertexShader = `#version 300 es
precision highp float;
layout(location = 0) in vec2 corner;
layout(location = 1) in vec4 center;
layout(location = 2) in vec3 rightAxis;
layout(location = 3) in vec3 upAxis;
layout(location = 4) in vec4 glyphColor;
uniform mat4 uViewProjection;
out vec2 uv;
out vec4 tint;
flat out float glowFlag;
void main() {
  gl_Position =
      center.w < .01
          ? vec4(2, 2, 2, 1)
          : uViewProjection * vec4(center.xyz + rightAxis * corner.x + upAxis * corner.y, 1.);
  vec2 localUV = corner * .5 + .5;
  localUV.y = 1. - localUV.y;
  float atlasIndex = floor(glyphColor.w + .5);
  glowFlag = step(127.5, atlasIndex);
  atlasIndex -= 128. * glowFlag;
  uv = (vec2(mod(atlasIndex, 16.), floor(atlasIndex / 16.)) + localUV) / vec2(16., 8.);
  tint = vec4(glyphColor.rgb, center.w);
}
`;
  const glyphFragmentShader = `#version 300 es
precision highp float;
in vec2 uv;
in vec4 tint;
flat in float glowFlag;
uniform sampler2D uSource;
out vec4 outputColor;
void main() {
  float glow = glowFlag;
  float coverage = texture(uSource, uv, -.6).r;
  coverage = clamp(coverage * 1.35, 0., 1.);
  vec2 edgeDistance = abs(fract(uv * vec2(16., 8.)) - .5) * 2.;
  glow *= (1. - smoothstep(.5, 1., edgeDistance.x)) * (1. - smoothstep(.35, .95, edgeDistance.y));
  float opacity = max(coverage, glow * .40);
  if (opacity * tint.a < .03)
    discard;
  outputColor = vec4(tint.rgb * (coverage + (1. - coverage) * glow * .16), opacity) * tint.a;
}
`;
  const surfaceVertexShader = sharedShader + `
layout(location = 0) in vec4 coordinates;
layout(location = 1) in float roseIndex;
uniform mat4 uViewProjection;
uniform vec3 uEye;
uniform float uReadingProgress;
out vec3 color;
out float age;
void main() {
  float part = coordinates.x, pieceIndex = coordinates.y, across = coordinates.z,
        along = coordinates.w;
  if (!prepareGrid(part,roseIndex,pieceIndex) || hiddenGrid(part, roseIndex, pieceIndex)) {
    color = vec3(0.);
    age = -1.;
    gl_Position = vec4(2.,2.,2.,1.);
    return;
  }
  vec3 position = surfacePosition(part, roseIndex, pieceIndex, across, along),
       normal = normalize(
           cross(surfacePosition(part, roseIndex, pieceIndex, across, along + .015) - position,
                 surfacePosition(part, roseIndex, pieceIndex, across + .015, along) - position) +
           1e-9);
  age = uTimeline - revealTime(part, roseIndex, pieceIndex, along) -
        (part > .5 && part < 1.5 ? .6 : 0.);
  color =
      surfaceColor(part, roseIndex, pieceIndex, across, along, normal, normalize(uEye - position)) *
      (part < .5 || part > 8.5 ? .30
       : part < 1.5            ? .10
       : part < 3.5            ? .28
                               : .22);
  if (part < .5)
    color *= 1. - uReadingProgress * (pieceIndex < 8.5 ? .3 : .62);
  if (part > 1.5)
    color = mix(color, glowColor(part) * .85, tipGlow(part, age));
  gl_Position = uViewProjection * vec4(position, 1.);
}
`;
  const surfaceFragmentShader = `#version 300 es
precision highp float;
in vec3 color;
in float age;
out vec4 outputColor;
void main() {
  if (age < 0.)
    discard;
  outputColor = vec4(color, 1.);
}
`;
  const fullscreenVertexShader = `#version 300 es
out vec2 uv;
void main() {
  vec2 vertex = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.;
  uv = vertex;
  gl_Position = vec4(vertex * 2. - 1., 0, 1);
}
`;
  const blurFragmentShader = `#version 300 es
precision highp float;
in vec2 uv;
uniform sampler2D uSource;
uniform vec2 uBlurStep;
out vec4 outputColor;
void main() {
  vec3 blurredColor = texture(uSource, uv).rgb * .227;
  blurredColor += (texture(uSource, uv + uBlurStep * 1.385).rgb +
                   texture(uSource, uv - uBlurStep * 1.385).rgb) *
                  .316;
  blurredColor += (texture(uSource, uv + uBlurStep * 3.231).rgb +
                   texture(uSource, uv - uBlurStep * 3.231).rgb) *
                  .0703;
  outputColor = vec4(blurredColor, 1);
}
`;
  const compositeFragmentShader = `#version 300 es
precision highp float;
in vec2 uv;
uniform sampler2D uSource, uSoftGlow, uWideGlow;
uniform vec4 uBackground;
uniform int uScene;
uniform float uPondTime, uWaterline;
uniform vec3 uGlowCenter;
uniform float uAspectRatio, uBrightness;
out vec4 outputColor;
void main() {
  vec3 sceneColor = texture(uSource, uv).rgb, softGlow = texture(uSoftGlow, uv).rgb,
       wideGlow = texture(uWideGlow, uv).rgb;
  vec2 offsetFromCenter = (uv - uGlowCenter.xy) * vec2(uAspectRatio, 1.) / uGlowCenter.z;
  float radiusSquared = dot(offsetFromCenter, offsetFromCenter);
  vec3 resultColor = sceneColor + (softGlow * .38 + wideGlow * .52) * uBrightness +
                     (1. - texture(uSource, uv).a) * uBackground.rgb * uBackground.a *
                         (.75 * exp(-radiusSquared * 3.2) + .35 * exp(-radiusSquared * .9));
  // Scatter small points of light behind the flowers in screen space.
  vec2 sky = uv * vec2(uAspectRatio, 1.) * 17.;
  vec2 cell = floor(sky);
  vec3 seed = fract(sin(vec3(dot(cell,vec2(31.7,67.1)),dot(cell,vec2(83.3,21.7)),
                             dot(cell,vec2(12.1,91.3)))) * 4375.8);
  vec2 delta = fract(sky) - (.2 + .6 * seed.xy);
  float star = 1. - smoothstep(.002, .027, length(delta));
  float halo = .13 * exp(-dot(delta,delta)*95.);
  float shimmer = smoothstep(.68,1.,seed.z) * (.4 + .6 * uBrightness);
  vec3 dusk = mix(vec3(.026,.017,.051),vec3(.067,.028,.074),uv.y);
  vec2 moon = (uv-vec2(.78,.73))*vec2(uAspectRatio,1.);
  float d = length(moon);
  if(uScene==1) dusk += vec3(.35,.49,.74)*(.14+.75*(1.-smoothstep(.064,.067,d))+.35*exp(-9.*d));
  if(uScene==2) dusk = mix(vec3(.72,.24,.16),vec3(.105,.035,.24),uv.y)+vec3(.37,.21,.06)*exp(-16.*abs(uv.y-.28));
  if(uScene==3) {
    dusk = mix(vec3(.18,.03,.13),vec3(.46,.21,.35),uv.y);
    dusk += vec3(.45,.24,.32)*smoothstep(.8,1.,seed.z)*(1.-smoothstep(.03,.115,length(delta*vec2(1.,1.8))));
  }
  if(uScene==4) dusk=vec3(.97,.83,.78)-vec3(.05,.15,.08)*uv.y;
  if(uPondTime>=0.){
    vec2 screen=uv*vec2(uAspectRatio,1.);
    float water=smoothstep(-.03,.03,uWaterline-uv.y);
    vec2 cell=screen*vec2(6.,18.);
    float phase=fract(.39*uPondTime+fract(sin(dot(floor(cell),vec2(43.,79.)))*938.));
    float ring=1.-smoothstep(.005,.035,abs(length(fract(cell)-.5)-.45*phase));
    dusk=mix(dusk,dusk*.42+vec3(.01,.024,.067)+vec3(.24,.32,.45)*ring*phase*(1.-phase),water);
    vec2 rain=screen*vec2(44.,5.);
    rain.y+=2.1*uPondTime+sin(floor(rain.x)*77.)*19.;
    dusk+=vec3(.09,.12,.17)*(1.-water)*(1.-smoothstep(.0,.075,length(fract(rain)-.5)));
  }
  resultColor += (1. - texture(uSource, uv).a) *
      (dusk + vec3(1.,.83,.69) * (star + halo) * shimmer);
  float peak = max(resultColor.r, max(resultColor.g, resultColor.b));
  if (peak > .9) {
    float compressedPeak = .9 + .1 * (1. - exp(-(peak - .9) * 2.));
    resultColor = resultColor * compressedPeak / peak + .10 * (1. - exp(-(peak - .9) * .9));
  }
  resultColor += vec3(.008, .004, .007);
  resultColor += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 200.;
  vec2 edgeOffset = uv - .5;
  resultColor *= 1. - .45 * dot(edgeOffset, edgeOffset);
  outputColor = vec4(resultColor, 1);
}
`;
  // ---- Letter counts and positions for each component
  const random = (state => () => {
    state = state + 0x6D2B79F5 | 0;
    let bits = Math.imul(state ^ state >>> 15, 1 | state);
    bits = bits + Math.imul(bits ^ bits >>> 7, 61 | bits) ^ bits;
    return ((bits ^ bits >>> 14) >>> 0) / 4294967296;
  })(7);
  const narrowScreen = innerWidth < 861,
    coordinates = [],
    attributes = [],
    sizes = [],
    glyphScale = narrowScreen ? 1.2 : 1,
    density = narrowScreen ? .80 : 1,
    addGlyph = (part, roseIndex, pieceIndex, across, along, size, highlighted = 0) => {
      coordinates.push(part, pieceIndex, across, along);
      attributes.push(random(), random(), 0, 0);
      sizes.push(size, roseIndex + highlighted * .25);
    },
    scaledCount = count => Math.max(3, Math.round(count * density));
  for (let roseIndex = 0; roseIndex < 12; roseIndex++) {
    const roseScale = roseIndex ? .385 : .52,
      densityScale = roseIndex > 6 ? .62 : roseIndex ? .80 : 1;
    for (let petalIndex = 0; petalIndex < petalsPerRose; petalIndex++) {
      const ring = petalIndex < 9 ? 0 : petalIndex < 13 ? 1 : petalIndex < 18 ? 2 : petalIndex < 23 ? 3 : 4,
        [rowCount, columnCount] = [[13, 19], [14, 30], [16, 25], [19, 27], [22, 26]][ring].map(count => scaledCount(count * densityScale)),
        glyphSize = roseScale * (ring ? .108 : .100) * glyphScale / (roseIndex ? .86 : 1);
      for (let row = 0; row < rowCount; row++) {
        const along = ring ? .10 + .90 * Math.pow((row + 1) / rowCount, .92) : .25 + .75 * (row + 1) / rowCount;
        for (let column = 0; column < columnCount; column++) addGlyph(0, roseIndex, petalIndex, -1 + 2 * (column + .5) / columnCount, along, glyphSize * (row == rowCount - 1 ? 1.12 : 1), ring && (rowCount - 1 - row) % 3 == 0 ? 1 : 0);
      }
    }
  }
  {
    const columnCount = scaledCount(118);
    for (let row = 0, rowCount = scaledCount(28); row < rowCount; row++) for (let column = 0; column < columnCount; column++) addGlyph(1, 0, 0, -1 + 2 * (column + row % 2 * .5) / columnCount, .34 * (row + .5) / rowCount, .031 * glyphScale);
    for (let row = 0, rowCount = scaledCount(42); row < rowCount; row++) for (let column = 0; column < columnCount; column++) addGlyph(1, 0, 0, -1 + 2 * (column + row % 2 * .5) / columnCount, .34 + .66 * (row + 1) / rowCount, .036 * glyphScale);
    for (let pieceIndex = 0; pieceIndex < 23; pieceIndex++) for (let row = 0, rowCount = scaledCount(pieceIndex < 9 ? 34 : 26); row < rowCount; row++) for (let column = 0, columnCount = pieceIndex < 9 ? 6 : 3; column < columnCount; column++) addGlyph(2, 0, pieceIndex, -1 + 2 * (column + row % 2 * .5) / columnCount, (row + .5) / rowCount, (pieceIndex < 9 ? .040 : .030) * glyphScale);
    for (let pieceIndex = 0; pieceIndex < 44; pieceIndex++) for (let row = 0, rowCount = scaledCount(8); row < rowCount; row++) for (let column = 0, columnCount = Math.max(3, scaledCount(13 * Math.sin((row + .5) / rowCount * 3.14))); column < columnCount; column++) addGlyph(3, 0, pieceIndex, -1 + 2 * (column + row % 2 * .5) / columnCount, (row + .5) / rowCount, .030 * glyphScale);
    for (const side of [-1, 1]) {
      for (let row = 0, rowCount = scaledCount(66); row < rowCount; row++) for (let column = 0, columnCount = scaledCount(8); column < columnCount; column++) addGlyph(5, 0, side, -1 + 2 * (column + .5) / columnCount, (row + .5) / rowCount, .026 * glyphScale);
      for (let row = 0, rowCount = scaledCount(62); row < rowCount; row++) for (let column = 0, columnCount = scaledCount(8); column < columnCount; column++) addGlyph(7, 0, side, -1 + 2 * (column + .5) / columnCount, (row + .5) / rowCount, .026 * glyphScale);
    }
    for (let row = 0; row < 7; row++) for (let column = 0; column < 12; column++) addGlyph(6, 0, 0, -1 + 2 * (column + .5) / 12, (row + .5) / 7, .026 * glyphScale);
    for (let row = 0; row < 70; row++) addGlyph(8, 0, 0, 0, row / 69, .013);
    for (let petalIndex = 0; petalIndex < 30; petalIndex++) for (let row = 0; row < 8; row++) for (let column = 0; column < 7; column++) addGlyph(9, 0, petalIndex, -1 + 2 * (column + .5) / 7, (row + .5) / 8, .031);
    for (let characterIndex = 0; characterIndex < 72; characterIndex++) addGlyph(11, 0, characterIndex, 0, 0, .05);
    for (let lightIndex = 0; lightIndex < 34; lightIndex++) addGlyph(10, 0, lightIndex + 50, 0, 0, lightIndex < 18 ? .10 + .11 * random() : .018);
  }
  const glyphCount = sizes.length / 2,
    coordinateData = new Float32Array(coordinates),
    attributeData = new Float32Array(attributes),
    sizeData = new Float32Array(sizes);
  const meshVertices = [],
    meshRoseIndices = [];
  {
    const addSurface = (part, roseIndex, pieceIndex, columns, rowCount, startHeight = 0, endHeight = 1) => {
      for (let row = 0; row < rowCount; row++) for (let column = 0; column < columns; column++) {
        const left = -1 + 2 * column / columns,
          right = -1 + 2 * (column + 1) / columns,
          bottom = startHeight + (endHeight - startHeight) * row / rowCount,
          top = startHeight + (endHeight - startHeight) * (row + 1) / rowCount;
        for (const [across, along] of [[left, bottom], [right, bottom], [right, top], [left, bottom], [right, top], [left, top]]) {
          meshVertices.push(part, pieceIndex, across, along);
          meshRoseIndices.push(roseIndex);
        }
      }
    };
    for (let roseIndex = 0; roseIndex < 12; roseIndex++) for (let petalIndex = 0; petalIndex < petalsPerRose; petalIndex++) addSurface(0, roseIndex, petalIndex, narrowScreen ? 6 : 9, narrowScreen ? 6 : 9);
    addSurface(1, 0, 0, 90, 6, 0, .38);
    for (let petalIndex = 0; petalIndex < 23; petalIndex++) addSurface(2, 0, petalIndex, 6, 8);
    for (let petalIndex = 0; petalIndex < 44; petalIndex++) addSurface(3, 0, petalIndex, narrowScreen ? 6 : 8, 4);
    for (const petalIndex of [-1, 1]) {
      addSurface(5, 0, petalIndex, 2, 36);
      addSurface(7, 0, petalIndex, 2, 24);
    }
    addSurface(6, 0, 0, 10, 6);
    for (let petalIndex = 0; petalIndex < 30; petalIndex++) addSurface(9, 0, petalIndex, 5, 5);
  }
  // ---- WebGL
  const canvas = getElement('bouquetCanvas'),
    gl = canvas.getContext('webgl2', {
      antialias: false,
      alpha: false,
      powerPreference: 'high-performance'
    });
  if (gl) {
    const compileShader = (shaderType, source) => {
      const shader = gl.createShader(shaderType);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
      return shader;
    };
    const createProgram = (vertexSource, fragmentSource, feedbackOutputs) => {
      const program = gl.createProgram();
      gl.attachShader(program, compileShader(gl.VERTEX_SHADER, vertexSource));
      gl.attachShader(program, compileShader(gl.FRAGMENT_SHADER, fragmentSource));
      if (feedbackOutputs) gl.transformFeedbackVaryings(program, feedbackOutputs, gl.INTERLEAVED_ATTRIBS);
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
      const uniforms = {};
      for (let index = 0, uniformCount = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS); index < uniformCount; index++) {
        const uniformName = gl.getActiveUniform(program, index).name;
        uniforms[uniformName] = gl.getUniformLocation(program, uniformName);
      }
      return {
        program,
        uniforms
      };
    };
    const emptyFragmentShader = `#version 300 es
precision lowp float;
out vec4 outputColor;
void main() { outputColor = vec4(0); }
`;
    const transformProgram = createProgram(transformVertexShader, emptyFragmentShader, ['outPosition', 'outRight', 'outUp', 'outColor']),
      glyphProgram = createProgram(glyphVertexShader, glyphFragmentShader),
      surfaceProgram = createProgram(surfaceVertexShader, surfaceFragmentShader),
      blurProgram = createProgram(fullscreenVertexShader, blurFragmentShader),
      compositeProgram = createProgram(fullscreenVertexShader, compositeFragmentShader);
    const createBuffer = (data, usage = gl.STATIC_DRAW) => {
        const buffer = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        gl.bufferData(gl.ARRAY_BUFFER, data, usage);
        return buffer;
      },
      bindAttribute = (location, components, stride = 0, offset = 0, divisor = 0) => {
        gl.enableVertexAttribArray(location);
        gl.vertexAttribPointer(location, components, gl.FLOAT, false, stride, offset);
        if (divisor) gl.vertexAttribDivisor(location, divisor);
      };
    const transformArray = gl.createVertexArray();
    gl.bindVertexArray(transformArray);
    createBuffer(coordinateData);
    bindAttribute(0, 4);
    const attributeBuffer = createBuffer(attributeData, gl.DYNAMIC_DRAW);
    bindAttribute(1, 4);
    createBuffer(sizeData);
    bindAttribute(2, 2);
    const outputBuffer = createBuffer(glyphCount * 56, gl.DYNAMIC_COPY),
      feedback = gl.createTransformFeedback();
    const glyphArray = gl.createVertexArray();
    gl.bindVertexArray(glyphArray);
    createBuffer(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]));
    bindAttribute(0, 2);
    gl.bindBuffer(gl.ARRAY_BUFFER, outputBuffer);
    bindAttribute(1, 4, 56, 0, 1);
    bindAttribute(2, 3, 56, 16, 1);
    bindAttribute(3, 3, 56, 28, 1);
    bindAttribute(4, 4, 56, 40, 1);
    const surfaceArray = gl.createVertexArray();
    gl.bindVertexArray(surfaceArray);
    const surfaceVertexCount = meshVertices.length / 4;
    createBuffer(new Float32Array(meshVertices));
    bindAttribute(0, 4);
    createBuffer(new Float32Array(meshRoseIndices));
    bindAttribute(1, 1);
    const emptyArray = gl.createVertexArray();
    gl.bindVertexArray(null);
    gl.bindBuffer(gl.ARRAY_BUFFER, null);
    gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, feedback);
    gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, outputBuffer);
    gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, null);
    gl.bindBuffer(gl.TRANSFORM_FEEDBACK_BUFFER, null);
    // Draw letters in individual cells on a texture sheet.
    const atlasTexture = gl.createTexture(),
      atlasCanvas = document.createElement('canvas');
    atlasCanvas.width = 1024;
    atlasCanvas.height = 1024;
    const fallbackMessage = 'Forever',
      fillerCharacters = shapeShaders.wrapperPosition.replace(/\/\/.*$/gm, '').replace(/[\s.]+/g, '');
    // Wrap the message to fit the petal.
    const wrapText = (text, limit) => {
      const lines = [];
      let line = [];
      for (const word of text.split(/\s+/)) {
        let characters = [...word];
        if (line.length && line.length + 1 + characters.length > limit) {
          lines.push(line);
          line = [];
        }
        while (characters.length > limit) {
          lines.push(characters.slice(0, limit));
          characters = characters.slice(limit);
        }
        if (characters.length) line = line.length ? [...line, ' ', ...characters] : characters;
      }
      if (line.length) lines.push(line);
      return lines;
    };
    let messageLayout = [1, 1, 0];
    function updateGlyphs(message) {
      const displayText = message.trim() || fallbackMessage,
        filler = [...fillerCharacters],
        glyphMap = new Map([[' ', 0]]);
      const glyphId = character => {
        if (!glyphMap.has(character) && glyphMap.size < 126) glyphMap.set(character, glyphMap.size);
        return glyphMap.get(character) ?? 0;
      };
      // Center each row between hearts in both directions so it reads correctly on either side of the petal.
      for (let index = 0, fillerOffset = 0, row = 0, previousPetal = ''; index < glyphCount;) {
        const loosePetal = coordinateData[index * 4] > 8.5,
          isPetal = coordinateData[index * 4] < .5 || loosePetal;
        let end = index;
        while (end < glyphCount && coordinateData[end * 4] == coordinateData[index * 4] && coordinateData[end * 4 + 1] == coordinateData[index * 4 + 1] && coordinateData[end * 4 + 3] == coordinateData[index * 4 + 3] && sizeData[end * 2 + 1] == sizeData[index * 2 + 1]) end++;
        const count = end - index;
        if (isPetal) {
          const petalKey = coordinateData[index * 4] + ' ' + coordinateData[index * 4 + 1] + ' ' + Math.floor(sizeData[index * 2 + 1] + .01);
          if (petalKey != previousPetal) {
            previousPetal = petalKey;
            row = 0;
          }
          const lines = wrapText(displayText, Math.max(3, loosePetal ? count : count - 3)),
            currentLine = lines[(loosePetal ? row : Math.floor(row / 3)) % lines.length],
            characters = loosePetal || lines.length > 1 ? currentLine : Array(Math.max(1, Math.floor((count + 3) / (currentLine.length + 3)))).fill(currentLine).flatMap((segment, column) => column ? [' ', '♥', ' ', ...segment] : segment),
            padding = count - characters.length >> 1,
            characterAt = column => column >= padding && column < padding + characters.length ? characters[column - padding] : column == padding - 1 || column == padding + characters.length ? ' ' : '♥';
          row++;
          for (let column = 0; column < count; column++) {
            attributeData[(index + column) * 4 + 2] = glyphId(characterAt(column));
            attributeData[(index + column) * 4 + 3] = glyphId(characterAt(count - 1 - column));
          }
        } else {
          for (let column = 0; column < count; column++) {
            attributeData[(index + column) * 4 + 2] = glyphId(filler[(fillerOffset + column) % filler.length]);
            attributeData[(index + column) * 4 + 3] = glyphId(filler[(fillerOffset + count - 1 - column) % filler.length]);
          }
          fillerOffset += count;
        }
        index = end;
      }
      {
        const lineLimit = Math.min(16, Math.max(11, ...displayText.split(/\s+/).map(word => [...word].length))),
          lines = wrapText(displayText, lineLimit);
        let index = 0;
        while (coordinateData[index * 4] != 11) index++;
        for (let column = 0; column < 72; column++) attributeData[(index + column) * 4 + 1] = -1;
        messageLayout = [lines.length, Math.max(...lines.map(line => line.length)), 0];
        lines.forEach((line, row) => line.forEach((character, column) => {
          if (character != ' ' && coordinateData[index * 4] == 11) {
            attributeData[index * 4] = column - (line.length - 1) / 2;
            attributeData[index * 4 + 1] = row;
            attributeData[index * 4 + 2] = glyphId(character);
            index++;
          }
        }));
      }
      for (let index = 0; index < glyphCount; index++) if (coordinateData[index * 4] > 9.5 && coordinateData[index * 4] < 10.5 || coordinateData[index * 4] > 7.5 && coordinateData[index * 4] < 8.5) {
        const spriteId = coordinateData[index * 4] > 9.5 && sizeData[index * 2] > .05 ? 127 : 126;
        attributeData[index * 4 + 2] = attributeData[index * 4 + 3] = spriteId;
      }
      const context = atlasCanvas.getContext('2d');
      context.fillStyle = '#000';
      context.fillRect(0, 0, 1024, 1024);
      context.fillStyle = '#fff';
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.font = '700 88px "JetBrains Mono",ui-monospace,Menlo,Consolas,monospace';
      for (const [character, index] of glyphMap) context.fillText(character, index % 16 * 64 + 32, (index >> 4) * 128 + 66, 60);
      for (const [index, innerRadius] of [[126, .75], [127, .05]]) {
        const cellX = index % 16 * 64,
          cellY = (index >> 4) * 128,
          gradient = context.createRadialGradient(0, 0, 0, 0, 0, 1);
        gradient.addColorStop(innerRadius, innerRadius > .5 ? '#fff' : '#888');
        gradient.addColorStop(1, '#000');
        context.save();
        context.beginPath();
        context.rect(cellX, cellY, 64, 128);
        context.clip();
        context.translate(cellX + 32, cellY + 64);
        context.scale(31, innerRadius > .5 ? 20 : 20);
        context.fillStyle = gradient;
        context.fillRect(-1, -1, 2, 2);
        context.restore();
      }
      gl.bindTexture(gl.TEXTURE_2D, atlasTexture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlasCanvas);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.bindBuffer(gl.ARRAY_BUFFER, attributeBuffer);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, attributeData);
      gl.bindBuffer(gl.ARRAY_BUFFER, null);
    }
    // Name card
    const cardProgram = createProgram(`#version 300 es
precision highp float;
uniform mat4 uViewProjection;
uniform float uMotionTime, uTimeline;
out vec2 uv;
out float opacity;
void main() {
  vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1);
  uv = vec2(corner.x, 1. - corner.y);
  float angle = -.29 + .05 * sin(uMotionTime * .9);
  vec2 offsetFromPivot = (corner - vec2(.085, .5)) * vec2(.54, .27);
  offsetFromPivot = vec2(offsetFromPivot.x * cos(angle) - offsetFromPivot.y * sin(angle),
                         offsetFromPivot.x * sin(angle) + offsetFromPivot.y * cos(angle));
  vec3 position = vec3(.375 + offsetFromPivot.x, -1.085 + offsetFromPivot.y,
                       .39 + .02 * sin(uMotionTime * .7) * corner.x);
  float sway = smoothstep(-1.6, 1.2, position.y);
  position.x += .022 * sin(uMotionTime * .8) * sway;
  opacity = clamp((uTimeline - 1.15) / .4, 0., 1.);
  gl_Position = uViewProjection * vec4(position, 1.);
}
`, `#version 300 es
precision highp float;
in vec2 uv;
in float opacity;
uniform sampler2D uSource;
out vec4 outputColor;
void main() {
  vec4 cardColor = texture(uSource, uv);
  if (cardColor.a * opacity < .02)
    discard;
  outputColor = cardColor * opacity;
}
`),
      cardTexture = gl.createTexture(),
      cardCanvas = document.createElement('canvas');
    cardCanvas.width = 800;
    cardCanvas.height = 400;
    function drawCard(recipient) {
      const context = cardCanvas.getContext('2d'),
        cardOutline = (left, top, width, height, radius) => {
          context.beginPath();
          context.roundRect ? context.roundRect(left, top, width, height, radius) : context.rect(left, top, width, height);
        };
      context.clearRect(0, 0, 800, 400);
      cardOutline(12, 12, 776, 376, 58);
      const paper = context.createLinearGradient(0,0,800,400);
      paper.addColorStop(0,'#3b2033');
      paper.addColorStop(1,'#140e1b');
      context.fillStyle = paper;
      context.fill();
      context.strokeStyle = '#efc399';
      context.lineWidth = 9;
      context.stroke();
      cardOutline(34, 34, 732, 332, 42);
      context.strokeStyle = '#99684f';
      context.lineWidth = 4;
      context.stroke();
      context.beginPath();
      context.arc(68, 200, 17, 0, 7);
      context.strokeStyle = '#efc399';
      context.lineWidth = 8;
      context.stroke();
      context.fillStyle = '#fbeef3';
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      const label = 'For ' + (recipient.trim() || 'you');
      let fontSize = 148;
      do {
        fontSize -= 4;
        context.font = 'italic ' + fontSize + 'px Georgia,serif';
      } while (context.measureText(label).width > 600 && fontSize > 40);
      context.fillText(label, 428, 204, 600);
      gl.bindTexture(gl.TEXTURE_2D, cardTexture);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cardCanvas);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    }
    const createRenderTarget = (width, height, needsDepth) => {
      const texture = gl.createTexture(),
        framebuffer = gl.createFramebuffer();
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      for (const [parameter, value] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, parameter, value);
      gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
      let depthBuffer;
      if (needsDepth) {
        depthBuffer = gl.createRenderbuffer();
        gl.bindRenderbuffer(gl.RENDERBUFFER, depthBuffer);
        gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, width, height);
        gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depthBuffer);
      }
      return {
        texture,
        framebuffer,
        depthBuffer,
        width,
        height,
        dispose() {
          gl.deleteTexture(texture);
          gl.deleteFramebuffer(framebuffer);
          depthBuffer && gl.deleteRenderbuffer(depthBuffer);
        }
      };
    };
    let targets = [],
      renderWidth = 0,
      renderHeight = 0,
      resolutionScale = 1;
    function resizeCanvas() {
      const bounds = canvas.getBoundingClientRect(),
        pixelRatio = Math.min(devicePixelRatio || 1, 2) * resolutionScale,
        width = Math.max(2, Math.round(bounds.width * pixelRatio)),
        height = Math.max(2, Math.round(bounds.height * pixelRatio));
      if (width == renderWidth && height == renderHeight) return;
      renderWidth = canvas.width = width;
      renderHeight = canvas.height = height;
      targets.forEach(target => target.dispose());
      const makeTarget = (shift, needsDepth) => createRenderTarget(Math.max(1, width >> shift), Math.max(1, height >> shift), needsDepth);
      targets = [makeTarget(0, 1), makeTarget(1), makeTarget(1), makeTarget(3), makeTarget(3)];
    }
    const parseColor = hex => [1, 3, 5].map(offset => parseInt(hex.slice(offset, offset + 2), 16) / 255);
    let currentPalette = colorPalettes[flowerColors.roses].map(parseColor),
      targetPalette = currentPalette.map(color => [...color]);
    const multiplyMatrices = (left, right) => {
      const result = new Float32Array(16);
      for (let column = 0; column < 4; column++) for (let row = 0; row < 4; row++) {
        let sum = 0;
        for (let index = 0; index < 4; index++) sum += left[index * 4 + row] * right[column * 4 + index];
        result[column * 4 + row] = sum;
      }
      return result;
    };
    // Opening camera path in seconds, with target (x,y,z), visible width and height, and tilt
    const cameraPath = [[0, .14, -1.42, .2, 1.45, 1.40, .12], [1.15, .19, -1.05, .28, 1.36, 1.25, .20], [2.25, .19, -.98, .28, 1.36, 1.25, .22], [3.9, .02, .80, .70, 1.20, 1.10, .72], [6.0, 0, .98, .45, 1.28, 1.20, .74], [6.9, 0, .95, .24, 1.7, 1.8, .62], [8.9, 0, -.08, 0, 3.22, 4.40, .47]];
    const pondPath = [
      [0,0,1.35,.22,1.34,1.7,.15], [1.8,0,1.35,.22,1.65,1.9,.15],
      [4,0,1,.12,2.5,3,.16], [8,0,.1,0,3.94,5.4,.18]
    ];
    const sampleCamera = (time, channel) => {
      const frames = pondActive() ? pondPath : cameraPath,
        lastIndex = frames.length - 1,
        readValue = index => channel > 3 && channel < 6 ? Math.log(frames[index][channel]) : frames[index][channel],
        decodeValue = value => channel > 3 && channel < 6 ? Math.exp(value) : value;
      if (time <= 0) return decodeValue(readValue(0));
      if (time >= frames[lastIndex][0]) return decodeValue(readValue(lastIndex));
      let index = 0;
      while (time > frames[index + 1][0]) index++;
      const slope = index => index < 1 || index >= lastIndex ? 0 : (readValue(index + 1) - readValue(index - 1)) / (frames[index + 1][0] - frames[index - 1][0]),
        duration = frames[index + 1][0] - frames[index][0],
        progress = (time - frames[index][0]) / duration,
        squared = progress * progress,
        cubed = squared * progress;
      return decodeValue((2 * cubed - 3 * squared + 1) * readValue(index) + (cubed - 2 * squared + progress) * duration * slope(index) + (3 * squared - 2 * cubed) * readValue(index + 1) + (cubed - squared) * duration * slope(index + 1));
    };
    // Pinch, scroll or double-tap to zoom. The current view eases toward the target view.
    const currentView = {
        z: 1,
        x: 0,
        y: 0
      },
      targetView = {
        z: 1,
        x: 0,
        y: 0
      },
      clampView = () => {
        targetView.z = Math.min(6, Math.max(1, targetView.z));
        const panLimit = targetView.z - 1;
        targetView.x = Math.min(panLimit, Math.max(-panLimit, targetView.x));
        targetView.y = Math.min(panLimit, Math.max(-panLimit, targetView.y));
        canvas.style.touchAction = targetView.z > 1.05 ? 'none' : '';
        getElement('caption').style.opacity = targetView.z > 1.3 ? 0 : 1;
      },
      zoomAt = (zoom, x, y, targetX = x, targetY = y) => {
        const previousZoom = targetView.z;
        zoom = Math.min(6, Math.max(1, zoom));
        targetView.x = targetX - (x - targetView.x) / previousZoom * zoom;
        targetView.y = targetY - (y - targetView.y) / previousZoom * zoom;
        targetView.z = zoom;
        clampView();
      };
    let yaw = .10,
      pitch = .47,
      angularVelocity = 0,
      lastX = 0,
      lastY = 0,
      dragging = 0,
      pointer = [9, 9, 0, .17],
      targetStrength = 0,
      dragStart = null,
      timeline = prefersReducedMotion ? 30 : 0,
      previousTime = 0,
      motionTime = 2;
    function renderFrame(deltaSeconds) {
      resizeCanvas();
      if (!prefersReducedMotion) motionTime += deltaSeconds;
      timeline += deltaSeconds;
      if(!builder.design) advanceFlower(deltaSeconds);
      builder.frame(deltaSeconds,prefersReducedMotion);
      for (let colorIndex = 0; colorIndex < 3; colorIndex++) for (let channel = 0; channel < 3; channel++) currentPalette[colorIndex][channel] += (targetPalette[colorIndex][channel] - currentPalette[colorIndex][channel]) * Math.min(1, deltaSeconds * 5);
      if (!dragging) {
        yaw += (prefersReducedMotion ? 0 : .055 * Math.cos(motionTime * .30) / currentView.z) * deltaSeconds + angularVelocity * deltaSeconds;
        angularVelocity *= Math.exp(-deltaSeconds * 2.2);
      }
      pointer[2] += (targetStrength - pointer[2]) * Math.min(1, deltaSeconds * (targetStrength > pointer[2] ? 14 : 2.2));
      if (targetStrength > .9 && pointer[2] > .8) targetStrength = hovering ? .32 : 0;
      for (const axis of ['z', 'x', 'y']) currentView[axis] += (targetView[axis] - currentView[axis]) * (prefersReducedMotion ? 1 : 1 - Math.exp(-deltaSeconds * 16));
      const smoothStep = value => {
          value = Math.min(1, Math.max(0, value));
          return value * value * (3 - 2 * value);
        },
        reveal = smoothStep((timeline - 6.6) / 2.2),
        aspectRatio = renderWidth / renderHeight,
        fieldScale = .27,
        [centerX, centerY, centerZ, viewWidth, viewHeight, tilt] = [1, 2, 3, 4, 5, 6].map(channel => sampleCamera(timeline, channel)),
        distance = Math.max(viewHeight / 2 / fieldScale, viewWidth / 2 / fieldScale / aspectRatio) * (1 - .03 * smoothStep((timeline - 9) / 8)),
        cameraPitch = pitch + tilt - .47,
        readingProgress = prefersReducedMotion || pondActive() ? 0 : smoothStep((timeline - 2.6) / .8) * (1 - smoothStep((timeline - 6.5) / .9));
      // The bouquet lights up at the end and then pulses slowly.
      const heartbeat = (time, strength) => time < 0 ? 0 : time < .3 ? smoothStep(time / .3) * strength : Math.exp(-(time - .3) * 1.5) * strength,
        elapsed = timeline - 11.9,
        pulse = prefersReducedMotion ? .2 : Math.max(heartbeat(elapsed, .8), elapsed > 3.4 ? heartbeat(elapsed % 3.4, .4) : 0);
      const cosPitch = Math.cos(cameraPitch),
        sinPitch = Math.sin(cameraPitch),
        cosYaw = Math.cos(yaw),
        sinYaw = Math.sin(yaw),
        eyePosition = [centerX + distance * cosPitch * sinYaw, centerY + distance * sinPitch, centerZ + distance * cosPitch * cosYaw];
      const viewMatrix = new Float32Array([cosYaw, -sinPitch * sinYaw, cosPitch * sinYaw, 0, 0, cosPitch, sinPitch, 0, -sinYaw, -sinPitch * cosYaw, cosPitch * cosYaw, 0, -(cosYaw * centerX - sinYaw * centerZ), -(-sinPitch * sinYaw * centerX + cosPitch * centerY - sinPitch * cosYaw * centerZ), -(cosPitch * sinYaw * centerX + sinPitch * centerY + cosPitch * cosYaw * centerZ) - distance, 1]),
        nearPlane = .2,
        farPlane = 60,
        projectionMatrix = new Float32Array([currentView.z / fieldScale / aspectRatio, 0, 0, 0, 0, currentView.z / fieldScale, 0, 0, -currentView.x, -currentView.y, (farPlane + nearPlane) / (nearPlane - farPlane), -1, 0, 0, 2 * farPlane * nearPlane / (nearPlane - farPlane), 0]),
        viewProjection = multiplyMatrices(projectionMatrix, viewMatrix);
      const applyUniforms = shaderProgram => {
        gl.useProgram(shaderProgram.program);
        builder.uniforms(gl,shaderProgram.uniforms);
        if (shaderProgram.uniforms.uPond != null) gl.uniform1i(shaderProgram.uniforms.uPond, pondActive() ? 1 : 0);
        gl.uniform1f(shaderProgram.uniforms.uTimeline, timeline);
        gl.uniform1f(shaderProgram.uniforms.uMotionTime, motionTime);
        if (shaderProgram.uniforms.uSpecies != null) {
          gl.uniform1i(shaderProgram.uniforms.uSpecies, species);
          gl.uniform1f(shaderProgram.uniforms.uFold, smoothStep(fold));
        }
        if (shaderProgram.uniforms.uSunflower != null)
          gl.uniform1f(shaderProgram.uniforms.uSunflower, smoothStep(sunProgress));
        if (shaderProgram.uniforms.uFlowerBlend != null)
          gl.uniform1f(shaderProgram.uniforms.uFlowerBlend, flowerBlend);
        gl.uniform1f(shaderProgram.uniforms.uPulse, pulse);
        gl.uniform3fv(shaderProgram.uniforms.uFlowerColor, currentPalette[0]);
        gl.uniform3fv(shaderProgram.uniforms.uHighlightColor, currentPalette[1]);
        gl.uniform3fv(shaderProgram.uniforms.uShadowColor, currentPalette[2]);
        gl.uniformMatrix4fv(shaderProgram.uniforms.uViewProjection, false, viewProjection);
        gl.uniform3fv(shaderProgram.uniforms.uEye, eyePosition);
      };
      applyUniforms(transformProgram);
      gl.uniform4fv(transformProgram.uniforms.uPointer, pointer);
      gl.uniform1f(transformProgram.uniforms.uAspectRatio, aspectRatio);
      gl.uniform1f(transformProgram.uniforms.uReadingProgress, readingProgress);
      gl.uniform3f(transformProgram.uniforms.uViewInfo, fieldScale, aspectRatio, distance);
      gl.uniform3f(transformProgram.uniforms.uMessageLayout, ...messageLayout);
      gl.uniform3f(transformProgram.uniforms.uCameraRight, cosYaw, 0, -sinYaw);
      gl.uniform3f(transformProgram.uniforms.uCameraUp, -sinPitch * sinYaw, cosPitch, -sinPitch * cosYaw);
      gl.bindVertexArray(transformArray);
      gl.enable(gl.RASTERIZER_DISCARD);
      gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, feedback);
      gl.beginTransformFeedback(gl.POINTS);
      gl.drawArrays(gl.POINTS, 0, glyphCount);
      gl.endTransformFeedback();
      gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, null);
      gl.disable(gl.RASTERIZER_DISCARD);
      gl.bindFramebuffer(gl.FRAMEBUFFER, targets[0].framebuffer);
      gl.viewport(0, 0, renderWidth, renderHeight);
      gl.clearColor(0, 0, 0, 0);
      gl.depthMask(true);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LEQUAL);
      applyUniforms(surfaceProgram);
      gl.uniform1f(surfaceProgram.uniforms.uReadingProgress, readingProgress);
      gl.enable(gl.POLYGON_OFFSET_FILL);
      gl.polygonOffset(1.5, 3);
      gl.bindVertexArray(surfaceArray);
      gl.drawArrays(gl.TRIANGLES, 0, surfaceVertexCount);
      gl.disable(gl.POLYGON_OFFSET_FILL);
      gl.depthMask(false);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(glyphProgram.program);
      gl.uniformMatrix4fv(glyphProgram.uniforms.uViewProjection, false, viewProjection);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, atlasTexture);
      gl.uniform1i(glyphProgram.uniforms.uSource, 0);
      gl.bindVertexArray(glyphArray);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, glyphCount);
      if (timeline > 1.1 && !pondActive()) {
        gl.depthMask(true);
        applyUniforms(cardProgram);
        gl.bindTexture(gl.TEXTURE_2D, cardTexture);
        gl.uniform1i(cardProgram.uniforms.uSource, 0);
        gl.bindVertexArray(emptyArray);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
      gl.disable(gl.BLEND);
      gl.disable(gl.DEPTH_TEST);
      gl.bindVertexArray(emptyArray);
      gl.useProgram(blurProgram.program);
      gl.uniform1i(blurProgram.uniforms.uSource, 0);
      const blurPass = (source, destination, xStep, yStep) => {
        gl.bindFramebuffer(gl.FRAMEBUFFER, destination.framebuffer);
        gl.viewport(0, 0, destination.width, destination.height);
        gl.bindTexture(gl.TEXTURE_2D, source.texture);
        gl.uniform2f(blurProgram.uniforms.uBlurStep, xStep / destination.width, yStep / destination.height);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      };
      blurPass(targets[0], targets[2], 1.4, 0);
      blurPass(targets[2], targets[1], 0, 1.4);
      blurPass(targets[1], targets[4], 1, 0);
      blurPass(targets[4], targets[3], 0, 1);
      blurPass(targets[3], targets[4], 2.1, 0);
      blurPass(targets[4], targets[3], 0, 2.1);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, renderWidth, renderHeight);
      gl.useProgram(compositeProgram.program);
      [[targets[0], 'uSource'], [targets[1], 'uSoftGlow'], [targets[3], 'uWideGlow']].forEach(([target, sampler], index) => {
        gl.activeTexture(gl.TEXTURE0 + index);
        gl.bindTexture(gl.TEXTURE_2D, target.texture);
        gl.uniform1i(compositeProgram.uniforms[sampler], index);
      });
      gl.uniform1f(compositeProgram.uniforms.uPondTime, pondActive() ? motionTime : -1);
      gl.uniform1f(compositeProgram.uniforms.uWaterline, .5 + .5 * viewProjection[13] / viewProjection[15]);
      gl.uniform1i(compositeProgram.uniforms.uScene,window.sceneIndex||0);
      gl.uniform4f(compositeProgram.uniforms.uBackground, ...currentPalette[2].map((value, index) => value * .75 + currentPalette[0][index] * .06), (.34 + .26 * smoothStep((timeline - 7) / 5)) * (1 + .55 * pulse));
      gl.uniform3f(compositeProgram.uniforms.uGlowCenter, .5 + currentView.x / 2, .5 + .18 * reveal * currentView.z + currentView.y / 2, Math.min(1, aspectRatio * 1.25) * currentView.z);
      gl.uniform1f(compositeProgram.uniforms.uBrightness, 1 + .9 * pulse);
      gl.uniform1f(compositeProgram.uniforms.uAspectRatio, renderWidth / renderHeight);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.activeTexture(gl.TEXTURE0);
    }
    // ---- Pointer controls
    let hovering = false;
    const updatePointer = event => {
      const bounds = canvas.getBoundingClientRect();
      pointer[0] = (event.clientX - bounds.left) / bounds.width * 2 - 1;
      pointer[1] = 1 - (event.clientY - bounds.top) / bounds.height * 2;
    };
    const pointers = new Map(),
      normalizedPoint = (x, y) => {
        const bounds = canvas.getBoundingClientRect();
        return [(x - bounds.left) / bounds.width * 2 - 1, 1 - (y - bounds.top) / bounds.height * 2];
      },
      pinchState = () => {
        const [first, second] = [...pointers.values()];
        return {
          distance: Math.hypot(first[0] - second[0], first[1] - second[1]) || 1,
          center: normalizedPoint((first[0] + second[0]) / 2, (first[1] + second[1]) / 2)
        };
      };
    let pinch = null,
      lastTapTime = 0,
      lastTapPosition = [0, 0];
    canvas.addEventListener('pointerdown', event => {
      pointers.set(event.pointerId, [event.clientX, event.clientY]);
      if (pointers.size == 2) {
        pinch = pinchState();
        dragging = 0;
        dragStart = null;
        angularVelocity = 0;
        targetStrength = 0;
        return;
      }
      if (pointers.size > 2) return;
      dragging = 1;
      lastX = event.clientX;
      lastY = event.clientY;
      dragStart = [event.clientX, event.clientY];
      angularVelocity = 0;
      updatePointer(event);
      if (event.pointerType == 'mouse') canvas.setPointerCapture(event.pointerId);
    });
    canvas.addEventListener('pointermove', event => {
      if (pointers.has(event.pointerId)) pointers.set(event.pointerId, [event.clientX, event.clientY]);
      if (pinch && pointers.size >= 2) {
        const gesture = pinchState();
        zoomAt(targetView.z * gesture.distance / pinch.distance, ...pinch.center, ...gesture.center);
        pinch = gesture;
        return;
      }
      updatePointer(event);
      if (dragging) {
        const deltaX = event.clientX - lastX,
          deltaY = event.clientY - lastY,
          zoomedOut = targetView.z < 1.05;
        if (zoomedOut) {
          const rotation = deltaX * .008;
          yaw -= rotation;
          angularVelocity = -rotation * 28;
          if (event.pointerType == 'mouse') pitch = Math.min(1.25, Math.max(-.15, pitch + deltaY * .005));
        } else {
          const bounds = canvas.getBoundingClientRect();
          targetView.x += deltaX / bounds.width * 2;
          targetView.y -= deltaY / bounds.height * 2;
          clampView();
        }
        lastX = event.clientX;
        lastY = event.clientY;
      } else if (event.pointerType == 'mouse' && !prefersReducedMotion) {
        hovering = true;
        if (targetStrength < .32) targetStrength = .32;
      }
    });
    const releasePointer = event => {
      pointers.delete(event.pointerId);
      if (pinch) {
        if (pointers.size < 2) pinch = null;
        if (pointers.size == 1) {
          const [remaining] = pointers.values();
          lastX = remaining[0];
          lastY = remaining[1];
          dragging = 1;
          dragStart = null;
        } else dragging = 0;
        return;
      }
      if (event.type == 'pointerup' && dragging && dragStart && Math.hypot(event.clientX - dragStart[0], event.clientY - dragStart[1]) < 7) {
        const now = performance.now(),
          doubleTap = now - lastTapTime < 330 && Math.hypot(event.clientX - lastTapPosition[0], event.clientY - lastTapPosition[1]) < 40;
        lastTapTime = doubleTap ? 0 : now;
        lastTapPosition = [event.clientX, event.clientY];
        if (doubleTap) {
          zoomAt(targetView.z > 1.3 ? 1 : 2.8, ...normalizedPoint(event.clientX, event.clientY));
          targetStrength = 0;
        } else if (!prefersReducedMotion) {
          updatePointer(event);
          targetStrength = 1.7;
          pointer[3] = .26;
          setTimeout(() => pointer[3] = .17, 900);
        }
      }
      dragging = 0;
    };
    canvas.addEventListener('pointerup', releasePointer);
    canvas.addEventListener('pointercancel', releasePointer);
    canvas.addEventListener('pointerleave', event => {
      if (event.pointerType == 'mouse') {
        hovering = false;
        targetStrength = 0;
      }
    });
    // Prevent scrolling during a pinch or while zoomed in.
    for (const eventType of ['touchstart', 'touchmove']) canvas.addEventListener(eventType, event => {
      if ((event.touches.length > 1 || targetView.z > 1.05) && event.cancelable) event.preventDefault();
    }, {
      passive: false
    });
    for (const eventType of ['gesturestart', 'gesturechange']) document.addEventListener(eventType, event => {
      if (event.target == canvas) event.preventDefault();
    });
    canvas.addEventListener('wheel', event => {
      event.preventDefault();
      zoomAt(targetView.z * Math.exp(-event.deltaY * (event.ctrlKey ? .012 : .0016)), ...normalizedPoint(event.clientX, event.clientY));
    }, {
      passive: false
    });
    const updateCaption = () => {
      const message = bouquet.message.trim() || fallbackMessage,
        elapsed = prefersReducedMotion ? 99 : timeline - 11.8,
        visibleCount = Math.max(0, Math.min(message.length, Math.floor(elapsed * 9))),
        caption = elapsed < 0 ? '' : message.slice(0, visibleCount) + (visibleCount < message.length ? '▌' : '');
      if (getElement('messageText').textContent != caption) getElement('messageText').textContent = caption;
      getElement('heart').hidden = elapsed < 0 || visibleCount < message.length;
      getElement('tagline').style.opacity = (prefersReducedMotion || (timeline > 8.6 && timeline < 10.8)) && targetView.z < 1.3 ? 1 : 0;
    };
    let selectedFlower = 'roses';
    const pondActive = () => selectedFlower === 'spiderlily' && !builder.design;
    const palette = getElement('palette');
    const replay = getElement('replay');
    function selectColor(name) {
      flowerColors[selectedFlower] = name;
      const colors = petalPalette(colorPalettes,name);
      targetPalette = colors.map(parseColor);
      document.body.style.setProperty('--accent', colors[1]);
      for (const button of palette.children) {
        button.setAttribute('aria-pressed', String(button.id==='presetWheel'?name.startsWith('#'):button.value===name));
      }
    }
    for (const [name, colors] of Object.entries(colorPalettes)) {
      const button = document.createElement('button');
      button.value = name;
      button.title = name[0].toUpperCase() + name.slice(1) + ' flowers';
      button.setAttribute('aria-label', button.title);
      button.style.setProperty('--color', colors[0]);
      button.style.setProperty('--light', colors[1]);
      button.addEventListener('click', () => selectColor(name));
      palette.appendChild(button);
    }
    const wheelButton=document.createElement('button');
    wheelButton.id='presetWheel';
    wheelButton.title='Custom petal color';
    wheelButton.setAttribute('aria-label',wheelButton.title);
    wheelButton.onclick=()=>{
      const previous=flowerColors[selectedFlower];
      pickPetalColor(petalPalette(colorPalettes,previous)[0],selectColor,hex=>selectColor(hex||previous));
    };
    palette.appendChild(wheelButton);
    selectColor(flowerColors.roses);
    palette.hidden = false;
    replay.hidden = prefersReducedMotion;
    function restartBouquet() {
      builder.rewind();
      finishFlowerChange();
      timeline = prefersReducedMotion ? 30 : 0;
      motionTime = 2;
      yaw = .10;
      pitch = .47;
      angularVelocity = targetStrength = pointer[2] = 0;
      for (const view of [currentView, targetView]) Object.assign(view, {x:0,y:0,z:1});
      clampView();
      updateCaption();
    }
    let flowerBlend = 0;
    let sunProgress = 0;
    // The first three flowers share a continuous morph. Other shapes exchange
    // grids at the center of a reversible spiral of letters.
    const speciesIds = { lily:1, lavender:2, peony:3, bluebell:4, lotus:5, daisy:6 };
    let species = 0;
    let fold = 0;
    function advanceFlower(seconds) {
      const target = speciesIds[selectedFlower] || 0;
      if (species !== target) {
        fold = Math.min(1, fold + seconds / .64);
        if (fold === 1) finishFlowerChange(1);
        return;
      }
      fold = Math.max(0, fold - seconds / .82);
      if (species !== 0) return;
      const step = seconds / 1.85;
      if (selectedFlower !== 'sunflower') {
        flowerBlend = selectedFlower === 'tulips' ? Math.min(1, flowerBlend + step) : Math.max(0, flowerBlend - step);
      }
      sunProgress = selectedFlower === 'sunflower' ? Math.min(1, sunProgress + step) : Math.max(0, sunProgress - step);
    }
    function finishFlowerChange(startFold = 0) {
      if(builder.design){
        flowerBlend=sunProgress=species=fold=0;
        return;
      }
      fold = startFold;
      species = speciesIds[selectedFlower] || 0;
      flowerBlend = Number(selectedFlower === 'tulips');
      sunProgress = Number(selectedFlower === 'sunflower');
    }
    const flowerPicker = getElement('flowerPicker');
    const flowerNames = Object.keys(flowerColors);
    const pickerDialog = getElement('flowers');
    flowerPicker.addEventListener('click', () => {
      pickerDialog.showModal();
      getElement(selectedFlower).focus();
    });
    getElement('closeFlowers').addEventListener('click', () => pickerDialog.close());
    pickerDialog.addEventListener('click', event => {
      if (event.target !== pickerDialog) return;
      const bounds = pickerDialog.getBoundingClientRect();
      if (event.clientX < bounds.left || event.clientX > bounds.right ||
          event.clientY < bounds.top || event.clientY > bounds.bottom) pickerDialog.close();
    });
    function chooseFlower(name) {
      const changedScene=selectedFlower==='spiderlily'||name==='spiderlily';
      if (selectedFlower === name) {
        if(changedScene)restartBouquet();
        return;
      }
      selectedFlower = name;
      getElement('currentFlower').textContent = name==='spiderlily'?'Spider Lily':name[0].toUpperCase() + name.slice(1);
      selectColor(flowerColors[name]);
      for (const flower of flowerNames) {
        getElement(flower).setAttribute('aria-pressed', String(name === flower));
      }
      const descriptions = { spiderlily:'spider lilies reflected in water', lily:'lilies', peony:'peonies', daisy:'daisies', bluebell:'bluebells', lotus:'lotus flowers' };
      canvas.setAttribute('aria-label', name === 'sunflower'
        ? 'A single large sunflower made of letters'
        : 'A bouquet of ' + (descriptions[name] || name) + ' made of letters');
      if (changedScene) restartBouquet();
      else if (prefersReducedMotion) finishFlowerChange();
    }
    for (const flower of flowerNames) {
      const option = getElement(flower);
      option.addEventListener('click', () => {
        chooseFlower(flower);
        pickerDialog.close();
      });
    }
    const builder = createBuilder(received,{...flowerColors},colorPalettes,parseColor,custom=>{
      restartBouquet();
      if(custom){
        flowerBlend=sunProgress=species=fold=0;
        timeline=30;
      }
    }, design=>{
      if (design) {
        const wrap = Wraps[design.wrap];
        targetPalette = [parseColor(wrap[1]),parseColor(wrap[2]),parseColor(wrap[1]).map(value=>value*.23)];
        document.body.style.setProperty('--accent','#ffc1d7');
      } else selectColor(flowerColors[selectedFlower]);
    });
    if (received && !received.design) {
      chooseFlower(received.flower);
      selectColor(received.color);
      currentPalette = targetPalette.map(color => [...color]);
      finishFlowerChange();
    }
    window.bouquetView = {
      snapshot: () => builder.design ? { ...bouquet, design:builder.design } : ({ ...bouquet, flower: selectedFlower, color: flowerColors[selectedFlower] }),
      showCard: drawCard,
      restart: restartBouquet
    };
    builder.bind();
    flowerPicker.hidden = false;
    replay.addEventListener('click', restartBouquet);
    refreshBouquet = () => {
      drawCard(bouquet.recipient);
      updateGlyphs(bouquet.message);
      restartBouquet();
    };
    setInterval(updateCaption, 60);
    drawCard(bouquet.recipient);
    updateGlyphs(bouquet.message);
    document.fonts?.load('700 88px "JetBrains Mono"').then(() => updateGlyphs(bouquet.message)).catch(() => {});
    // On slower phones, lower the resolution to keep motion smooth.
    let averageFrameTime = 0,
      frameCount = 0;
    function animate(timestamp) {
      requestAnimationFrame(animate);
      const deltaSeconds = (timestamp - previousTime) / 1000;
      previousTime = timestamp;
      if (deltaSeconds > .5 || !deltaSeconds) return renderFrame(.016);
      averageFrameTime += (deltaSeconds - averageFrameTime) * .05;
      if (++frameCount > 70 && averageFrameTime > .030 && resolutionScale > .55) {
        resolutionScale *= .82;
        frameCount = 0;
      }
      renderFrame(Math.min(deltaSeconds, .06));
    }
    if (new URLSearchParams(location.search).has('preview')) window.preview = (time, yawOverride, pitchOverride) => {
      timeline = time;
      motionTime = 2 + time;
      updateCaption();
      if (yawOverride != null) yaw = yawOverride;
      if (pitchOverride != null) pitch = pitchOverride;
      currentPalette = targetPalette.map(color => [...color]);
      renderFrame(0);
    };else requestAnimationFrame(animate);
    canvas.addEventListener('webglcontextlost', event => event.preventDefault());
    canvas.addEventListener('webglcontextrestored', () => location.reload());
    window.glyphCount = glyphCount;
  } else {
    const fallback = document.createElementNS('http://www.w3.org/2000/svg','svg');
    fallback.id = 'staticFlower';
    canvas.replaceWith(fallback);
    let pondStart=0,pondFrame=0;
    function playPond(){
      cancelAnimationFrame(pondFrame);
      pondStart=performance.now();
      function drawPond(now){
        if(pondCanvas.hidden)return;
        pond.draw((now-pondStart)/1000,petalPalette(colorPalettes,received?.color||'red')[0],bouquet.message);
        pondFrame=requestAnimationFrame(drawPond);
      }
      pondFrame=requestAnimationFrame(drawPond);
    }
    let choice = received?.flower || 'roses';
    const draw = design => {
      showPond(!design && choice==='spiderlily');
      getElement('replay').hidden=pondCanvas.hidden||prefersReducedMotion;
      if(!pondCanvas.hidden){playPond();return}
      if (!design) {
        fallback.setAttribute('viewBox','0 0 64 64');
        fallback.innerHTML = '<use href="#icon-' + choice + '"/>';
        return;
      }
      const [,base,trim,path] = Wraps[design.wrap];
      fallback.setAttribute('viewBox','0 0 160 200');
      const flowers = design.stems.map((stem,i)=>({stem,point:stemLayout(design.stems,i)}))
        .sort((a,b)=>a.point[2]-b.point[2]).map(({stem:{flower,color},point:[left,height,depth,scale]})=>{
        const x=80+left*43, y=115-height*50+depth*9, size=scale*80;
        return '<path d="M80 156 L'+x+' '+y+'" stroke="#70a586" stroke-width="2"/>'+
          '<g transform="translate('+x+' '+y+') scale('+size/64+')">'+
          '<circle r="32" fill="'+petalPalette(colorPalettes,color)[0]+'" opacity=".55"/>'+
          '<use href="#icon-'+flower+'" x="-32" y="-32" width="64" height="64"/></g>';
      });
      fallback.innerHTML=flowers.join('')+'<path transform="translate(40 103)" fill="'+base+'" stroke="'+trim+'" d="'+path+'"/>';
    };
    const builder = createBuilder(received,{...flowerColors},colorPalettes,()=>[],()=>{},draw);
    getElement('replay').onclick=playPond;
    builder.bind();
    if (!received) {
      getElement('flowerPicker').hidden=false;
      getElement('flowerPicker').onclick=()=>getElement('flowers').showModal();
      getElement('closeFlowers').onclick=()=>getElement('flowers').close();
      for (const name of Object.keys(flowerColors)) getElement(name).onclick=()=>{
        choice=name;
        getElement('currentFlower').textContent=name;
        getElement('flowers').close();
        draw(null);
      };
      draw(null);
    }
    window.bouquetView = {
      snapshot: () => builder.design ? {...bouquet,design:builder.design} :
        { ...bouquet, flower:choice, color:flowerColors[choice] },
      restart: () => {if(!pondCanvas.hidden)playPond()}
    };
    getElement('messageText').textContent = bouquet.message;
    getElement('heart').hidden = false;
    getElement('tagline').style.opacity = 1;
  }
}
}
