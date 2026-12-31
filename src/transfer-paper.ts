import * as T from 'three'
import { printTexture } from './warehouse-ink'

const ink = '#171718',
  signal = '#ff4025',
  ivory = '#f8f6ef'
const radius = 0.85,
  center = -3,
  half = 4.14

// Three consecutive impressions, with the top of the lettering facing down
// the aisle. The web moves by its arc length, even on the curved parts.
function impressions(contact: boolean) {
  return printTexture(
    (c) => {
      c.fillStyle = ivory
      c.fillRect(0, 0, 768, 3072)
      c.textAlign = 'center'
      for (let i = 0; i < 3; i++) {
        c.save()
        c.translate(0, i * 1024)
        for (let j = 0; j < 32; j++) {
          c.fillStyle = j % 4 === 0 ? signal : ink
          for (const side of [0, 1]) {
            if (contact) {
              c.save()
              c.translate(side ? 721 : 26, 32 * j)
              c.transform(1, -0.72, 0, 1, 0, 0)
              c.fillRect(0, 0, 21, 19)
              c.restore()
            } else {
              const w = j % 4 === 0 ? 32 : 12
              c.fillRect(side ? 740 - w : 28, 32 * j, w, 5)
            }
          }
        }
        c.fillStyle = ink
        for (let j = 0; j < 31; j++) c.fillRect(80 + j * 20, 0, 12, 3)
        c.font = '500 31px "IBM Plex Mono",monospace'
        c.fillText(contact ? 'R S     /     0 3' : 'R S     /     0 1', 384, 95)
        c.font = '400 190px Anton,sans-serif'
        c.fillText(contact ? 'CONTACT' : 'WORK', 384, 331, 585)
        c.fillStyle = signal
        c.fillRect(92, 388, 584, 13)
        if (contact) {
          c.strokeStyle = ink
          c.lineWidth = 24
          c.lineJoin = 'round'
          c.strokeRect(167, 475, 434, 270)
          c.beginPath()
          c.moveTo(167, 475)
          c.lineTo(384, 630)
          c.lineTo(601, 475)
          c.stroke()
        } else {
          c.fillStyle = ink
          let x = 96
          for (let j = 0; x < 665; j++) {
            const width = 4 * (1 + ((j * 17 + j * j * 3) % 5))
            c.fillRect(x, 462, width, 286)
            x += width + (j % 3 === 0 ? 11 : 5)
          }
        }
        c.fillStyle = signal
        for (let k = 0; k < 3; k++) {
          const y = 815 + k * 55
          c.beginPath()
          c.moveTo(384, y)
          c.lineTo(477, y + 48)
          c.lineTo(477, y + 80)
          c.lineTo(384, y + 32)
          c.lineTo(291, y + 80)
          c.lineTo(291, y + 48)
          c.fill()
        }
        c.restore()
      }
    },
    768,
    3072,
  )
}

function ribbon() {
  const points: number[] = [],
    uv: number[] = [],
    indices: number[] = []
  const cols = 96,
    rows = 144
  for (let row = 0; row <= rows; row++) {
    const distance = ((row / rows) * 2 - 1) * (half + 1.43)
    const side = Math.sign(distance)
    const over = Math.abs(distance) - half
    const angle = Math.max(0, over) / radius
    const z = over > 0 ? center + side * (half + radius * Math.sin(angle)) : center + distance
    const sag =
      over > 0
        ? radius * (Math.cos(angle) - 1)
        : -0.24 * Math.cos((distance * Math.PI) / (2 * half)) ** 2
    for (let col = 0; col <= cols; col++) {
      const x = (col / cols - 0.5) * 3.4
      const tooth = row === 0 || row === rows ? 0.048 * (col % 2) + 0.008 * Math.sin(col * 10) : 0
      const i = row * (cols + 1) + col
      points.push(x, -1.55 + sag + tooth, z)
      uv.push(col / cols, 1 - row / rows)
      if (row < rows && col < cols)
        indices.push(i, i + cols + 1, i + 1, i + 1, i + cols + 1, i + cols + 2)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}

const noise = `
float grain(vec2 p) {
  vec3 h = fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
  h+=dot(h,h.yzx+33.33);
  return fract((h.x+h.y)*h.z)-.5;
}`

// Each roller, its collars and rim grooves share one cylinder. The reflected
// strips follow the camera, while the machining marks stay on the metal.
function drums(feed: { value: number }) {
  const transforms: T.Matrix4[] = [],
    colors: T.Color[] = []
  const axis = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), -Math.PI / 2)
  for (const z of [center - half, center + half]) {
    function band(x: number, width: number, r: number, tone: number, red = false) {
      transforms.push(
        new T.Matrix4().compose(new T.Vector3(x, -2.42, z), axis, new T.Vector3(r, width, r)),
      )
      colors.push(red ? new T.Color(1, 0.067, 0.019) : new T.Color(tone, tone, tone))
    }
    band(0, 5.44, radius, 1)
    for (const dir of [-1, 1]) {
      band(dir * 2.07, 0.39, 0.853, 0.19)
      band(dir * 2.07, 0.18, 0.856, 1, true)
      for (let j = 0; j < 4; j++) band(dir * (2.43 + 0.052 * j), 0.024, 0.856, 0.36)
      band(dir * 2.75, 0.074, 0.827, 0.29)
      band(dir * 2.82, 0.083, 0.793, 1.1)
      band(dir * 2.89, 0.063, 0.717, 0.23)
      band(dir * 2.95, 0.073, 0.51, 0.95)
      band(dir * 3.05, 0.16, 0.4, 0.31)
      band(dir * 3.39, 0.53, 0.31, 1)
      band(dir * 3.48, 0.1, 0.317, 1, true)
    }
  }
  const steel = new T.ShaderMaterial({
    uniforms: { feed },
    vertexShader: `
      varying vec3 local,normalV,eye,tint;
      void main(){
        local=position;
        tint=instanceColor;
        vec4 mv=modelViewMatrix*instanceMatrix*vec4(position,1.);
        normalV=normalMatrix*vec3(normal.y,-normal.x,normal.z);
        eye=-mv.xyz;
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader:
      noise +
      `
      varying vec3 local,normalV,eye,tint;
      uniform float feed;
      void main(){
        vec3 n=normalize(normalV);
        vec3 r=reflect(-normalize(eye),n);
        float t=r.y+.19*r.x;
        float polar=atan(local.z,local.x)+feed;
        float face=smoothstep(.965,.999,length(local.xz));
        float grainY=grain(floor(vec2(local.y*1580.,polar*1.9)));
        float sides=.26+.41*smoothstep(-.3,.09,t)
          +.55*exp(-abs(t+.61)*11.)+.44*exp(-abs(t-.61)*7.)
          +.24*smoothstep(.025,.08,t)-.27*smoothstep(.12,.18,t)
          -.25*smoothstep(.74,.81,t)+.19*smoothstep(.92,.96,t);
        sides+=.096*grainY-.17*exp(-abs(abs(local.y)-.315)*35.);
        float cap=.46+.27*cos(polar*2.)+.13*grain(vec2(floor(length(local.xz)*430.),.2));
        float specular=mix(cap,sides,face);
        vec3 c=tint*(specular+.032*grain(gl_FragCoord.xy));
        c+=vec3(.16,.013,.003)*pow(max(0.,r.x*r.x),4.);
        gl_FragColor=vec4(c,1.);
      }`,
  })
  const mesh = new T.InstancedMesh(new T.CylinderGeometry(1, 1, 1, 96), steel, transforms.length)
  transforms.forEach((m, i) => {
    mesh.setMatrixAt(i, m)
    mesh.setColorAt(i, colors[i])
  })
  return mesh
}

export function createTransferPaper() {
  const group = new T.Group()
  const work = impressions(false),
    contact = impressions(true)
  const feed = { value: 0 },
    slide = { value: 0 },
    scan = { value: 0 }
  const inkMap = { value: work }
  const metal = drums(feed)
  const material = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { slide, scan, inkMap },
    vertexShader: `
      varying vec3 point,normalV;
      varying vec2 st;
      void main(){
        st=uv;
        point=position;
        normalV=normalMatrix*normal;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:
      noise +
      `
      varying vec3 point,normalV;
      varying vec2 st;
      uniform float slide,scan;
      uniform sampler2D inkMap;
      void main(){
        vec2 printPos=vec2(st.x,.5+(st.y-.5)*.86+slide);
        vec3 c=texture2D(inkMap,printPos).rgb;
        if(!gl_FrontFacing)c=mix(vec3(.86,.84,.8),c,.09);
        vec3 n=normalize(normalV);
        float ao=.07*exp(-abs(abs(point.z+3.)-4.14)*2.);
        c*=.77+.235*dot(n,normalize(vec3(-.3,.78,.55)))-ao;
        c+=.042*grain(gl_FragCoord.xy)+.027*grain(floor(printPos*vec2(1200.,3600.)));
        float d=abs(point.z-scan);
        float glow=.4*exp(-d*6.)+.61*exp(-d*32.);
        c=mix(c,vec3(1.,.05,.012),glow);
        c+=vec3(.27,.61,.44)*(1.-smoothstep(.008,.022+fwidth(d)*.4,d));
        gl_FragColor=vec4(c,1.);
      }`,
  })
  const paper = new T.Mesh(ribbon(), material)
  group.add(metal, paper)
  return {
    group,
    warm(gl: T.WebGLRenderer) {
      gl.initTexture(work)
      gl.initTexture(contact)
    },
    update(section: number, progress: number, time: number) {
      inkMap.value = section === 2 ? contact : work
      slide.value = (progress - 0.5) * 0.125 + 0.001 * Math.sin(time * 2)
      feed.value = (slide.value * 13.1) / radius
      scan.value = 1.35 - 9.1 * T.MathUtils.smoothstep(progress, 0.23, 0.76)
    },
    dispose() {
      work.dispose()
      contact.dispose()
      metal.dispose()
      metal.geometry.dispose()
      metal.material.dispose()
      paper.geometry.dispose()
      material.dispose()
      group.clear()
    },
  }
}
