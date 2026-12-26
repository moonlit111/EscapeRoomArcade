"use strict";
const message=document.getElementById("message");
let ready=false,failed=false,activePointer=null;
const imageStatus=document.getElementById("image-status");
const retryButton=imageStatus.querySelector("button");
let waitingSince;
function updateImageStatus(){
    if(!waitingForImages){
        waitingSince=undefined;
        if(!imageStatus.hidden)imageStatus.hidden=true;
        return;
    }
    waitingSince??=performance.now();
    const error=unavailable.size>0;
    if(!error&&(!hasPainted||performance.now()-waitingSince<250))return;
    if(imageStatus.hidden||retryButton.hidden===error){
        imageStatus.querySelector("span").textContent=error?"画面加载失败":"正在加载画面…";
        retryButton.hidden=!error;
        imageStatus.hidden=false;
    }
}
retryButton.addEventListener("click",()=>{
    if(retryDownload){
        const retry=retryDownload;
        retryDownload=null;
        imageStatus.hidden=true;
        retry();
        return;
    }
    for(const tex of unavailable)loadImage(tex,tex.image.src);
    imageStatus.hidden=true;
    paint();
});
function updateOrientationTip(){
    const language=info.g_System.language;
    const labels=["","가로 모드로 플레이하세요","Rotate for a larger view","横向きにすると大きく表示できます","横屏游玩，画面更大"];
    document.getElementById("rotate-tip").textContent=labels[language]||labels[4];
    document.documentElement.lang=["","ko","en","ja","zh-CN"][language]||"zh-CN";
}
function refreshWebTitle(layer){
    const entry=i=>call(layer,"GameTitleLayer","TITLE_MENU","I",i);
    // The logo contains both the title and the tagline. Resolve it again
    // after a language change while keeping the symbol's current transform.
    entry(0).tex=texture("title_symbol.png");
    entry(3).visible=entry(41).visible=0;
    updateOrientationTip();
}
function report(err){
    failed=true;
    document.documentElement.classList.remove("stage-loading");
    message.hidden=false;
    message.textContent="载入失败 · "+err.message+"。按 H 返回标题。";
    console.error(err.stack||err);
}
function route(){
    const match=location.hash.match(/^#([0-6])-([1-5])$/);
    if(match&&(match[1]!=="0"||match[2]==="1")){
        const ep=invoke(info,"changeEpisode",Number(match[1]));
        replaceScene(make("PlayGameScene","I,I",ep,Number(match[2])));
    }else replaceScene(make("GameTitleScene"));
}
function input(event,phase){
    if(!ready||failed)return;
    const r=canvas.getBoundingClientRect();
    const x=(event.clientX-r.left)*800/r.width,y=(event.clientY-r.top)*480/r.height;
    try{dispatch(phase,x,y);paint()}catch(e){report(e)}
}
canvas.addEventListener("pointerdown",e=>{
    if(!ready||failed||stageLoading||waitingForImages||emptyScene||activePointer!==null||e.button!==0)return;
    activePointer=e.pointerId;canvas.setPointerCapture(activePointer);
    sound.active=true;sound.sync();input(e,"Began");
});
canvas.addEventListener("pointermove",e=>{if(e.pointerId===activePointer)input(e,"Moved")});
for(const event of ["pointerup","pointercancel","lostpointercapture"])canvas.addEventListener(event,e=>{
    if(e.pointerId!==activePointer)return;
    activePointer=null;input(e,event==="pointerup"?"Ended":"Cancelled");
});
canvas.oncontextmenu=e=>e.preventDefault();
canvas.addEventListener("wheel",e=>{
    const layer=listeners[0];
    if(!ready||failed||stageLoading||waitingForImages||emptyScene||activePointer!==null||e.ctrlKey||e.metaKey||!e.deltaY||
       layer?.$!=="TrophyLayer"||!layer._trophyBar)return;
    const last=layer._TrophyList.at(-1);
    if(!last)return;
    e.preventDefault();
    const unit=e.deltaMode===1?36:e.deltaMode===2?340:480/canvas.getBoundingClientRect().height;
    // Use the drag handler's content and scrollbar, without inertial overshoot.
    const offset=Math.min(last.dim.height/2,Math.max(-3190,last.pos.y+unit*e.deltaY));
    layer.tasks.delete("_moveRoomSliding");
    layer.tasks.delete("_moveRoomInitPosition");
    direct(layer,"TrophyLayer","_moveInfoPosition","CGPoint",point(0,offset-last.pos.y));
    paint();
},{passive:false});
document.addEventListener("visibilitychange",()=>{sound.sync();if(document.hidden)for(const e of sound.playing)e.pause()});
window.addEventListener("hashchange",()=>location.reload());
window.addEventListener("keydown",e=>{
    if(e.ctrlKey||e.altKey||e.metaKey||e.repeat)return;
    if(e.key.toLowerCase()==="h"){if(location.hash)location.hash="";else location.reload()}
    if(e.key.toLowerCase()==="f")document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.();
});
let last;
function loop(time){
    try{
        const dt=Math.max(.001,Math.min(.075,((time-last)||16.7)/1000));last=time;
        if(!document.hidden){
            if(stageLoading)paintLoadingFrame(dt);
            else{
                if(!waitingForImages)step(dt);
                paint();
            }
        }
        if(!failed)requestAnimationFrame(loop);
    }catch(e){report(e)}
}
window.loadingTitleArt=true;
Promise.all([initSqlJs(),document.fonts.load("18px Droid").catch(()=>{}),prepareMenu(),window.titleArtReady]).then(([SQL])=>{
    window.loadingTitleArt=false;
    setup(SQL);updateOrientationTip();route();message.hidden=true;ready=true;requestAnimationFrame(loop);
}).catch(report);

