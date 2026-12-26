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
function canWarmDecode(img){
    let pixels=img.naturalWidth*img.naturalHeight;
    for(const t of textures.values()){
        if(t.status==="ready"||t.status==="decoding"){
            pixels+=t.image.naturalWidth*t.image.naturalHeight;
        }
    }
    return pixels<=48000000;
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
        // On larger stages, keep downloading compressed images but leave
        // additional decodes to the browser until a sprite needs them.
        if(tex.preload&&!canWarmDecode(img)){tex.status="fetched";return}
        return decodeImage(tex);
    });
}

// Keys here use the database episode numbers, which differ from chapter
// numbers in the selector. Several puzzles share art across stages.
const extraArt={
    "0-1":["e4_s4_det3_5","e4_s4_det3_6"],
    "1-3":["e1_r3_dir3."],
    "1-4":["e1_s1_det2_","e1_s5_det1_"],
    "3-1":["case11.","e3_s3_det1_"],
    "3-2":["e3_s3_det1_"],
    "3-3":["e3_r2_dir2.","e3_r2_obj14.","e3_r2_obj15."],
    "3-4":["e3_r4_dir2.","e3_s3_det1_"],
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
    // Room numbers aren't stage numbers. Load the starting room first,
    // then the details and the other rooms reachable in this stage.
    const rooms=database.exec(
        "SELECT r.isBasic,r.imageName,s.imageName FROM RoomData r "+
        "LEFT JOIN ObjectData o ON o.roomID=r.roomID "+
        "LEFT JOIN ObjectState s ON s.objectID=o.objectID "+
        "WHERE r.episodeNumber=? AND r.stageNumber=? ORDER BY o.visible DESC,s.isBasic DESC",
        [episode,stage])[0]?.values||[];
    const primary=new Set(),secondary=new Set();
    for(const [basic,bg,object] of rooms){
        const group=basic?primary:secondary;
        for(const name of [bg,object]){
            if(name&&Assets.images["obb/"+name])group.add("obb/"+name);
        }
    }
    const level="e"+episode+"_s"+stage, character="e"+(episode||5);
    const details=imagePlan(
        "ui_pause","inv_","cur_","health_bar","ability_","par_cur_","par_useitem",
        "char_"+character,"dia_"+character,"dia_skip","dia_char","dia_talkbox","dia_hero",
        "det_",...(extraArt[episode+"-"+stage]||[]),
        level+"_det",level+"_item","AchievementBg.","sys_","ui_play","main_back");
    return new Set([...imagePlan("loading_"),...primary,...details,...secondary]);
}

let warmQueue=[],warming=0,selectedChapter;
function warmImages(){
    // Only three background requests at once. Demand loads bypass this queue.
    while(warming<3&&warmQueue.length){
        const tex=texture(warmQueue.shift(),true);
        if(tex.status!=="loading")continue;
        warming++;
        tex.loaded.then(()=>{warming--;warmImages()});
    }
}
function prepareScene(next){
    selectedChapter=undefined;
    const layer=next.children[0];
    let names=new Set();
    if(next.$==="GameTitleScene"){
        names=imagePlan("loading_","title_bg","title_play","title_symbol","main_","trophy_",
            "title_info_bg",info.g_System.language===1?"title_info_kor":"title_info_eng","title_info_jap");
    }else if(next.$==="StageSelectScene"){
        names=imagePlan("loading_","main_");
    }else if(next.$==="MainEventScene"&&layer._isPlayGame){
        names=roomPlan(layer._episodeNumber,layer._stageNumber);
    }else if(next.$==="PlayGameScene"){
        names=roomPlan(info.g_RoomInfo.episode,info.g_RoomInfo.stage);
    }
    // Keep incoming sprites and matching preloads, including pending decodes.
    const keep=new Set();
    for(const node of running){
        if(node.tex?.image)keep.add(node.tex.image);
        if(node.particleImage)keep.add(node.particleImage);
    }
    for(const [key,t] of textures){
        if(!names.has(t.name)&&!keep.has(t.image))textures.delete(key);
    }
    warmQueue=[...names];
    warmImages();
}
function prepareChapter(layer){
    if(!layer?._isStageSelectMode||selectedChapter===(layer._selectedSymbol||0))return;
    selectedChapter=layer._selectedSymbol||0;
    const episode=invoke(info,"changeEpisode",selectedChapter);
    const names=episode?imagePlan("event_","e"+episode+"_intro"):roomPlan(0,1);
    warmQueue.unshift(...names);
    warmImages();
}
