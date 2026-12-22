// The soundscape is synthesized locally and starts only on a user gesture.
export function soundscape(){
 const ac=new AudioContext(),out=ac.createGain()
 out.gain.value=.38;out.connect(ac.destination)
 const buf=ac.createBuffer(1,ac.sampleRate*6,ac.sampleRate),raw=buf.getChannelData(0)
 let v=0
 for(let i=0;i<raw.length;i++){v=.98*v+.045*(Math.random()*2-1);raw[i]=v}
 const source=ac.createBufferSource(),filter=ac.createBiquadFilter()
 source.buffer=buf;source.loop=true;filter.frequency.value=820;source.connect(filter).connect(out);source.start()
 function tone(f,g,d,start,wave,amp){
   const osc=ac.createOscillator(),vol=ac.createGain(),t=ac.currentTime+start
   osc.type=wave;osc.frequency.setValueAtTime(f,t);osc.frequency.exponentialRampToValueAtTime(g,t+d)
   vol.gain.setValueAtTime(0,t);vol.gain.linearRampToValueAtTime(amp,t+.03);vol.gain.exponentialRampToValueAtTime(.0001,t+d)
   osc.connect(vol).connect(out);osc.start(t);osc.stop(t+d+.03)
 }
 function chirp(){
   if(ac.state==='running'){
     const f=1800+Math.random()*900
     for(let i=0;i<3;i++)tone(f+i*80,f*1.36,.2,.18*i,'sine',.037)
   }
   setTimeout(chirp,2600+5600*Math.random())
 }
 chirp()
 return {toggle(on){if(on)ac.resume();else ac.suspend()},chime(i){
   const root=[196,246.94,293.66][i]
   for(const n of [1,2,3.01,4.16])tone(root*n,root*n*.99,2.6/n**.31,n*.024,'sine',.25/n)
 }}
}
