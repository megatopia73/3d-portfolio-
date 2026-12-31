import { ease } from './story'

export const rooms = ['work','about','contact'] as const
export type Room = typeof rooms[number]
const slot = () => ({
  left:0,top:0,width:0,height:0,enter:0,leave:0,spin:0,tilt:0,
  pointerX:0,pointerY:0,dragging:false,
})

/** Mutable pose targets, written by native scroll + gesture events and sampled in the one render loop. */
export function galleryControls() {
  return {
    work:slot(), about:slot(), contact:slot(),
    job:0, actions:[false,false,false], selection:0, feed:0, printed:()=>{},
    exit:0,
  }
}
export type Controls=ReturnType<typeof galleryControls>

export function observeGallery(controls:Controls, selectJob:(id:number)=>void){
  const page=document.documentElement
  const header=document.querySelector<HTMLElement>('.masthead')!
  const screens=rooms.map(key=>{
    const section=document.getElementById(key)!
    return {
      key,section,
      art:section.querySelector<HTMLElement>('.model-stage')!,
      layout:section.querySelector<HTMLElement>('.spread')!,
    }
  })
  let current=-1
  let width=0
  let height=0
  let inset=0
  let pin=0
  const measure=()=>{
    width=document.documentElement.clientWidth
    height=document.querySelector<HTMLElement>('.film')!.offsetHeight
    inset=header.offsetHeight
    pin=screens[0].section.offsetHeight-screens[0].layout.offsetHeight
  }
  const paint=()=>{
    const shots=screens.map(({section,art})=>({bounds:section.getBoundingClientRect(),box:art.getBoundingClientRect()}))
    const dark=shots[1].bounds
    const headerCenter=inset*.5
    page.classList.toggle('in-about',dark.top<headerCenter && dark.bottom>=headerCenter)
    let chapter=''
    shots.forEach(({bounds,box},idx)=>{
      const {key,section}=screens[idx]
      const pose=controls[key]
      const inside=bounds.top <= inset+height*.22 && bounds.bottom>inset+height*.22
      if(inside)chapter=key
      if(bounds.top>=height||bounds.bottom<=0){
        pose.enter=0
        return
      }
      // Time the type and mechanism separately so the title leads on the way in.
      const enter=ease(height*.97,inset+height*.09,bounds.top)
      const leave=ease(height*.87,0,bounds.bottom)
      const reveal=ease(height,inset+height*.31,bounds.top)
      section.style.setProperty('--reveal',String(reveal))
      section.style.setProperty('--leave',String(leave))
      section.style.setProperty('--glide',String((bounds.top-inset)/height))
      pose.left=box.left;pose.top=box.top;pose.width=box.width;pose.height=box.height
      pose.enter=enter;pose.leave=leave
      if(key==='work'&&pin>1){
        const p=Math.max(0,Math.min(1,(inset-bounds.top)/pin))
        const next=p<.27?0:p<.73?1:2
        if(next!==current) {current=next;selectJob(next)}
        section.style.setProperty('--travel',String(p))
      }
    })
    if(page.dataset.room!==chapter)page.dataset.room=chapter
    if(width&&height)controls.exit=Math.max(0,Math.min(1,(height-shots[0].bounds.top)/height))
  }
  const refresh=()=>{measure();paint()}
  const observer=new ResizeObserver(refresh)
  screens.forEach(({layout,art})=>{observer.observe(layout);observer.observe(art)})
  observer.observe(header)
  refresh()
  window.addEventListener('resize',refresh)
  window.addEventListener('scroll',paint,{passive:true})
  return ()=>{
    observer.disconnect()
    window.removeEventListener('resize',refresh)
    window.removeEventListener('scroll',paint)
  }
}
