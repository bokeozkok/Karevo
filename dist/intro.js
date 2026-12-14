const intro = window.karevoIntro;
if (intro?.active()) {
  Promise.all([
    import('./vendor/three/three.module.min.js'),
    fetch(new URL('./signal-particles.json?v=2',import.meta.url)).then(r=>{if(!r.ok)throw Error('Artwork unavailable');return r.json();})
  ]).then(([THREE,points])=>{
    if(!intro.active())return;
    if(intro.timeLeft()<850||!Array.isArray(points)||points.length===0){intro.finish();return;}
    play(THREE,points);
  }).catch(intro.finish);
}
function play(THREE,points){
  const layer=document.getElementById('launch-art');
  let canvas=document.createElement('canvas');
  let renderer,context2d,geometry,material,haloMaterial,sprite,frame=0,finished=false;
  const side=Math.round(Math.min(380,innerWidth*.91,innerHeight*.78)),ratio=Math.min(2,devicePixelRatio||1);
  try{
    const context=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'});
    if(context)renderer=new THREE.WebGLRenderer({canvas,context,alpha:true,antialias:true});
  }catch{canvas=document.createElement('canvas');}
  if(renderer){
    renderer.setPixelRatio(ratio);renderer.setSize(side,side,false);renderer.setClearColor(0x000000,0);
  }else{
    canvas.width=side*ratio;canvas.height=side*ratio;
    context2d=canvas.getContext('2d');
    if(!context2d){intro.finish();return;}
    context2d.setTransform(ratio,0,0,ratio,0,0);
  }
  function done(){
    if(finished)return;
    finished=true;cancelAnimationFrame(frame);layer.replaceChildren();
    window.removeEventListener('pointerdown',done,true);
    window.removeEventListener('keydown',done,true);
    window.removeEventListener('karevo:intro-finished',done);
    geometry?.dispose();material?.dispose();haloMaterial?.dispose();sprite?.dispose();renderer?.dispose();intro.finish();
  }
  try{
    const scene=new THREE.Scene();
    const camera=new THREE.PerspectiveCamera(35,1,.01,10);
    camera.position.z=2.05;camera.updateMatrixWorld();
    const count=points.length,coords=new Float32Array(count*3),colors=new Float32Array(count*3);
    const from=new Float32Array(count*3),targets=new Float32Array(count*3),phase=new Float32Array(count);
    // Split spectrum: jade -> cyan -> sapphire -> orchid -> coral.
    const hexes=[0x6df1c1,0x37dfef,0x728dff,0xc283ff,0xff78bd,0xffb479];
    const ids=new Uint8Array(count);
    const white=new THREE.Color(0xfff9f1), tone=new THREE.Color();
    const seed=i=>{const n=Math.sin(i*12.9898+.713)*43758.5453;return n-Math.floor(n);};
    const palette=hexes.map(hex=>new THREE.Color(hex)),cssColors=hexes.map(hex=>'#'+hex.toString(16).padStart(6,'0'));
    const projected=new THREE.Vector3(),yAxis=new THREE.Vector3(0,1,0);
    for(let i=0;i<count;i++){
      const k=i*3,[x,y,c]=points[i],angle=Math.atan2(y,x)+2.2+seed(i)*1.5,radius=.47+seed(i+count)*.46;
      ids[i]=Math.min(5,Math.max(0,Math.floor(((x-y)*.69+.5)*6)));
      if(c===2&&x>0&&y<0)ids[i]=5;
      targets[k]=x;targets[k+1]=y;
      from[k]=Math.cos(angle)*radius;from[k+1]=Math.sin(angle)*radius;
      from[k+2]=(seed(i+2*count)-.5)*.9;phase[i]=seed(i+3*count)*.23;
      palette[ids[i]].toArray(colors,k);
    }
    geometry=new THREE.BufferGeometry();
    const position=new THREE.BufferAttribute(coords,3);
    position.setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute('position',position);
    const colorAttribute=new THREE.BufferAttribute(colors,3);colorAttribute.setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute('color',colorAttribute);
    const stamp=document.createElement('canvas');stamp.width=stamp.height=48;
    const brush=stamp.getContext('2d');
    if(brush){
      const gradient=brush.createRadialGradient(24,24,0,24,24,24);
      gradient.addColorStop(0,'#fff');gradient.addColorStop(.22,'#fffd');gradient.addColorStop(.55,'#fff4');gradient.addColorStop(1,'#fff0');
      brush.fillStyle=gradient;brush.fillRect(0,0,48,48);sprite=new THREE.CanvasTexture(stamp);
    }
    material=new THREE.PointsMaterial({size:.023,map:sprite||null,sizeAttenuation:true,vertexColors:true,transparent:true,opacity:1,depthWrite:false});
    const cloud=new THREE.Points(geometry,material);cloud.frustumCulled=false;
    const cluster=new THREE.Group();
    if(sprite){
      haloMaterial=new THREE.PointsMaterial({size:.057,map:sprite,sizeAttenuation:true,vertexColors:true,transparent:true,opacity:.34,blending:THREE.AdditiveBlending,depthWrite:false});
      const halo=new THREE.Points(geometry,haloMaterial);halo.frustumCulled=false;halo.renderOrder=0;cluster.add(halo);
    }
    cloud.renderOrder=1;cluster.add(cloud);scene.add(cluster);
    layer.append(canvas);
    intro.remember();
    window.addEventListener('pointerdown',done,true);
    window.addEventListener('keydown',done,true);
    window.addEventListener('karevo:intro-finished',done,{once:true});
    canvas.addEventListener('webglcontextlost',done,{once:true});
    const start=performance.now();
    function render(now){
      if(finished)return;
      const elapsed=now-start;
      const t=Math.min(1,elapsed/560);
      for(let i=0;i<count;i++){
        const k=i*3,s=Math.max(0,Math.min(1,(t-phase[i])/(1-phase[i])));
        const e=1-(1-s)**3;
        const drift=Math.sin(s*Math.PI)*(1-s)*.19;
        coords[k]=from[k]*(1-e)+targets[k]*e-from[k+1]*drift;
        coords[k+1]=from[k+1]*(1-e)+targets[k+1]*e+from[k]*drift;
        coords[k+2]=from[k+2]*(1-e);
        const scan=Math.max(0,1-Math.abs(targets[k]+.5-(elapsed-355)/285)/.17);
        tone.copy(palette[ids[i]]).lerp(white,.08+scan*.29).toArray(colors,k);
      }
      position.needsUpdate=true;
      colorAttribute.needsUpdate=true;
      cluster.rotation.y=(1-t)*.65;
      try{
        if(renderer)renderer.render(scene,camera);
        else{
          context2d.clearRect(0,0,side,side);
          for(let i=0;i<count;i++){
            const k=i*3;
            projected.set(coords[k],coords[k+1],coords[k+2]).applyAxisAngle(yAxis,cluster.rotation.y).project(camera);
            context2d.fillStyle=cssColors[ids[i]];
            context2d.shadowColor=cssColors[ids[i]];context2d.shadowBlur=5;
            context2d.beginPath();
            context2d.arc((projected.x+1)*side/2,(1-projected.y)*side/2,1.85,0,Math.PI*2);
            context2d.fill();
          }
        }
      }catch{done();return;}
      if(elapsed<790)frame=requestAnimationFrame(render);else done();
    }
    render(start+50);
  }catch{done();}
}
