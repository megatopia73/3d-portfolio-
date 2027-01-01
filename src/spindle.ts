import * as T from 'three'

// Unwrap the engraved face into a strip. Mipmaps keep the fine graduations
// stable as the camera pulls away from the end of the cylinder.
function dial(upper: boolean) {
  const c = document.createElement('canvas')
  c.width = 4096
  c.height = 64
  const ctx = c.getContext('2d')!
  ctx.fillStyle = '#080808'
  ctx.fillRect(0, 0, c.width, c.height)
  const label = c.width / 3
  for (let i = 0; i < 144; ++i) {
    const x = (i * c.width) / 144
    if (Math.abs(x - label) < 208) continue
    ctx.fillStyle = i % 6 === 0 ? '#ffffff' : '#878787'
    ctx.fillRect(x - 2, 6, i % 6 === 0 ? 6 : 3, i % 6 === 0 ? 49 : i % 3 === 0 ? 33 : 18)
  }
  ctx.font = '500 48px "IBM Plex Mono", monospace'
  ctx.fillStyle = '#eeeeee'
  ctx.textAlign = 'center'
  ctx.fillText(upper ? 'RS-01 / 023' : 'RS-02 / 023', label, 49)
  for (const sign of [-1, 1]) {
    ctx.fillStyle = '#ff3720'
    ctx.fillRect(label + sign * 187 - 9, 8, 18, 48)
  }
  const texture = new T.CanvasTexture(c)
  texture.wrapS = T.RepeatWrapping
  texture.anisotropy = 4
  return texture
}

// A single turned profile around the roller's local X axis. The radial
// dimensions are fractions of the barrel radius, axial depths are absolute.
// The inner bore clears the six existing countersunk bolts.
export function createSpindle(radius: number, upper: boolean) {
  const group = new T.Group()
  const positions: number[] = [],
    normals: number[] = [],
    uv: number[] = [],
    indices: number[] = []
  const segments = 144
  const profile = [
    [0.841, 0.096],
    [0.841, 0.133],
    [0.849, 0.141],
    [0.856, 0.141],
    [0.862, 0.133],
    [0.922, 0.133],
    [0.928, 0.14],
    [0.936, 0.14],
    [0.945, 0.121],
    [0.945, 0.085],
    [0.949, 0.079],
    [0.959, 0.081],
    [0.965, 0.072],
    [0.965, 0.053],
  ]
  for (let k = 1; k < profile.length; k++) {
    const [r0, d0] = profile[k - 1],
      [r1, d1] = profile[k]
    const dr = (r1 - r0) * radius,
      dx = d1 - d0
    const inv = 1 / Math.hypot(dr, dx)
    const base = positions.length / 3
    for (let j = 0; j <= segments; j++) {
      const u = j / segments,
        a = (u - 0.5) * Math.PI * 2
      const y = Math.cos(a),
        z = Math.sin(a)
      for (const [r, d] of [profile[k - 1], profile[k]]) {
        positions.push(-d, radius * r * y, radius * r * z)
        normals.push(-dr * inv, -dx * inv * y, -dx * inv * z)
        uv.push(u, r)
      }
      const p = base + 2 * j
      if (j < segments) indices.push(p, p + 2, p + 1, p + 1, p + 2, p + 3)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(indices)
  const marks = dial(upper)
  const material = new T.ShaderMaterial({
    uniforms: { marks: { value: marks } },
    vertexShader: `
      varying vec2 st;
      varying vec3 N,eye;
      void main(){
        st=uv;
        N=normalMatrix*normal;
        vec4 mv=modelViewMatrix*vec4(position,1.);
        eye=-mv.xyz;
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader: `
      uniform sampler2D marks;
      varying vec2 st;
      varying vec3 N,eye;
      void main(){
        vec3 V=normalize(eye),n=normalize(N);
        vec3 R=reflect(-V,n);
        float a=6.2831853*st.x;
        float t=R.y+.14*R.x;
        float shine=.41+.26*sin(2.*a+R.y*2.)+.31*exp(-abs(t-.44)*9.);
        float tooth=sin(6200.*st.y)*.033*(1.-smoothstep(.0003,.001,fwidth(st.y)));
        float edge=pow(1.-max(0.,dot(V,n)),4.);
        vec3 steel=vec3(.97,.99,1.)*(.19+shine+tooth+.32*edge);
        float r=st.y;
        vec3 printInk=texture2D(marks,vec2(st.x,clamp((r-.862)/.06,0.,1.))).rgb;
        vec3 dial=vec3(.033,.034,.038)+steel*.13+printInk*.79;
        vec3 gasket=vec3(.84,.081,.023)+vec3(.3,.17,.12)*shine;
        vec3 color=r>=.945?gasket:(r>.862&&r<.922?dial:steel);
        gl_FragColor=vec4(color,1.);
      }`,
  })
  material.addEventListener('dispose', () => marks.dispose())
  group.add(new T.Mesh(geo, material))
  return group
}
