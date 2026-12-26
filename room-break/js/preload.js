"use strict";
// Use the same Image for warm-up and drawing. Headers (naturalWidth) alone
// don't guarantee that the browser can present the complete bitmap.
async function decodeImage(tex){
    tex.status="decoding";
    try{
        if(tex.image.decode)await tex.image.decode();
        tex.status="ready";
    }catch{tex.status="error"}
}
function loadImage(tex,url){
    const img=tex.image;
    tex.status="loading";
    tex.loaded=new Promise(resolve=>{
        window.retryTexture(img,()=>resolve(false));
        img.onload=()=>resolve(true);
        img.src=url;
    }).then(ok=>{
        img.onload=img.onerror=null;
        if(!ok){tex.status="error";return}
        return decodeImage(tex);
    });
}

// Decode before starting the original title sequence. Keep these Image
// instances through scene changes, including the return from a stage.
async function prepareMenu(){
    const failedImages=[];
    await roomBreakMenu.prepare(async({key,language,url},blob)=>{
        const source=blob&&URL.createObjectURL(blob);
        const tex=texture(key,language,source);
        tex.menu=true;
        try{await tex.loaded}finally{if(source)URL.revokeObjectURL(source)}
        if(tex.status==="error"){
            loadImage(tex,url);
            await tex.loaded;
            if(tex.status==="error")failedImages.push(tex);
        }
    });
    while(failedImages.length){
        await new Promise(resolve=>{
            retryDownload=resolve;
            imageStatus.querySelector("span").textContent="主页图片下载失败";
            retryButton.hidden=imageStatus.hidden=false;
        });
        await Promise.all(failedImages.splice(0).map(async tex=>{
            loadImage(tex,tex.image.src);
            await tex.loaded;
            if(tex.status==="error")failedImages.push(tex);
        }));
    }
}

// Keys here use the database episode numbers, which differ from chapter
// numbers in the selector. Several puzzles share art across stages.
const extraArt={
    "0-1":["e4_s4_det3_5","e4_s4_det3_6"],
    "1-4":["e1_s1_det2_","e1_s5_det1_"],
    "3-1":["e3_s3_det1_"],
    "3-2":["e3_s3_det1_"],
    "3-3":["e3_r2_dir2.","e3_r2_obj14.","e3_r2_obj15."],
    "3-4":["e3_s3_det1_"],
    "6-3":["e6_s1_det1_"]
};
const artwork=Object.keys(Assets.images).map(key=>[key,key.replace(/^obb\//,"")]);
function imagePlan(...prefixes){
    const lang=["","kor","eng","jap","chi"][info.g_System.language];
    const names=new Set();
    for(const prefix of prefixes){
        for(const [key,name] of artwork){
            if(!name.startsWith(prefix))continue;
            const variant=name.match(/_(kor|eng|jap|chi)\.png$/);
            if(variant&&variant[1]!==lang){
                if(variant[1]!=="eng"||Assets.images[key.replace(/eng\.png$/,lang+".png")])continue;
            }
            names.add(key);
        }
    }
    return names;
}
function roomPlan(episode,stage){
    // Include every room's alternate states and scripted animations, even
    // when the first visit only displays a subset of its objects.
    const rooms=database.exec("SELECT imageName FROM RoomData WHERE episodeNumber=? AND stageNumber=?",
        [episode,stage])[0].values;
    const prefixes=rooms.map(([name])=>name.replace(/bg\d*\.png$/,""));
    const level="e"+episode+"_s"+stage, character="e"+(episode||5);
    if(stage===1)prefixes.push("e"+episode+"_intro");
    if(stage===5)prefixes.push("e"+episode+"_ending");
    const images=imagePlan(...prefixes,level+"_",...(extraArt[episode+"-"+stage]||[]),
        "ui_","inv_","cur_","health_","ability_","par_","case","event_",
        "char_"+character,"dia_"+character,"dia_skip","dia_char","dia_talkbox","dia_hero",
        "det_","ddet_","AchievementBg","sys_","main_back","mes_","get_","clear_",
        "gameover_","res_","think_","goldkey","loading_");
    // Items and object states can also point into another room's artwork.
    const referenced=database.exec(
        "SELECT imageName FROM ItemData WHERE episodeNumber=?1 AND stageNumber=?2 "+
        "UNION SELECT s.imageName FROM RoomData JOIN ObjectData USING(roomID) "+
        "JOIN ObjectState s USING(objectID) WHERE episodeNumber=?1 AND stageNumber=?2",
        [episode,stage])[0]?.values||[];
    for(const [name] of referenced){
        if(Assets.images[name])images.add(name);
        else if(Assets.images["obb/"+name])images.add("obb/"+name);
    }
    return images;
}

// Keep the bytes of the game's bundled audio for reuse. Audio.preload alone
// is only a hint and mobile browsers may postpone downloading until play().
const stageAudio=new Map();
function audioPlan(episode,stage){
    const keys=new Set(Object.keys(Assets.sound).filter(key=>/^snd_[fp]/.test(key)));
    function add(name){
        const key=name?.toLowerCase().replace(/\.(mp3|wav|ogg)$/,"");
        if(Assets.sound[key])keys.add(key);
    }
    if(stage===1&&episode)add("snd_b1");
    if(stage===5)add(["","ep3_3","ep2_3","ep1_1","ep4_2","ep5_3","snd_b1"][episode]);
    // The opening, dialogue and object interactions use separate sound lists.
    const params=[episode,stage];
    const rows=sql=>database.exec(sql,params)[0]?.values||[];
    for(const [name] of rows("SELECT fileName FROM StageTable JOIN SoundData USING(soundID) "+
        "WHERE episodeNumber=? AND stageNumber=?"))add(name);
    for(const [bg,fx] of rows("SELECT DISTINCT bgSound,effectSound FROM scene_master JOIN SceneData USING(sceneID) "+
        "WHERE episodeNumber=? AND stageNumber=?")){add(bg);add(fx)}
    const sounds=new Map(database.exec("SELECT soundID,fileName FROM SoundData")[0].values);
    const events=rows(
        "WITH states AS (SELECT stateID FROM RoomData JOIN ObjectData USING(roomID) "+
        "JOIN ObjectState USING(objectID) WHERE episodeNumber=?1 AND stageNumber=?2), "+
        "actions AS (SELECT * FROM CursorEventTable JOIN states USING(stateID)) "+
        "SELECT eventData FROM EventInfoTable WHERE eventData LIKE '%&snd_%' AND eventID IN ("+
        "SELECT handsID FROM actions UNION SELECT searchID FROM actions UNION SELECT footsID FROM actions "+
        "UNION SELECT eventID FROM ItemCursorEventTable JOIN states USING(stateID) "+
        "UNION SELECT eventID FROM ConditionEventTable WHERE episodeNumber=?1 AND stageNumber=?2 "+
        "UNION SELECT eventID FROM StageTable WHERE episodeNumber=?1 AND stageNumber=?2)");
    for(const [codes] of events){
        for(const match of codes.matchAll(/&snd_(\d+)/g))add(sounds.get(Number(match[1])));
    }
    return keys;
}
async function loadStageSound(key){
    if(stageAudio.has(key)||location.protocol==="file:")return;
    const response=await fetch(Assets.sound[key]);
    if(!response.ok)throw Error(key);
    const blob=await response.blob();
    if(!blob.size)throw Error(key);
    stageAudio.set(key,URL.createObjectURL(blob));
}

let stagePack=null,stageLoading=false,retryDownload=null;
let loadingLayer=null;
const reduceMotion=matchMedia("(prefers-reduced-motion: reduce)");
function paintLoadingFrame(dt){
    // Only the two gears move. The scene and its timers stay paused during downloads.
    if(dt&&reduceMotion.matches)return;
    ctx.save();
    const sx=canvas.width/800,sy=canvas.height/480;
    if(dt){
        const outer=loadingLayer._loadingProc1;
        const inner=loadingLayer._loadingProc2;
        for(const gear of [outer,inner]){
            for(const action of gear.actions)advance(gear,action,dt);
        }
        // Clip on whole backing pixels so repeated paints don't leave a seam.
        const radius=Math.ceil(Math.hypot(outer.dim.width,outer.dim.height)*Math.max(sx,sy)/2)+2;
        ctx.resetTransform();
        ctx.beginPath();
        ctx.rect(Math.round(outer.pos.x*sx)-radius,Math.round((480-outer.pos.y)*sy)-radius,radius*2,radius*2);
        ctx.clip();
    }
    ctx.setTransform(sx,0,0,-sy,0,canvas.height);
    render(loadingLayer);
    ctx.restore();
}
function enterStage(episode,stage,onReady){
    if(stageLoading)return;
    // The selector may play an intro before a room scene even exists.
    // Build the original TIP layer independently, then resume either entry path.
    info.g_System.MainGamePos=0;
    loadingLayer=make("LoadingLayer","Object,String",0,"_stopLoadingAction");
    invoke(loadingLayer,"startLoading");
    paintLoadingFrame(0);
    imageStatus.hidden=true;
    const images=roomPlan(episode,stage);
    for(const [key,t] of textures)if(!t.menu&&!images.has(t.name))textures.delete(key);
    const jobs=[];
    for(const key of images)jobs.push(async()=>{
        const t=texture(key);
        if(t.status==="error")loadImage(t,t.image.src);
        await t.loaded;
        if(t.status!=="ready")throw Error(key);
    });
    for(const key of audioPlan(episode,stage))jobs.push(()=>loadStageSound(key));

    stageLoading=true;
    window.stageProgress.load(jobs).then(()=>{
        stagePack={episode,stage,reveal:true,loadingLayer};
        stageLoading=false;
        loadingLayer=null;
        onReady();
        paint();
    }).catch(report);
}

function prepareScene(next){
    if(next.$==="StageSelectScene"||next.$==="GameTitleScene")stagePack=null;
    if(stagePack){
        // Keep the same cache through the intro, gameplay, retry and ending.
        if(next.$==="PlayGameScene"){
            // Transfer the layer created above instead of advancing the TIP twice.
            // A cached restart without a pending layer runs the normal first batch.
            if(stagePack.loadingLayer){
                info.g_System.MainGamePos=0;
                next._loadingLayer=stagePack.loadingLayer;
                stagePack.loadingLayer=null;
                next._loadingLayer._target=next;
                attach(next,next._loadingLayer,8);
                next._loadingStep=1;
            }
            for(let i=0;i<5&&next.tasks.has("_loadData");i++)invoke(next,"_loadData",0);
            remove(next,next._loadingLayer,true);
        }
        return;
    }
    // Drop the previous stage while preserving the complete menu.
    const keep=new Set();
    for(const node of running){
        if(node.tex?.image)keep.add(node.tex.image);
        if(node.particleImage)keep.add(node.particleImage);
    }
    for(const [key,t] of textures){
        if(!t.menu&&!keep.has(t.image))textures.delete(key);
    }
}
