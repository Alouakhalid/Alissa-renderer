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
 shapes.push(Array.from({length:N},(_,i)=>{ // document page: frame outline + text lines
  const f=i<44?0:1; if(f===0){const k=i/44*4,e=Math.floor(k),u=k%1;const w=1.15,h=1.6;return [[-w+2*w*u,h,0],[w,h-2*h*u,0],[w-2*w*u,-h,0],[-w,-h+2*h*u,0]][e]} const j=i-44,row=j%6,col=Math.floor(j/6);return [-.85+col*.13*1.0,1.0-row*.4,0.0+((col%3)*.04)]}));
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

 const ch=new T.Group(); sc.add(ch); ch.visible=false;
 const L1=new T.DirectionalLight(0xffffff,2.2); L1.position.set(3,5,6); sc.add(L1); sc.add(new T.AmbientLight(0x8a6a9a,1.1));const L2=new T.PointLight(0x7be0ff,60,30);L2.position.set(-4,-2,5);sc.add(L2);const L3=new T.PointLight(0xff6f91,50,30);L3.position.set(4,3,3);sc.add(L3);
 const ring=new T.Mesh(new T.TorusGeometry(2.0,.03,8,120),new T.MeshBasicMaterial({color:0xffb24a,transparent:true,opacity:.7,blending:T.AdditiveBlending}));ring.rotation.x=Math.PI/2;ring.position.y=-2.5;sc.add(ring);const ring2=ring.clone();ring2.scale.setScalar(1.25);ring2.material=ring.material.clone();ring2.material.opacity=.3;sc.add(ring2);
 const cubes=[]; const cm=[0xffb24a,0xff6f91,0x7be0ff];
 for(let x=0;x<3;x++)for(let y=0;y<3;y++)for(let z=0;z<3;z++){const m=new T.Mesh(new T.BoxGeometry(.78,.78,.78),new T.MeshPhysicalMaterial({color:cm[(x+y+z)%3],metalness:.25,roughness:.18,clearcoat:1,clearcoatRoughness:.08,emissive:cm[(x+y+z)%3],emissiveIntensity:.18}));m.userData={x:x-1,y:y-1,z:z-1};ch.add(m);cubes.push(m)}
 const D=new T.Object3D();
 const core=new T.Mesh(new T.IcosahedronGeometry(1.1,1),new T.MeshBasicMaterial({color:0xffb24a,wireframe:true,transparent:true,opacity:.5})); sc.add(core);
 return {render(t,sceneIdx,phase){
   if(sceneIdx%2===1){nodes.visible=false;lines.visible=false;pulses.visible=false;core.visible=false;ch.visible=true;const p=Math.min(1,Math.max(0,phase));const sp=Math.sin(Math.min(1,(t*.7)%1.6)*Math.PI/1.6)*0; const open=.5+.5*Math.sin(t*2.2); cubes.forEach((m,i)=>{const u=m.userData,k=.8+.95*open;m.position.set(u.x*k,u.y*k,u.z*k);m.rotation.set(open*u.x*.9,open*u.y*.9,0)});ch.rotation.y=t*.7;ch.rotation.x=.4;ch.scale.setScalar(.46);ch.position.y=-1.0;ring.scale.setScalar(1+.06*Math.sin(t*3));ring2.scale.setScalar(1.25+.08*Math.sin(t*3+1));r.render(sc,cam);return}
   nodes.visible=true;lines.visible=true;pulses.visible=true;core.visible=true;ch.visible=false; // phase 0..1 within morph
   const a=shapes[sceneIdx%4], b=shapes[(sceneIdx+1)%4], m=ease(Math.min(1,Math.max(0,phase)));
   for(let i=0;i<N;i++){for(let c=0;c<3;c++)pos[i*3+c]=a[i][c]+(b[i][c]-a[i][c])*m;
     const sc2=1+.35*Math.sin(t*4+i);D.position.set(pos[i*3],pos[i*3+1],pos[i*3+2]);D.scale.setScalar(sc2);D.updateMatrix();nodes.setMatrixAt(i,D.matrix)}
   nodes.instanceMatrix.needsUpdate=true;
   edges.forEach((e,k)=>{for(let c=0;c<3;c++){lp[k*6+c]=pos[e[0]*3+c];lp[k*6+3+c]=pos[e[1]*3+c]}});lg.setDrawRange(0,edges.length*2);lg.attributes.position.needsUpdate=true;
   for(let p=0;p<24;p++){const e=edges[(p*17)%edges.length],f=((t*.9+p*.137)%1);for(let c=0;c<3;c++){D.position.setComponent(c,pos[e[0]*3+c]+(pos[e[1]*3+c]-pos[e[0]*3+c])*f)}D.scale.setScalar(.6+.8*Math.sin(f*Math.PI));D.updateMatrix();pulses.setMatrixAt(p,D.matrix)}
   pulses.instanceMatrix.needsUpdate=true;
   sc.scale.setScalar(.46);sc.position.y=-1.35;const root=sc;root.rotation.y=Math.sin(t*.8+sceneIdx)*.7;root.rotation.x=.25*Math.sin(t*.6);
   cam.position.z=12.5-1.2*Math.sin(t*.5);cam.position.x=Math.sin(t*.45)*1.3;cam.position.y=.6+.5*Math.sin(t*.3);cam.lookAt(0,-.4,0);
   core.rotation.set(t*.8,t*.5,0);core.scale.setScalar(1+.12*Math.sin(t*5));ring.scale.setScalar(1+.06*Math.sin(t*3));ring2.scale.setScalar(1.25+.08*Math.sin(t*3+1));r.render(sc,cam);}};
};})();
