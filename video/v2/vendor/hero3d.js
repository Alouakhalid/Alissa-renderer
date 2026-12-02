// 3D hero: particles/nodes morphing between shapes (sphere -> cube -> torus -> network), pulses travel along edges.
(function(){
const T=window.THREE;
window.make3D=function(host,W,H,seed){
 const r=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});
 r.setSize(W,H,false); r.setPixelRatio(1); host.appendChild(r.domElement); r.domElement.style.cssText=`width:${W}px;height:${H}px;position:absolute;left:0;top:0`;
 const sc=new T.Scene(), cam=new T.PerspectiveCamera(38,W/H,.1,100); cam.position.set(0,0,12.5);
 const N=140; let s=seed||7; const rnd=()=>(s=(s*16807)%2147483647)/2147483647;
 const shapes=[];
 const fib=(i)=>{const y=1-2*(i+.5)/N, rr=Math.sqrt(1-y*y), a=i*2.399963; return [Math.cos(a)*rr*2.3,y*2.3,Math.sin(a)*rr*2.3]};
 shapes.push(Array.from({length:N},(_,i)=>fib(i)));
 shapes.push(Array.from({length:N},(_,i)=>{const k=i/N;const f=Math.floor(k*6),u=((k*6)%1)*2-1,v=(((i*7)%N)/N)*2-1;const c=1.9;const o=[[c,u*c,v*c],[-c,u*c,v*c],[u*c,c,v*c],[u*c,-c,v*c],[u*c,v*c,c],[u*c,v*c,-c]];return o[f]}));
 shapes.push(Array.from({length:N},(_,i)=>{const a=i/N*Math.PI*2*7,b=i/N*Math.PI*2;const R=2.0,q=.8;return [(R+q*Math.cos(a))*Math.cos(b),q*Math.sin(a)*1.3,(R+q*Math.cos(a))*Math.sin(b)]}));
 shapes.push(Array.from({length:N},(_,i)=>{const L=i%4,k=Math.floor(i/4);return [(L-1.5)*1.2,((k*37)%11/10-.5)*4.2,((k*13)%7/6-.5)*1.6]}));
 const pos=new Float32Array(N*3);
 const geo=new T.SphereGeometry(.05,12,10), mat=new T.MeshBasicMaterial({color:0xffb24a});
 const nodes=new T.InstancedMesh(geo,mat,N); sc.add(nodes);
 const lg=new T.BufferGeometry(); const MAXE=420; const lp=new Float32Array(MAXE*6); lg.setAttribute('position',new T.BufferAttribute(lp,3));
 const lines=new T.LineSegments(lg,new T.LineBasicMaterial({color:0xff6f91,transparent:true,opacity:.55,blending:T.AdditiveBlending})); sc.add(lines);
 const edges=[];
 for(let i=0;i<N;i++){let b=[];for(let j=0;j<N;j++)if(j!==i){const d=(i*31+j*17)%97;b.push([d,j])}b.sort((x,y)=>x[0]-y[0]);for(let k=0;k<3;k++)if(edges.length<MAXE)edges.push([i,b[k][1]])}
 const pg=new T.SphereGeometry(.09,10,8), pm=new T.MeshBasicMaterial({color:0x7be0ff}); const pulses=new T.InstancedMesh(pg,pm,24); sc.add(pulses);
 const ease=x=>x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2;
 const D=new T.Object3D();
 const core=new T.Mesh(new T.IcosahedronGeometry(1.1,1),new T.MeshBasicMaterial({color:0xffb24a,wireframe:true,transparent:true,opacity:.5})); sc.add(core);
 return {render(t,sceneIdx,phase){ // phase 0..1 within morph
   const a=shapes[sceneIdx%4], b=shapes[(sceneIdx+1)%4], m=ease(Math.min(1,Math.max(0,phase)));
   for(let i=0;i<N;i++){for(let c=0;c<3;c++)pos[i*3+c]=a[i][c]+(b[i][c]-a[i][c])*m;
     const sc2=1+.35*Math.sin(t*4+i);D.position.set(pos[i*3],pos[i*3+1],pos[i*3+2]);D.scale.setScalar(sc2);D.updateMatrix();nodes.setMatrixAt(i,D.matrix)}
   nodes.instanceMatrix.needsUpdate=true;
   edges.forEach((e,k)=>{for(let c=0;c<3;c++){lp[k*6+c]=pos[e[0]*3+c];lp[k*6+3+c]=pos[e[1]*3+c]}});lg.setDrawRange(0,edges.length*2);lg.attributes.position.needsUpdate=true;
   for(let p=0;p<24;p++){const e=edges[(p*17)%edges.length],f=((t*.9+p*.137)%1);for(let c=0;c<3;c++){D.position.setComponent(c,pos[e[0]*3+c]+(pos[e[1]*3+c]-pos[e[0]*3+c])*f)}D.scale.setScalar(.6+.8*Math.sin(f*Math.PI));D.updateMatrix();pulses.setMatrixAt(p,D.matrix)}
   pulses.instanceMatrix.needsUpdate=true;
   sc.scale.setScalar(.4);sc.position.y=-1.2;const root=sc;root.rotation.y=t*.45+sceneIdx*1.1;root.rotation.x=.25*Math.sin(t*.6);
   cam.position.z=12.5-1.2*Math.sin(t*.5);
   core.rotation.set(t*.8,t*.5,0);core.scale.setScalar(1+.12*Math.sin(t*5));r.render(sc,cam);}};
};})();
