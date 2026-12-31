// All measurements here are in the flat, local coordinate system of the
// receipt. Colour math simulates studio lights in display space. The interior
// needs no global renderer state, shadow maps or postprocessing passes.
export const uniforms = /* glsl */ `
uniform float uP, uTime, uCargoZ, uOpen, uTrace, uPulse, uBuild, uNight;
uniform vec3 uEye;
varying vec3 vPos;
float inkHash(vec2 st) {
  vec3 p = fract(st.xyx*.1031);
  p += dot(p,p.yzx+33.33);
  return fract((p.x+p.y)*p.z);
}
float sq(float k){ return k*k; }
float spot(float k){return 1.0/(1.0+k*k);}
#ifdef INTERIOR_FRAGMENT
float band(float center,float x,float width){
  return 1.-smoothstep(width,width+max(fwidth(x),.00002),abs(center-x));
}
#endif
vec3 fog(vec3 c,float distanceToEye){
  float depth = smoothstep(.4,4.,distanceToEye);
  vec3 fogColor = mix(vec3(.35,.343,.326),vec3(.073,.073,.069),uTrace);
  return mix(c,fogColor,depth*.83*uNight);
}
const vec3 red=vec3(1.,.22,.095);
`

export const floorFragment = /* glsl */ `
void main(){
  vec2 uv=vPos.xz;
  float x=abs(uv.x);
  float z=uv.y;
  float aisle=abs(fract(uv.x/.7+.5)-.5)*.7;
  float nearBox = z-uCargoZ;
  float grain = (inkHash(floor(uv*1170.))-.5)*.051 + (inkHash(floor(uv*235.))-.5)*.029;
  float panel = .014*inkHash(floor(uv/.36));
  float joints = step(.998,max(fract(x/.36),fract(z/.36)));
  float ao = .45+.55*smoothstep(.085,.27,.35-aisle+uTrace);
  float pool = spot((fract(z/1.5+.5)-.5)*5.)*spot(aisle*7.);
  vec3 color = vec3(.915,.906,.866)*(1.-.035*joints-panel+grain);
  color *= mix(1.,.205+pool*.32,uNight)*mix(1.,ao,uBuild);
  float floorMark=band(.211,x,.0023)*step(.25,fract(z*7.));
  color+=vec3(.34)*floorMark*uNight*(1.-uTrace);
  vec2 d=vec2(x,nearBox);
  float radius=length(d);
  float rails=smoothstep(.207,.246,uP)*(1.-smoothstep(.41,.52,uP));
  color*=1.-.65*rails*(1.-smoothstep(.103,.146,x));
  color+=red*spot((x-.115)*41.)*.155*rails*uNight;
  vec3 studio=vec3(.081,.079,.074)+grain*.55+vec3(.25)*spot(radius*3.);
  studio*=1.-.89*spot(length(d*vec2(6.,8.)));
  float markings=band(.34,radius,.0009)+band(.5,radius,.001);
  float tick=abs(fract(atan(d.x,d.y)*30.557)-.5);
  markings+=band(.35,radius,.005)*band(.0,tick,.045);
  markings+=.65*(band(0.,d.x,.0008)+band(0.,d.y,.0008))*step(.34,radius);
  studio+=vec3(markings*.265);
  studio+=red*spot(length((d-vec2(.15,.065))*12.))*.19*uPulse;
  color=mix(color,studio,uTrace);
  float alpha=smoothstep(.175,.208,uP)*(1.-smoothstep(.79,.828,uP));
  gl_FragColor=vec4(fog(color,length(uEye-vPos)),alpha);
}
`

export const instancesVertex = /* glsl */ `
attribute vec3 aCenter, aSize;
attribute vec4 aInfo;
varying vec4 vInfo;
varying vec3 vNormal, vLocal;
varying vec2 vUv;
void main() {
  vec3 c=aCenter;
  vec3 s=aSize;
  float kind=aInfo.x;
  if(kind<.5) {
    // Lift the ink in a wave, then draw it into the rack uprights.
    float rise=smoothstep(.131,.19,uP-.007*c.x/4.2);
    float retract=smoothstep(.188,.224,uP-.003*aInfo.y);
    s.y*=rise*(1.-retract);
    c.y=s.y*.5+.002;
    c.x=mix(c.x,aInfo.z,retract);
    s.x*=1.-.965*retract;
    if(aInfo.w>.5){
      c.x+=s.y*.36;
      c.z+=s.y*.255;
      s.x+=s.y*.57;
      s.z+=s.y*.41;
      s.y=.0001;
      c.y=.001;
    }
  } else if(kind<4.5) {
    float reveal=smoothstep(.166,.211,uP-.002*abs(c.z)-.002*aInfo.y);
    float outer=1.-smoothstep(.742,.795,uP);
    // Keep the outer bays within the ink until the aisle unfolds.
    // This also conceals the distant steelwork as the receipt rolls back.
    float extend=smoothstep(.199,.246,uP)*(1.-smoothstep(.731,.767,uP));
    float laneEnd=kind<1.5?1.2:1.;
    float bay=smoothstep(laneEnd+.01,laneEnd+.19,abs(c.z));
    s*=mix(1.,extend,bay);
    c.z=sign(c.z)*mix(min(abs(c.z),laneEnd),abs(c.z),extend);
    c.x+=sign(c.x)*uTrace*.92;
    if(kind>2.5){
      float stock=smoothstep(.204,.25,uP-.004*abs(c.z)-aInfo.y*.008);
      s*=stock;
      c.y+=(1.-stock)*.05;
    } else if(kind>1.5) {
      s.z*=smoothstep(.176,.217,uP-.003*abs(c.z)-.002*aInfo.y);
      c.z+=(s.z-.4)*.5*(1.-bay);
    }
    c.y*=outer*reveal;
    s.y*=outer*reveal;
    if(kind>3.5)s.z*=outer;
  } else if(kind<8.5){
    // Roller conveyor collapses into the concrete as the package opens.
    float height=smoothstep(.201,.245,uP)*(1.-smoothstep(.468,.519,uP));
    c.y*=height;
    s.y*=height;
  } else if(kind<11.5){
    c.y+=3.*(1.-smoothstep(.236,.269,uP)+smoothstep(.455,.539,uP));
  } else {
    float settle=smoothstep(.745,.794,uP-.003*aInfo.y);
    float flatten=smoothstep(.773,.831,uP-.002*aInfo.y);
    float show=smoothstep(.739,.755,uP-.003*aInfo.y);
    c.x+=(sign(c.x)*uTrace*.92-.35)*(1.-settle);
    s.x=mix(.146,s.x,settle);
    s.z=mix(.32,s.z,settle);
    s.y*=1.-flatten;
    c.y=.009+(1.-settle)*(.77+aInfo.y*.044)+s.y*.5;
    s*=show;
  }
  vNormal=normal;
  vUv=uv;
  vLocal=position;
  vInfo=aInfo;
  vPos=c+position*s;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(vPos,1.);
}
`

export const instancesFragment = /* glsl */ `
varying vec4 vInfo;
varying vec3 vNormal, vLocal;
varying vec2 vUv;
uniform sampler2D uReport;
void main(){
  float kind=vInfo.x;
  float random=vInfo.y;
  float y=vPos.y;
  float z=vPos.z;
  float x=abs(vPos.x);
  vec2 uv=vUv;
  vec3 n=vNormal;
  vec3 eye=normalize(uEye-vPos);
  float dist=length(uEye-vPos);
  float facing=abs(dot(n,eye));
  float rim=pow(1.-facing,4.);
  vec3 color=vec3(.0);
  if(kind<.5){
    float ink=.076+.048*random+.24*abs(n.x)+.041*abs(n.z);
    ink*=.45+.55*smoothstep(0.,.25,y);
    if(n.y>.9) ink=.052+.18*random*uBuild;
    float a=vInfo.w>.5 ? .21*(1.-smoothstep(.18,.229,uP))*smoothstep(.13,.17,uP) : 1.;
    gl_FragColor=vec4(vec3(ink,ink*.985,ink*.96),a);
    return;
  }
  float glint=spot((fract(z/1.5+.5)-.5)*5.);
  float lamps=.4+.58*glint;
  vec2 border=min(uv,1.-uv);
  float edge=1.-smoothstep(.0,.035,min(border.x,border.y));
  if(kind<4.5) {
    // Faux baked bounce light, plus a hard strip of light from each fixture.
    float ceiling=.7+smoothstep(0.,.61,y)*.28;
    if(kind>2.5 && kind<3.5){
      float fiber=(inkHash(floor(uv*300.))-.5)*.033;
      color=mix(vec3(.89,.848,.77),vec3(.992,.979,.9),random);
      color*=.49+.41*abs(n.x)+.52*max(n.y,0.);
      float tape=smoothstep(.409,.414,uv.x)*(1.-smoothstep(.59,.595,uv.x));
      color*=1.-tape*.102;
      color+=vec3(fiber);
      if(n.y>.5) color*=1.-.5*band(.5,uv.x,.003);
      if(n.y<.5){
        vec2 pos=uv-vec2(.715,.45);
        if(abs(pos.x)<.17 && abs(pos.y)<.142) {
          color=vec3(.996,.99,.946);
          if(abs(pos.x)<.13 && abs(pos.y)<.078 && dist<1.5){
            float barcode=step(.47,inkHash(vec2(floor(pos.x*122.),random)));
            color*=1.-barcode*.82;
          }
        }
        color*=.57+.43*smoothstep(.0,.115,border.y);
        color*=.66+.34*smoothstep(.0,.08,border.x);
      }
      color*=mix(.84,.44+.61*lamps*ceiling,uNight);
      color+=edge*.072;
    } else {
      float metal=.123+.135*abs(n.x)+.19*max(0.,n.y);
      metal+=.25*rim;
      if(kind<1.5) {
        float hole=(1.-smoothstep(.075,.145,abs(uv.x-.5)))*step(.65,fract(y*63.));
        metal-=.16*hole;
        metal+=.16*step(.41,abs(uv.x-.5));
      } else if(kind<2.5) {
        metal+=.16*step(.39,abs(uv.y-.5));
        metal*=1.-.49*band(.21,uv.y,.035);
        if(abs(n.x)>.5 && abs(uv.x-.35)<.065 && abs(uv.y-.5)<.269) metal=.87;
      }
      color=vec3(metal*lamps);
      color+=red*.12*spot((z-uCargoZ)*8.);
    }
    color*=1.-.8*uTrace;
    color*=.32+.68*smoothstep(.0,.078,y);
  } else if(kind<8.5) {
    float boxShad=spot((z-uCargoZ)*10.);
    if(kind<5.5){
      float wave=fract(z*54.);
      // Supersede unresolved rollers with their average reflectance.
      float detail=1.-smoothstep(.081,.44,fwidth(z)*54.);
      float roll=sqrt(max(0.,1.-sq((wave-.5)*2.)));
      float metal=.155+.27*roll+.38*spot((wave-.44)*9.)+.19*spot((wave-.18)*21.);
      metal=mix(.498,metal,detail);
      metal*=.53+.47*lamps;
      metal+=.063*spot((x-.051)*54.);
      metal*=.3+.7*smoothstep(.0,.018,.096-x);
      metal+=.035*inkHash(floor(vPos.xz*3000.));
      color=vec3(metal);
      color*=1.-.78*step(.947,wave)*detail;
      color+=red*.35*boxShad*spot((x-.073)*49.);
    }else if(kind<6.5){
      float metal=.125+.095*abs(n.x)+.29*max(n.y,0.)+.285*rim;
      color=vec3(metal*lamps);
      color+=red*.168;
      color+=vec3(.17)*band(.5,fract(z*9.),.017);
    }else if(kind<7.5){
      color=red+vec3(.1,.14,.061);
    }else color=vec3(.09);
    float ao=(1.-smoothstep(.089,.111,abs(z-uCargoZ)))*smoothstep(.207,.246,uP);
    color*=1.-.82*ao*(1.-smoothstep(.074,.094,x));
  } else if(kind<11.5){
    color=kind<9.5 ? vec3(.149+.177*lamps) : kind<10.5 ? vec3(1.,.983,.939) : vec3(.084);
    color*=1.-.83*uTrace;
  } else {
    vec2 rp=vec2(vInfo.z+uv.x,5.-vInfo.w+uv.y)/6.;
    color=n.y>.5 ? texture2D(uReport,rp).rgb : vec3(.42+.15*random);
    color*=1.-edge*.095;
    gl_FragColor=vec4(fog(color,dist),1.-smoothstep(.793,.827,uP));
    return;
  }
  gl_FragColor=vec4(fog(color,dist),1.);
}
`

export const localVertex = /* glsl */ `
varying vec3 vN, vLocal;
varying vec2 vUv;
uniform vec3 uC, uS;
void main(){
  vN=normal;
  vLocal=position;
  vUv=uv;
  vPos=uC+position*uS;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(vPos,1.);
}
`
export const parcelFragment = /* glsl */ `
varying vec3 vN, vLocal;
varying vec2 vUv;
uniform float uLayer;
uniform sampler2D uInk,uReport;
void main(){
  vec3 n=normalize(vN);
  vec3 eye=normalize(uEye-vPos);
  float fres=pow(1.-max(0.,dot(eye,n)),3.);
  vec3 light=normalize(vec3(-.36,.88,.64));
  vec3 h=normalize(eye+light);
  vec2 uv=clamp(vUv,.007,.993);
  vec3 col;
  float noise=inkHash(floor(vUv*800.))-.5;
  if(uLayer<0.) {
    vec2 tile=abs(n.y)>.7 ? vec2(0.,1.) : abs(n.z)>.7 ? vec2(1.) : vec2(.0);
    col=texture2D(uInk,(uv+tile)*.5).rgb;
    float ao=.665+.335*smoothstep(-.52,-.22,vLocal.y);
    float lit=.52+.54*max(0.,dot(n,light));
    col*=lit*ao;
    col+=vec3(.21*fres+noise*.05+.127*pow(max(0.,dot(h,n)),20.));
    col.r+=.112;
    col+=vec3(.14,.125,.079)*max(n.y,0.)*spot((uv.x-.42)*11.);
  }else{
    float litLevel=spot((uPulse-uLayer)*4.);
    if(n.y>.65){
      vec2 q=vec2(uv.x,1.-(uLayer*640.+(1.-uv.y)*480.)/1920.);
      col=texture2D(uInk,q).rgb;
      float r=length((uv-vec2(.854,.184))*vec2(2.,1.));
      col=mix(col,red,band(.063,r,.005)+1.-smoothstep(.031,.034,r));
      col+=red*.51*litLevel*spot(r*8.);
      if(uLayer>.5)col*=.67+.33*smoothstep(.0,.92,1.-uv.y);
    }else if(n.z>.7){
      vec2 q=vec2(uv.x,1.-(uLayer*640.+480.+(1.-uv.y)*160.)/1920.);
      col=texture2D(uInk,q).rgb;
    }else {
      float fin=.12*step(.47,fract(uv.x*32.));
      col=vec3(.225+fin+fres*.3+noise*.075+.24*spot((uv.x-.64)*6.));
    }
    float seam = 1.-smoothstep(.026,.093,abs(vLocal.y+.387));
    col=mix(col,mix(vec3(.31,.292,.265),red*1.42,litLevel),seam);
    float bevel=1.-smoothstep(.78,.995,max(max(abs(n.x),abs(n.y)),abs(n.z)));
    col=mix(col,vec3(.36+.21*n.y),bevel);
    col+=vec3(.35)*pow(max(0.,dot(h,n)),34.);
    col+=vec3(fres*.132);
    col+=red*(.145+.024*sin(uTime*3.))*litLevel*spot((vLocal.y+.35)*4.);
    if(uLayer>1.5 && uP>.73) {
      vec3 entry=texture2D(uReport,vec2(vLocal.x+.5,(2.5-vLocal.z)/6.)).rgb;
      col=mix(col,red,smoothstep(.73,.752,uP));
      col=mix(col,entry,smoothstep(.757,.79,uP));
    }
  }
  gl_FragColor=vec4(col,1.);
}
`
