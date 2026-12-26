"use strict";
const canvas=document.querySelector("canvas"), ctx=canvas.getContext("2d",{alpha:false});
const point=(x=0,y=0)=>({x,y}),size=(width=0,height=0)=>({width,height});
const textures=new Map(), listeners=[], running=new Set();
let order=0, inputOrder=0;
const aliases=new Map(Object.keys(Assets.images).map(k=>[k.toLowerCase(),k]));
function texture(name,language=info?.g_System?.language,source){
    if(name?.image||name?.size)return name;
    name=String(name);
    let key=aliases.get(name.toLowerCase())||aliases.get(name.replace(/^obb\//,"").toLowerCase())||aliases.get("obb/"+name.toLowerCase());
    if(!key){
        const en=name.replace(/_(chi|kor|jap)\./i,"_eng.");
        key=aliases.get(en.toLowerCase())||aliases.get(en.replace(/^obb\//,"").toLowerCase())||aliases.get("obb/"+en.toLowerCase());
    }
    if(!key){warn("Image "+name);return {name,size:size()}}
    // Chinese art is independent of the original texture and can be supersampled.
    const zh=language===4&&
        (Zh.images[key]||Zh.images[key.replace(/_eng\.png$/,"_chi.png")]);
    const id=zh?"zh:"+key:key;
    if(!textures.has(id)){
        const [src,width,height]=Assets.images[key],image=new Image();
        const path=zh||src, hd=HighRes[path];
        const density=hd?.startsWith("clear/")?6:hd?4:1;
        const tex={name:key,size:size(width,height),image,localized:!!zh,density};
        textures.set(id,tex);
        loadImage(tex,source||(hd?"assets/hd/"+hd+".webp":path));
    }
    return textures.get(id);
}
function initNode(o,type){
    const layer=["CCLayer","CCScene","CCColorLayer"].includes(type);
    const center=layer||type==="CCSprite"||type==="CCLabel";
    Object.assign(o,{type,children:[],parent:0,pos:point(),anchor:center?point(.5,.5):point(),
        dim:layer?size(800,480):size(),layer,sx:1,sy:1,angle:0,alpha:255,visible:1,z:0,tag:-1,
        tasks:new Map(),actions:new Set(),touch:0,paused:false,entered:false});
    return o;
}
function sprite(tex,rect){
    const o=initNode(alloc("CCSprite"),"CCSprite");
    o.tex=tex;o.rect=rect;o.dim=rect?rect.size:tex.size;return o;
}
function unregister(o){
    const i=listeners.indexOf(o);if(i>=0)listeners.splice(i,1);
}
function listen(o,priority=0){
    unregister(o);o.priority=priority;o.inputOrder=++inputOrder;
    listeners.push(o);listeners.sort((a,b)=>a.priority-b.priority||b.inputOrder-a.inputOrder);
}
function register(o){
    const fn=resolve(o.$,"registerWithTouchDispatcher","");
    if(fn)fn(o);else listen(o);
}
function enter(o){
    if(o.entered)return;
    o.entered=true;running.add(o);
    if(o.touch)register(o);
    for(const v of o.children)enter(v);
}
function leave(o,clean){
    if(!o?.children)return;
    running.delete(o);unregister(o);o.entered=false;
    if(clean){o.actions.clear();o.tasks.clear()}
    for(const v of o.children)leave(v,clean);
}
function remove(parent,o,clean){
    const idx=parent.children.indexOf(o);
    if(idx<0)return;
    leave(o,clean);
    parent.children.splice(idx,1);
    o.parent=o.parent_=0;
}
function attach(parent,o,z=0){
    if(!o)return;
    if(o.parent)remove(o.parent,o,false);
    o.parent=o.parent_=parent;o.z=z;o.order=++order;
    parent.children.push(o);parent.children.sort(compare);
    if(parent.entered)enter(o);
    return parent;
}
const compare=(a,b)=>a.z-b.z||a.order-b.order;
function replaceScene(next){
    if(next.$==="PlayGameScene"){
        const {episode,stage}=info.g_RoomInfo;
        if(stagePack?.episode!==episode||stagePack.stage!==stage){
            enterStage(episode,stage,()=>replaceScene(next));
            return;
        }
    }
    if((next.$==="StageSelectScene"||next.$==="GameTitleScene")&&/^#[0-6]-[1-5]$/.test(location.hash)){
        // Keep the current scene alive. A hashchange here would reload the page.
        history.replaceState(history.state,"",location.href.split("#")[0]);
    }
    if(scene)leave(scene,true);
    scene=next;enter(scene);
    prepareScene(next);
}
function dispatch(phase,x,y){
    if(stageLoading)return;
    const event={x,y};
    for(const o of [...listeners]){
        if(!o.entered||!listeners.includes(o))continue;
        if(invoke(o,"ccTouches"+phase,event))break;
    }
}
function step(dt){
    if(stageLoading)return;
    clockTime+=dt;
    const nodes=[...running].filter(o=>!o.paused&&(o.actions.size||o.tasks.size));
    for(const o of nodes){
        if(!o.entered||o.paused)continue;
        for(const a of [...o.actions]){
            if(o.actions.has(a)&&advance(o,a,dt)>=0)o.actions.delete(a);
        }
    }
    for(const o of nodes){
        if(!o.entered||o.paused)continue;
        for(const [name,t] of [...o.tasks]){
            if(!o.tasks.has(name))continue;
            t.elapsed+=dt;
            if(t.elapsed+1e-8>=t.interval){
                const elapsed=t.elapsed;t.elapsed=0;
                // A scheduled selector receives float seconds. The gear puzzle
                // also has a same-name int overload for a single roller index.
                const update=resolve(o.$,name,"F");
                if(update)update(o,elapsed);
                else invoke(o,name,elapsed);
            }
        }
    }
    if(dirty){dirty=false;save()}
}
function action(kind,args){
    const [x,y]=args;
    if(kind==="CCSequence"||kind==="CCSpawn")args=[x,...y].filter(Boolean);
    return {kind,args};
}
function start(a){return {a,time:0,i:0}}
function ease(kind,t,p){
    if(kind==="CCEaseIn")return Math.pow(t,p);
    if(kind==="CCEaseOut")return Math.pow(t,1/p);
    return t<.5?.5*Math.pow(2*t,p):1-.5*Math.pow(2-2*t,p);
}
function lengthOf(a){
    const [x,y]=a.args;
    switch(a.kind){
    case "CCAnimate":return x.frames.length*x.interval;
    case "CCCallFunc":case "CCCallFuncND":return 0;
    case "CCSequence":return a.args.reduce((sum,v)=>sum+lengthOf(v),0);
    case "CCSpawn":return Math.max(...a.args.map(lengthOf));
    case "CCRepeatForever":return Infinity;
    case "CCRepeat":return y*lengthOf(x);
    case "CCReverseTime":case "CCEaseIn":case "CCEaseOut":case "CCEaseInOut":return lengthOf(x);
    default:return x;
    }
}
function tween(o,q,a,t){
    const [x,y]=a.args;
    const mix=(u,v)=>u+(v-u)*t;
    q.from??={...o.pos,sx:o.sx,sy:o.sy,angle:o.angle,alpha:o.alpha,tex:o.tex,rect:o.rect};
    const b=q.from;
    switch(a.kind){
    case "CCDelayTime":break;
    case "CCSpawn":{
        const time=t*lengthOf(a);
        q.parallel??=a.args.map(()=>({from:b}));
        a.args.forEach((act,i)=>tween(o,q.parallel[i],act,Math.min(1,time/(lengthOf(act)||1e-8))));
        break;
    }
    case "CCSequence":{
        const time=t*lengthOf(a);
        q.timeline??=a.args.map(()=>({}));
        let start=0;
        a.args.forEach((act,i)=>{
            const len=lengthOf(act);
            if(time>=start)tween(o,q.timeline[i],act,len?Math.min(1,(time-start)/len):1);
            start+=len;
        });
        break;
    }
    case "CCCallFunc":if(t===1&&!q.called){q.called=true;invoke(x,y)}break;
    case "CCReverseTime":tween(o,q,x,1-t);break;
    case "CCEaseIn":case "CCEaseOut":case "CCEaseInOut":tween(o,q,x,ease(a.kind,t,y));break;
    case "CCMoveTo":o.pos.x=mix(b.x,y.x);o.pos.y=mix(b.y,y.y);break;
    case "CCScaleTo":o.sx=mix(b.sx,y);o.sy=mix(b.sy,y);break;
    case "CCRotateTo":{
        let diff=y-b.angle%360;
        if(diff>180)diff-=360;if(diff< -180)diff+=360;
        o.angle=b.angle%360+diff*t;break;
    }
    case "CCFadeTo":o.alpha=mix(b.alpha,y);break;
    case "CCFadeIn":o.alpha=255*t;break;
    case "CCFadeOut":o.alpha=255*(1-t);break;
    case "CCAnimate":{
        const f=x.frames[Math.min(x.frames.length-1,Math.floor(t*x.frames.length))];
        if(f){o.rect=f.rect;o.tex=f.tex;o.dim=f.rect.size}
        if(y&&t===1){o.tex=b.tex;o.rect=b.rect;o.dim=b.rect?.size||b.tex?.size||size()}
        break;
    }
    default:warn("Tween "+a.kind);
    }
}
// Return unused time to the parent sequence. Negative means still playing.
function advance(o,q,dt){
    const a=q.a, [x,y,z]=a.args;
    switch(a.kind){
    case "CCCallFunc":invoke(x,y);return dt;
    case "CCCallFuncND":invoke(x,y,o,z);return dt;
    case "CCSequence":
        while(q.i<a.args.length){
            q.child??=start(a.args[q.i]);
            dt=advance(o,q.child,dt);if(dt<0)return -1;
            q.child=null;q.i++;
        }
        return dt;
    case "CCSpawn":{
        q.parts??=a.args.map(start);
        let result=dt;
        for(const it of q.parts){
            if(it.done)continue;
            const left=advance(o,it,dt);
            it.done=left>=0;result=Math.min(result,left);
        }
        return result;
    }
    case "CCRepeat":case "CCRepeatForever":
        for(let i=0;i<100;i++){
            q.child??=start(x);
            dt=advance(o,q.child,dt);if(dt<0)return -1;
            q.child=null;q.i++;
            if(a.kind==="CCRepeat"&&q.i>=y)return dt;
            if(dt<.000001)return -1;
        }
        return -1;
    default:{
        const duration=lengthOf(a);
        q.time+=dt;
        const done=q.time+1e-7>=duration;
        tween(o,q,a,done?1:q.time/duration);
        return done?Math.max(0,q.time-duration):-1;
    }
    }
}
function font(o){return o.fontSize+'px Droid, "Microsoft YaHei", "Noto Sans CJK SC", sans-serif'}
function setLabel(o,str){
    o.text=String(str?.value??str??"");
    if(info?.g_System?.language===4)
        o.text=o.text.replace(/^(\d+) goals \(total 30\)\((\d+)points\)$/,"已达成 $1 / 30　共 $2 分");
    ctx.font=font(o);
    const max=o.box?.width||Infinity;
    o.lines=[];
    for(const para of o.text.split(/\r?\n/)){
        let line="";
        for(const ch of para){
            if(line&&ctx.measureText(line+ch).width>max){o.lines.push(line);line=""}
            line+=ch;
        }
        o.lines.push(line);
    }
    o.dim=size(o.box?.width||Math.ceil(Math.max(0,...o.lines.map(l=>ctx.measureText(l).width))),
        o.box?.height||Math.ceil(o.fontSize*1.22*o.lines.length));
    o.tex={size:o.dim};
}
function cocos(o,c,n,s,a){
    const [x,y,z,w,v]=a;
    switch(n){
    case "glColor4f":case "glColor4x":ctx.strokeStyle="rgb("+[x,y,z].map(i=>Math.min(255,i*(n==="glColor4x"?255/65536:255))).join(",")+")";return;
    case "glLineWidth":ctx.lineWidth=x;return;
    case "ccDrawCircle":ctx.beginPath();ctx.arc(y.x,y.y,Math.max(0,z),0,2*Math.PI);ctx.stroke();return;
    case "ccDrawLine":ctx.beginPath();ctx.moveTo(y.x,y.y);ctx.lineTo(z.x,z.y);ctx.stroke();return;
    case "make":if(c==="CGRect")return {origin:point(x,y),size:size(z,w)};
    case "zero":return c==="CGSize"?size(x,y):point(x,y);
    case "ccp":return point(x,y);
    case "ccpAdd":return point(x.x+y.x,x.y+y.y);
    case "ccpDistance":return Math.hypot(x.x-y.x,x.y-y.y);
    case "ccc3":case "ccc4":return {r:x,g:y,b:z,a:w};
    case "convertToGL":return point(x.x,480-x.y);
    case "winSize":return size(800,480);
    case "sharedDispatcher":case "sharedDirector":case "sharedTextureCache":return {};
    case "replaceScene":return replaceScene(x);
    case "getSendCleanupToScene":return 1;
    case "addDelegate":return listen(x,y);
    case "removeDelegate":return unregister(x);
    case "removeAllDelegates":listeners.length=0;return;
    case "setIsTouchEnabled":if(o.touch!==x){o.touch=x;if(o.entered){if(x)register(o);else unregister(o)}}return;
    case "node":{
        const node=initNode(alloc(c),c);
        if(c==="CCColorLayer"){node.color=x;node.alpha=x.a;node.dim=size(y??800,z??480)}
        return node;
    }
    case "sprite":return sprite(texture(x),s.endsWith("CGRect")?y:null);
    case "spriteSheet":{const sheet=initNode(alloc(c),c);sheet.tex=texture(x);return sheet}
    case "frame":return {tex:x,rect:y,offset:z};
    case "makeLabel":{
        const label=initNode(alloc(c),c);
        label.box=v?y:null;label.align=v?z:"center";label.fontSize=v||z;
        setLabel(label,x);return label;
    }
    case "setString":return setLabel(o,x);
    case "getTexture":return o.tex;
    case "getPosition":return {...o.pos};
    case "getPositionRef":return o.pos;
    case "getAnchorPoint":return {...o.anchor};
    case "getContentSizeRef":return o.dim;
    case "getContentSize":return {...(o.dim||o.size)};
    case "getWidth":return o.size.width;
    case "getTag":return o.tag;
    case "getParent":return o.parent;
    case "getRotation":return o.angle;
    case "getVisible":return o.visible;
    case "getScale":case "getScaleX":return o.sx;
    case "getScaleY":return o.sy;
    case "getOpacity":return o.alpha|0;
    case "setColor":o.color=x;return;
    case "setRotation":o.angle=x;return;
    case "setScale":o.sx=o.sy=x;return;
    case "setScaleX":o.sx=x;return;
    case "setScaleY":o.sy=x;return;
    case "setVisible":o.visible=x;return;
    case "setAnchorPoint":o.anchor={...x};return;
    case "setOpacity":o.alpha=x;return;
    case "setFlipX":o.flip=x;return;
    case "setPosition":Object.assign(o.pos,y===undefined?x:point(x,y));return;
    case "addChild":return attach(o,x,y);
    case "removeChild":return remove(o,x,y);
    case "removeAllChildren":for(const child of [...o.children])remove(o,child,x);return;
    case "reorderChild":x.z=y;x.order=++order;o.children.sort(compare);return;
    case "cleanup":if(o?.actions){o.actions.clear();o.tasks.clear()}return;
    case "schedule":if(x!=="gameExit"&&x!=="NetWorking")o.tasks.set(x,{elapsed:0,interval:y||0});return;
    case "unschedule":o.tasks.delete(x);return;
    case "unscheduleAllSelectors":o.tasks.clear();return;
    case "pauseSchedulerAndActions":o.paused=true;return;
    case "resumeSchedulerAndActions":o.paused=false;return;
    case "stopAllActions":o.actions.clear();return;
    case "runAction":if(x)o.actions.add(start(x));return x;
    case "action":case "actions":return action(c,a);
    case "copy":return o;
    case "animation":return {interval:y,frames:[...z]};
    case "getAnimation":return o.args[0];
    case "frames":return o.frames;
    case "particleWithFile":return particle(x);
    case "stopSystem":o.emitting=false;return;
    case "resetSystem":o.emitting=true;o.born=clockTime;return;
    case "_Clear":return;
    }
    warn("API "+c+"."+n+"("+s+")");return 0;
}
function color(c){return c?'rgb('+c.r+','+c.g+','+c.b+')':'white'}
function render(o){
    if(!o.visible||o.sx===0||o.sy===0)return;
    ctx.save();
    const {width:w,height:h}=o.dim, ax=o.anchor.x*w,ay=o.anchor.y*h;
    ctx.translate(o.pos.x+(o.layer?ax:0),o.pos.y+(o.layer?ay:0));
    if(o.angle)ctx.rotate(-o.angle*Math.PI/180);
    ctx.scale(o.sx,o.sy);
    ctx.translate(-ax,-ay);
    for(const child of o.children)if(child.z<0)render(child);
    if(o.alpha>0){
        ctx.save();ctx.globalAlpha=Math.min(1,o.alpha/255);
        if(o.type==="CCColorLayer"){ctx.fillStyle=color(o.color);ctx.fillRect(0,0,w,h)}
        if(o.type==="CCSprite"&&o.tex?.image?.naturalWidth){
            ctx.translate(o.flip?w:0,h);ctx.scale(o.flip?-1:1,-1);
            const src=o.rect?.origin||point();
            if(o.color&&o.color.r!==255)ctx.filter="brightness("+(o.color.r/255)+")";
            const img=o.tex.image;
            const rx=img.naturalWidth/o.tex.size.width,ry=img.naturalHeight/o.tex.size.height;
            ctx.drawImage(img,src.x*rx,src.y*ry,w*rx,h*ry,0,0,w,h);
        }
        if(o.type==="CCLabel"){
            ctx.translate(0,h);ctx.scale(1,-1);
            ctx.font=font(o);ctx.fillStyle=color(o.color);ctx.textBaseline="middle";
            ctx.textAlign=o.align;
            o.lines.forEach((line,i)=>ctx.fillText(line,o.align==="center"?w/2:0,
                (o.box?0:(h-o.lines.length*o.fontSize*1.22)/2)+(i+.5)*o.fontSize*1.22));
        }
        if(o.particles)drawParticles(o);
        const draw=resolve(o.$,"draw","GL10");
        if(draw)draw(o,ctx);
        ctx.restore();
    }
    for(const child of o.children)if(child.z>=0)render(child);
    ctx.restore();
}
let hasPainted=false,waitingForImages=false,emptyScene=true;
const unavailable=new Set();
function inspectFrame(o){
    if(!o.visible||o.sx===0||o.sy===0)return;
    if(o.alpha>0){
        if(o.type==="CCSprite"&&o.tex?.image){
            emptyScene=false;
            if(o.tex.status!=="ready"){
                waitingForImages=true;
                if(o.tex.status==="error")unavailable.add(o.tex);
            }
        }else if(o.type==="CCLabel"&&o.text)emptyScene=false;
    }
    for(const child of o.children)inspectFrame(child);
}
function paint(){
    if(stageLoading)return;
    // Never clear the last good frame until the replacement can be drawn.
    // Empty scenes still need their scheduled setup steps to run.
    emptyScene=true;
    waitingForImages=false;
    unavailable.clear();
    inspectFrame(scene);
    updateImageStatus();
    if(emptyScene||waitingForImages)return;
    ctx.setTransform(canvas.width/800,0,0,-canvas.height/480,0,canvas.height);
    ctx.fillStyle="#080707";ctx.fillRect(0,0,800,480);render(scene);
    window.showTranslator(scene.$==="GameTitleScene"&&listeners[0]?.$==="GameTitleLayer");
    hasPainted=true;
    if(stagePack?.reveal){
        stagePack.reveal=false;
        window.stageProgress.finish();
    }
}

