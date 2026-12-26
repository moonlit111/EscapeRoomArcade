"use strict";
// Interpret the bundled Cocos particle emitters in scene coordinates. The
// particle pool is allocated lazily because most emitters start out stopped.
const rad=Math.PI/180, between=(a,b,t)=>a+(b-a)*t;
function particle(name){
    const o=initNode(alloc("CCQuadParticleSystem"),"CCQuadParticleSystem");
    const p=Assets.particles[name];
    if(!p){warn("Emitter "+name);return o}
    o.particles=p;o.emitting=true;o.born=clockTime;
    o.pos=point(p.sourcePositionx,p.sourcePositiony);
    o.particleImage=texture(p.textureFileName).image;
    return o;
}
function seeds(p){
    const maxLife=Math.max(.12,p.particleLifespan||p.particleLifespanVariance*.5);
    const count=Math.max(1,Math.min(p.maxParticles,220,Math.ceil(p.maxParticles*(p.duration<0?1:p.duration/maxLife))));
    const sample=(mean,jitter)=>mean+(Math.random()*2-1)*(jitter||0);
    const param=k=>sample(p[k],p[k+"Variance"]);
    return Array.from({length:count},(_,i)=>{
        const angle=param("angle")*rad, speed=param("speed"),c=Math.cos(angle),s=Math.sin(angle);
        return {
            birth:i/count*(p.duration<0?maxLife:p.duration),life:Math.max(.06,param("particleLifespan")),
            x:sample(0,p.sourcePositionVariancex),y:sample(0,p.sourcePositionVariancey),
            vx:c*speed,vy:s*speed,
            ax:p.gravityx+c*p.radialAcceleration-s*p.tangentialAcceleration,
            ay:p.gravityy+s*p.radialAcceleration+c*p.tangentialAcceleration,
            angle,omega:param("rotatePerSecond")*rad,radius:param("maxRadius"),
            rot0:param("rotationStart")*rad,rot1:param("rotationEnd")*rad,
            from:Math.max(0,param("startParticleSize")),to:Math.max(0,param("finishParticleSize")),
            a0:sample(p.startColorAlpha,p.startColorVarianceAlpha),a1:sample(p.finishColorAlpha,p.finishColorVarianceAlpha)
        };
    });
}
function drawParticles(o){
    const p=o.particles,img=o.particleImage;
    if(!o.emitting||!img?.naturalWidth)return;
    const time=clockTime-o.born;
    if(p.duration>=0&&time>p.duration+p.particleLifespan+p.particleLifespanVariance+.1)return;
    if(p.blendFuncDestination===1)ctx.globalCompositeOperation="lighter";
    const alpha=ctx.globalAlpha;
    o.pool??=seeds(p);
    for(const s of o.pool){
        let t=time-s.birth;
        if(t<0)continue;
        if(p.duration<0)t%=s.life;
        const u=t/s.life;
        if(u>1)continue;
        const opacity=between(s.a0,s.a1,u);
        if(opacity<=0)continue;
        const d=between(s.from,p.finishParticleSize<0?s.from:s.to,u);
        if(d<=0)continue;
        let x,y;
        if(p.emitterType){
            const r=between(s.radius,p.minRadius,u);
            x=-r*Math.cos(s.angle+s.omega*t);y=-r*Math.sin(s.angle+s.omega*t);
        }else{
            x=s.x+t*(s.vx+t*s.ax*.5);y=s.y+t*(s.vy+t*s.ay*.5);
        }
        ctx.globalAlpha=Math.min(1,opacity)*alpha;
        ctx.save();ctx.translate(x,y);ctx.rotate(-between(s.rot0,s.rot1,u));ctx.scale(1,-1);
        ctx.drawImage(img,-d/2,-d/2,d,d);ctx.restore();
    }
}
