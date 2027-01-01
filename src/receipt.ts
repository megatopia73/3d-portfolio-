import * as T from 'three'
import { bars, drawReport } from './warehouse'
import { ease } from './story'
import { createSpindle } from './spindle'

const ink = '#171716'
// A millimetre-style layout in paper coordinates. The origin lies in the barcode.
function print(report: boolean) {
  const page = document.createElement('canvas')
  page.width = 1800
  page.height = 3600
  const c = page.getContext('2d')!
  c.fillStyle = '#fff'
  c.fillRect(0, 0, 1800, 3600)
  c.translate(900, 1800)
  c.scale(180, 180)
  function type(
    text: string,
    x: number,
    y: number,
    size = 0.31,
    align: CanvasTextAlign = 'left',
    font = '"IBM Plex Mono",monospace',
    weight = '500',
  ) {
    c.save()
    c.scale(1 / 180, 1 / 180)
    c.fillStyle = ink
    c.textAlign = align
    c.font = weight + ' ' + size * 180 + 'px ' + font
    c.fillText(text, x * 180, y * 180)
    c.restore()
  }
  function dash(y: number, step = 0.19, weight = 0.03) {
    c.fillStyle = ink
    for (let x = -4.2; x < 4.18; x += step) c.fillRect(x, y, step * 0.62, weight)
  }
  function reg(x: number, y: number) {
    c.fillStyle = ink
    c.fillRect(x - 0.12, y, 0.24, 0.027)
    c.fillRect(x - 0.013, y - 0.11, 0.027, 0.24)
  }
  // Heat-printed alignment marks and perforations.
  dash(-6)
  reg(-4.08, -5.65)
  reg(4.08, -5.65)
  type('R S   /   0 1', 0, -5.5, 0.28, 'center')
  type('ROHIT SHARMA', 0, -4.12, 1.15, 'center', 'Anton, sans-serif', '400')
  type('S O F T W A R E   E N G I N E E R', 0, -3.57, 0.32, 'center')
  dash(-3.18)
  type(report ? 'SALES REPORT' : 'TRANSACTION ID', -4.2, -2.58, 0.32)
  type('#RS-0023', 4.2, -2.58, 0.32, 'right')
  type('TERMINAL  01', -4.2, -2.08, 0.32)
  type('17:42:03 IST', 4.2, -2.08, 0.32, 'right')
  dash(-1.77)
  if (report) drawReport(c, -4.2, -1.2, 8.4, 2.4)
  else {
    c.fillStyle = '#0a0a09'
    for (const { x, width } of bars) c.fillRect(x - width / 2, -1.2, width, 2.4)
  }
  type(
    report ? 'R E P O R T   /   0 0 1' : '0   2 3 0 7 1 8   4 2 0 0 2 3   9',
    0,
    1.78,
    0.386,
    'center',
  )
  dash(2.23)
  type('ITEM', -4.2, 2.8)
  type('QTY', 1.35, 2.8, 0.31, 'right')
  type('STOCK', 4.2, 2.8, 0.31, 'right')
  type('RS-023', -4.2, 3.38, 0.4)
  type('01', 1.35, 3.38, 0.4, 'right')
  type(report ? '23' : '24', 4.2, 3.38, 0.4, 'right')
  dash(3.75)
  type('TOTAL', -4.2, 4.59, 0.64, 'left', 'Anton', '400')
  type('01', 4.2, 4.59, 0.64, 'right', 'Anton', '400')
  dash(5.08)
  type('***   THANK YOU   ***', 0, 5.96, 0.365, 'center')
  type('GHAZIABAD   /   INDIA', 0, 6.56, 0.29, 'center')
  reg(4.05, 7.15)
  reg(-4.05, 7.15)
  dash(8.56, 0.125, 0.023)
  const tex = new T.CanvasTexture(page)
  tex.anisotropy = 4
  return tex
}

const vertex = `
  varying vec3 vP,vN,vV;
  varying vec2 vUv;
  uniform float flex;
  uniform float bow;
  void main(){
    vec3 pos=position;
    float span=clamp((pos.z+4.4)/7.88,0.,1.);
    float arch=sin(span*3.14159);
    pos.y+=bow*arch*arch;
    pos.y+=flex*smoothstep(5.56,7.36,pos.z)*sin(pos.x*.4+pos.z*.7);
    vP=pos;
    vUv=uv;
    vec4 view=modelViewMatrix*vec4(pos,1.);
    vN=normalMatrix*(normal-vec3(0.,0.,bow*.399*sin(6.28318*span)));
    vV=-view.xyz;
    gl_Position=projectionMatrix*view;
  }
`
const grain = `
  float pnoise2(vec2 p) {
    vec3 a = fract(vec3(p.xyx) * vec3(.1031,.1030,.0973));
    a+=dot(a,a.yzx+33.33);
    return fract((a.x+a.y)*a.z);
  }
  varying vec3 vP,vN,vV;
  varying vec2 vUv;
  uniform float beam;
  uniform float keyLight;
`
// The fasteners, trim rings, spindle and barrel all share a cylinder.
// The extra instance data preserves the local radius for circular brushing.
const metalVertex = `
  attribute vec3 finish;
  varying vec3 vP,vN,vV;
  varying vec2 vUv;
  varying float radius,tone;
  void main(){
    vP=position*finish.xyx;
    vUv=uv;
    radius=finish.x;
    tone=finish.z;
    vec4 view=modelViewMatrix*instanceMatrix*vec4(position,1.);
    vN=normalMatrix*vec3(-normal.y,normal.x,normal.z);
    vV=-view.xyz;
    gl_Position=projectionMatrix*view;
  }
`
const metalFragment =
  grain +
  `
  varying float tone,radius;
  uniform float top;
  uniform float phase;
  void main(){
    vec3 n=normalize(vN);
    vec3 V=normalize(vV);
    vec3 R=reflect(-V,n);
    vec3 p=vP;
    float a=atan(p.z,p.x);
    float r=length(p.xz)/radius;
    float side=smoothstep(.93,.988,r);
    float fleck=pnoise2(gl_FragCoord.xy)-.5;
    float groove=pnoise2(vec2(floor(r*530.),6.71))-.5;
    float spin=cos((a+phase*.12+top)*2.);
    float lum=.61+.18*spin+.19*pow(abs(sin(a+1.8+phase*.04)),22.)-.2*pow(abs(sin(a-.5)),17.);
    lum+=.08*R.x+.088*groove+.047*fleck;
    lum-=.16*smoothstep(.8,.99,r);
    float t=R.y+.18*R.x+.027*phase;
    // Studio flags, a broad softbox and narrow reflected strip lights.
    float studio=.30+.19*t+.37*smoothstep(-.3,.18,t);
    studio+=.40*exp(-pow(abs(t-.68)*4.,2.)) + .34*exp(-pow(abs(t+.73)*7.,2.));
    studio+=.27*smoothstep(.05,.08,t)*(1.-smoothstep(.08,.29,t));
    studio-=.25*smoothstep(-.2,-.15,t)*(1.-smoothstep(-.14,.015,t));
    studio-=.3*smoothstep(.77,.81,t);
    studio+=.23*smoothstep(.94,.96,t);
    float scratch=pnoise2(vec2(floor(p.y*160.),floor(a*1.4)))-.5;
    studio+=.09*scratch+.046*fleck;
    float shade=mix(lum,studio,side);
    shade=mix(shade,.92,pow(1.-max(dot(V,n),.0),5.)*.75);
    float v=shade*tone;
    float ao=exp(-abs(abs(vP.y+(top<0.?-7.94:-1.125))-5.)*1.5);
    if(radius>1.89 && abs(vP.y)<9.)v*=1.-.18*ao;
    vec3 color=vec3(v*.985,v*.99,v)+vec3(.014,.012,.007);
    // A light sweeps the steel as the print head powers up.
    float band=R.x*.78+R.y*.39+vP.y*.027;
    float line=abs(band-mix(-2.,2.,keyLight));
    color+=vec3(1.,.95,.87)*(.37*exp(-line*5.)+.31*exp(-line*39.));
    if(tone<.35)color+=.05*pow(abs(t),3.);
    float red=pow(max(0.,R.y*top),3.)*.15*beam;
    color+=vec3(red,red*.04,.0)*side;
    gl_FragColor=vec4(color,1.);
  }
`

const paperFragment =
  grain +
  `
  uniform sampler2D ink;
  uniform float advance;
  uniform float scanner;
  uniform float ignition;
  uniform float tip;
  void main(){
    // Measure feed in the unwrapped paper coordinates, keeping ink and the
    // serrated edge together even around the bend on the lower drum.
    float s=(.5-vUv.y)*20.;
    float teeth=abs(fract(vUv.x*90.)-.5)*.12;
    if(s>tip+teeth)discard;
    vec3 n=normalize(vN)*(gl_FrontFacing?1.:-1.);
    float fleck=pnoise2(gl_FragCoord.xy)-.5;
    float pulp=pnoise2(floor(vUv*vec2(970.,1890.)))-.5;
    float streak=pnoise2(floor(vUv*vec2(1900.,190.)))-.5;
    float tooth=pnoise2(floor(vUv*vec2(200.,400.)))-.5;
    float micro=fleck*.032+pulp*.041+streak*.016+tooth*.012;
    float light=dot(n,normalize(vec3(-.36,.66,.69)));
    float occlusion=exp(-pow(abs(vP.z-5.54)*1.1,2.))*.17;
    float edge=1.-smoothstep(.0,.015,min(vUv.x,1.-vUv.x));
    float variation=.022*sin(vP.x*.94+vP.z*.71)-.078*pow(max(0.,-vP.x/5.),3.);
    float tone=.677+.32*light+micro+variation-occlusion+edge*.03;
    tone+=.08*exp(-pow(abs(vP.z-2.95)*.67,2.));
    vec3 pigment=texture2D(ink,vUv+vec2(micro*.0007,advance*.05)).rgb;
    if(!gl_FrontFacing)pigment=vec3(.925)+.06*pigment;
    vec3 dye=mix(vec3(.022+micro*2.),vec3(tone,tone*.998,tone*.981),pigment);
    dye+=vec3(.105,.096,.08)*exp(-abs(vP.x+.72*vP.z-mix(-18.,18.,keyLight))*.9);
    float d=abs(vP.z-scanner);
    float spill=.35*exp(-d*3.4)+.63*exp(-d*13.);
    float lit=1.-smoothstep(ignition-.04,ignition+.08,.5+vP.x/13.8);
    dye=mix(dye,vec3(1.,.04,.008),spill*beam*lit);
    gl_FragColor=vec4(dye,1.);
  }
`

const laserFragment =
  grain +
  `
  uniform float ignition;
  void main(){
    float d=abs(vUv.y-.5);
    float x=abs(vUv.x-.5)*2.;
    float falloff=1.-smoothstep(.66,1.,x);
    float feather=max(fwidth(vUv.y)*.6,.002);
    float core=1.-smoothstep(.011-feather,.011+feather,d);
    float hot=1.-smoothstep(.003-feather,.003+feather,d);
    float edge=exp(-d*12.)*.24+exp(-d*52.)*.58+exp(-d*110.)*.55;
    float bloom=exp(-abs(x-.725)*90.-d*28.);
    vec3 color=vec3(1.,.028,.002)+hot*vec3(0.,.64,.47)+bloom*vec3(0.,.43,.24);
    float head=abs(vUv.x-ignition);
    float spark=exp(-head*35.-d*9.);
    color+=vec3(.5,.94,.75)*spark;
    float lit=1.-smoothstep(ignition-.04,ignition+.08,vUv.x);
    gl_FragColor=vec4(color,beam*lit*falloff*min(1.,core+edge+bloom+spark));
  }
`

function sheet() {
  const vertices: number[] = [],
    uv: number[] = [],
    indices: number[] = []
  const cols = 180,
    rows = 144
  const R = 2.15,
    lowerR = 1.98
  for (let i = 0; i <= rows; i++) {
    const s = -10 + (19.32 * i) / rows
    let height = 0,
      z = s
    if (s < -4.4) {
      const a = (s + 4.4) / R
      z = -4.4 + R * Math.sin(a)
      height = R * (Math.cos(a) - 1)
    }
    if (s > 3.48) {
      const a = Math.min(1.53, (s - 3.48) / lowerR)
      z = 3.48 + lowerR * Math.sin(a)
      height = lowerR * (Math.cos(a) - 1)
      if (s > 6.51) {
        const b = (s - 6.51) / 1.29
        z += 1.29 * (1 - Math.cos(b))
        height -= 1.29 * Math.sin(b)
      }
    }
    for (let j = 0; j <= cols; j++) {
      const x = 10 * (j / cols - 0.5)
      const serration = i === rows ? (j % 2) * 0.111 + 0.027 * Math.sin(j * 119) : 0
      const curl =
        ease(6.51, 9.32, s) * (0.27 * Math.sin(x * 0.73) + 0.081 * Math.cos(x * 1.83) - x * 0.1)
      const warp =
        (0.014 * Math.sin(x * 0.88 + s) + 0.008 * Math.sin(x * 2.4 - s * 0.85)) *
        ease(1.25, 3.4, Math.abs(s))
      vertices.push(x, height + curl + warp, z + serration)
      uv.push(j / cols, 0.5 - s / 20)
      const k = i * (cols + 1) + j
      if (i < rows && j < cols) indices.push(k, k + cols + 1, k + 1, k + 1, k + cols + 1, k + cols + 2)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}

export function createReceipt() {
  const group = new T.Group()
  const beam = { value: 1 },
    phase = { value: 0 },
    keyLight = { value: 1 },
    ignition = { value: 1 },
    flex = { value: 0 }
  const textures = [print(false), print(true)]
  const uniforms = {
    beam,
    ignition,
    phase,
    flex,
    keyLight,
    bow: { value: 0 },
    tip: { value: 9.32 },
    ink: { value: textures[0] },
    advance: { value: 0 },
    scanner: { value: 0 },
  }
  const paper = new T.Mesh(
    sheet(),
    new T.ShaderMaterial({
      vertexShader: vertex,
      fragmentShader: paperFragment,
      side: T.DoubleSide,
      uniforms,
    }),
  )
  group.add(paper)
  const laser = new T.Mesh(
    new T.PlaneGeometry(13.8, 2.25),
    new T.ShaderMaterial({
      vertexShader: vertex,
      fragmentShader: laserFragment,
      uniforms: { beam, flex, ignition, bow: { value: 0 } },
      transparent: true,
      depthWrite: false,
    }),
  )
  laser.rotation.x = -Math.PI / 2
  laser.renderOrder = 4
  group.add(laser)
  function roller(z: number, r: number, start: number, end: number) {
    const g = new T.Group()
    const cap = createSpindle(r, z < 0)
    cap.position.x = start
    g.add(cap)
    g.position.set(0, -r - 0.043, z)
    group.add(g)
    const batches = new Map<number, { matrix: T.Matrix4; finish: number[] }[]>()
    function cylinder(x: number, len: number, rad: number, tone = 1, segments = 112, dy = 0, dz = 0) {
      const matrix = new T.Matrix4().makeRotationZ(Math.PI / 2)
      matrix.scale(new T.Vector3(rad, len, rad))
      matrix.setPosition(x, dy, dz)
      if (!batches.has(segments)) batches.set(segments, [])
      batches.get(segments)!.push({ matrix, finish: [rad, len, tone] })
    }
    cylinder((start + end) * 0.5, end - start, r)
    for (const dir of [-1, 1]) {
      const x = dir === 1 ? end : start
      const part = (off: number, w: number, rad: number, tone: number) =>
        cylinder(x + dir * off, w, rad * r, tone)
      part(0.012, 0.038, 0.99, 1.22)
      part(0.039, 0.036, 0.968, 0.32)
      part(0.065, 0.024, 0.947, 0.79)
      part(0.083, 0.022, 0.925, 1.07)
      part(0.099, 0.022, 0.869, 0.88)
      part(0.111, 0.012, 0.855, 0.76)
      part(0.123, 0.036, 0.842, 0.89)
      part(0.146, 0.03, 0.571, 1.28)
      part(0.169, 0.04, 0.543, 0.25)
      part(0.193, 0.05, 0.49, 0.119)
      part(0.24, 0.09, 0.429, 0.87)
      part(0.32, 0.09, 0.382, 1.08)
      part(0.369, 0.022, 0.354, 0.23)
      part(0.488, 0.248, 0.315, 0.75)
      part(0.621, 0.024, 0.299, 1.22)
      part(0.635, 0.013, 0.274, 0.68)
      part(0.645, 0.02, 0.206, 0.13)
      part(0.667, 0.025, 0.169, 0.055)
      for (let k = 0; k < 6; k++) {
        const a = (Math.PI * k) / 3 + 0.38
        const y = r * 0.706 * Math.cos(a),
          zz = r * 0.706 * Math.sin(a)
        cylinder(x + dir * 0.152, 0.03, 0.078, 0.24, 20, y, zz)
        cylinder(x + dir * 0.172, 0.02, 0.058, 0.82, 16, y, zz)
        cylinder(x + dir * 0.186, 0.01, 0.039, 0.12, 6, y, zz)
      }
      for (let k = 0; k < 3; k++) part(-0.16 - k * 0.055, 0.022, 1.001, 0.45)
    }
    const steel = new T.ShaderMaterial({
      vertexShader: metalVertex,
      fragmentShader: metalFragment,
      uniforms: { beam, phase, keyLight, top: { value: z < 0 ? -1 : 1 } },
    })
    for (const [segments, parts] of batches) {
      const shape = new T.CylinderGeometry(1, 1, 1, segments)
      shape.setAttribute(
        'finish',
        new T.InstancedBufferAttribute(new Float32Array(parts.flatMap((part) => part.finish)), 3),
      )
      const assembly = new T.InstancedMesh(shape, steel, parts.length)
      parts.forEach((part, i) => assembly.setMatrixAt(i, part.matrix))
      g.add(assembly)
    }
    return g
  }
  const back = roller(-4.4, 2.15, -6.62, 22.5)
  const front = roller(3.48, 1.98, -6.25, 8.5)
  const shadowMat = new T.ShaderMaterial({
    uniforms: { strength: { value: 0.6 } },
    transparent: true,
    depthWrite: false,
    vertexShader:
      'varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 st;
    uniform float strength;
    void main(){
      vec2 p=(st-.5)*2.;
      float s=exp(-dot(p,p)*6.)*.6+exp(-dot(p,p)*13.)*.32;
      gl_FragColor=vec4(.125,.092,.054,s*strength);
    }`,
  })
  const shadow = new T.Mesh(new T.PlaneGeometry(34, 29), shadowMat)
  shadow.rotation.x = -Math.PI / 2
  shadow.position.set(1.6, -5.3, 2.0)
  group.add(shadow)
  function update(p: number, time: number, x: number, y: number, opening: number) {
    const feed = ease(0.115, 0.729, opening)
    const tension = Math.sin(feed * Math.PI)
    const advance = -13.65 * (1 - feed)
    uniforms.advance.value = advance + ease(0.963, 1, p) * -1.6
    uniforms.tip.value = 9.32 + advance
    uniforms.bow.value = tension * 0.23
    laser.position.y = 0.018 + uniforms.bow.value
    keyLight.value = ease(0.025, 0.66, opening)
    ignition.value = 1.2 * ease(0.52, 0.76, opening)
    uniforms.ink.value = textures[p > 0.55 ? 1 : 0]
    const idle = ease(0.84, 1, opening) * (1 - ease(0, 0.061, p))
    const sweep = idle * (Math.sin(time * 1.55) * 0.4 - 0.56 * y)
    phase.value = (x * 0.82 + y * 0.66) * ease(0.35, 1, opening) + tension * 3 + sweep * 0.64
    const flutter =
      Math.sin(31 * (opening - 0.6)) * ease(0.56, 0.72, opening) * (1 - ease(0.72, 1, opening))
    flex.value = (flutter * 0.45 + 0.25 * y * idle) * (1 - ease(0.01, 0.09, p))
    front.rotation.x = uniforms.advance.value / 1.98
    back.rotation.x = uniforms.advance.value / 2.15
    beam.value = ease(0.51, 0.6, opening) * (1 - ease(0.131, 0.169, p))
    laser.position.z = uniforms.scanner.value =
      -0.07 +
      (-1.18 + 2.14 * ease(0.52, 0.8, opening) - 0.96 * ease(0.8, 0.98, opening)) +
      0.05 * Math.sin(time * 1.22) +
      sweep +
      ease(0.016, 0.075, p) * -1.01 +
      ease(0.075, 0.146, p) * 2.22
    laser.visible = beam.value > 0
    shadowMat.uniforms.strength.value = 0.65 * (1 - ease(0.055, 0.128, p)) + 0.58 * ease(0.91, 0.995, p)
  }
  return {
    group,
    update,
    textures,
    dispose() {
      const materials = new Set<T.Material>()
      group.traverse((m) => {
        if (m instanceof T.InstancedMesh) m.dispose()
        if (m instanceof T.Mesh) {
          m.geometry.dispose()
          materials.add(m.material)
        }
      })
      materials.forEach((m) => m.dispose())
      textures.forEach((t) => t.dispose())
    },
  }
}
