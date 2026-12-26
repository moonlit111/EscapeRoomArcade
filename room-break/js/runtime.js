"use strict";
// Bind generated calls by their Java overloads. A Dalvik null reference is 0.
const parents={CCScene:"CCNode",CCLayer:"CCNode", CCColorLayer:"CCLayer",CCLabel:"CCSprite",CCSpriteSheet:"CCNode"};
const statics={Byte:{TYPE:"B"},Integer:{TYPE:"I"},CCLabel$TextAlignment:{LEFT:"left",CENTER:"center"},Main:{instance:{}}};
const methods=Object.create(null), missing=new Set();
let info, data, database, chinese, scene, clockTime=0;
function warn(s){if(!missing.has(s)){missing.add(s);console.warn(s)}}
function bind(c,n,s,f){
    const table=methods[c]??=new Map();
    table.set(n+"("+s+")",f);
}
function resolve(c,n,s){
    for(let k=c;k;k=parents[k]){
        const f=methods[k]?.get(n+"("+s+")");
        if(f) return f;
    }
}
function alloc(c){
    if(c==="ArrayList") return [];
    if(c==="HashMap") return new Map();
    return {$:c};
}
function make(c,s="",...args){
    const obj=alloc(c);
    direct(obj,c,"<init>",s,...args);
    return obj;
}
function direct(o,c,n,s,...a){
    const f=methods[c]?.get(n+"("+s+")");
    if(f) return f(o,...a)??0;
    return bridge(o,c,n,s,a)??0;
}
function call(o,c,n,s,...a){
    const f=resolve(o?.$||c,n,s);
    if(f) return (o?f(o,...a):f(...a))??0;
    return bridge(o,c,n,s,a)??0;
}
function invoke(o,n,...args){
    if(!o||!n)return 0;
    const prefix=n+"(";
    for(let k=o.$;k;k=parents[k]){
        if(!methods[k])continue;
        for(const [key,f] of methods[k]){
            if(key.startsWith(prefix)&&f.length===args.length+1)return f(o,...args)??0;
        }
    }
    if(!["gameExit","NetWorking","ccTouchesCancelled","ccTouchesMoved","ccTouchesBegan","ccTouchesEnded"].includes(n))
        warn("Callback "+o.$+"."+n+"/"+args.length);
    return 0;
}
const bytes64=s=>Uint8Array.from(atob(s),x=>x.charCodeAt(0));
const saveKey="RoomBreak.1.0.8.v1", storeTables=["GameInfoData","StageTable","EpisodeData","AchieveData","ItemData","CrystalTable"];
function save(){
    try{
        const saved={};
        for(const t of storeTables){
            let cols=t==="ItemData"?"rowid,isGeted":"rowid,*";
            saved[t]=database.exec("SELECT "+cols+" FROM "+t)[0]?.values||[];
        }
        localStorage.setItem(saveKey,JSON.stringify(saved));
    }catch(e){warn("Save "+e.message)}
}
function load(SQL){
    database=new SQL.Database(bytes64(Assets.room));
    chinese=new SQL.Database(bytes64(Assets.china));
    try{
        const saved=JSON.parse(localStorage.getItem(saveKey));
        if(!saved)return;
        database.run("BEGIN");
        for(const t of storeTables){
            const keys=t==="ItemData"?["isGeted"]:database.exec("SELECT * FROM "+t+" LIMIT 1")[0].columns;
            const update=database.prepare('UPDATE '+t+' SET '+keys.map(k=>'"'+k+'"=?').join(',')+' WHERE rowid=?');
            for(const [id,...values] of saved[t]||[])update.run([...values,id]);
            update.free();
        }
        database.run("COMMIT");
    }catch(e){try{database.run("ROLLBACK")}catch{}warn("Load "+e.message)}
}
let dirty=false;
function query(db,sql){
    const stmt=db.prepare(sql);
    const cols=stmt.getColumnNames().map(x=>x.toLowerCase()), rows=[];
    try{while(stmt.step())rows.push(stmt.get())}finally{stmt.free()}
    return {cols,rows,at:-1};
}
function multi(dims,i=0){return Array.from({length:dims[i]},()=>i===dims.length-1?0:multi(dims,i+1))}
function bridge(o,c,n,s,a){
    const [x,y,z,w]=a;
    if(n==="<init>"){
        if(c==="ArrayList"&&Array.isArray(x))o.push(...x);
        if(c==="StringBuilder"||c==="StringBuffer")o.value=s==="String"?String(x):"";
        if(c==="String")o.value=new TextDecoder().decode(Uint8Array.from(x));
        if(["CCScene","CCNode","CCSprite","CCLayer"].includes(c))initNode(o,c);
        return;
    }
    if(c==="String"||c==="StringBuffer"||c==="StringBuilder"){
        const str=o?.value??String(o);
        switch(n){
        case "append":o.value+=String(x);return o;
        case "setLength":o.value=str.slice(0,x);return;
        case "equals":return +(str===(x?.value??x));
        case "equalsIgnoreCase":return +(str.toLowerCase()===String(x).toLowerCase());
        case "charAt":return str.charCodeAt(x);
        case "indexOf":return str.indexOf(x);
        case "lastIndexOf":return str.lastIndexOf(x);
        case "toCharArray":return str.split('').map(ch=>ch.charCodeAt(0));
        case "replace":if(c==="String")return str.replaceAll(x,y);
            o.value=str.slice(0,x)+z+str.slice(y);return o;
        case "length":return str.length;
        case "substring":case "subSequence":return str.substring(x,y);
        case "toString":return str;
        case "format":return x;
        case "valueOf":return String(x?.value??x);
        }
    }
    if(n==="getClass")return o.$;
    if(n==="getSimpleName")return o;
    if(n==="getMethod")return {method:x};
    if(n==="invoke")return invoke(x,o.method,...(y||[]));
    if(n==="equals")return +(o===x);
    if(n==="toString")return String(o?.value??o);
    if(n==="newInstance")return multi(y);
    if(n==="valueOf"||n==="parseFloat")return Number(x);
    if(n==="parseInt")return parseInt(x,10)||0;
    if(n==="intValue"||n==="byteValue"||n==="floatValue"||n==="booleanValue")return Number(o);
    if(c==="Runtime"||c==="Debug")return 0;
    if(c==="Math")return Math[n](...a);
    if(n==="currentTimeMillis")return Math.round(clockTime*1000)+1700000000000;
    if(c==="ArrayList"){
        switch(n){
        case "add":if(a.length===1)o.push(x);else o.splice(x,0,y);return 1;
        case "get":return o[x];
        case "set":{const old=o[x];o[x]=y;return old}
        case "indexOf":return o.indexOf(x);
        case "size":return o.length;
        case "clear":o.length=0;return;
        case "remove":if(s==="I")return o.splice(x,1)[0];
            if(o.indexOf(x)<0)return 0;o.splice(o.indexOf(x),1);return 1;
        case "removeAll":for(const v of [...x])if(o.includes(v))o.splice(o.indexOf(v),1);return 1;
        }
    }
    if(c==="HashMap"){
        switch(n){
        case "size":return o.size;
        case "put":{const old=o.get(x);o.set(x,y);return old}
        case "get":return o.get(x);
        case "containsKey":return +o.has(x);
        case "remove":{const old=o.get(x);o.delete(x);return old}
        case "clear":return o.clear();
        case "entrySet":return [...o];
        case "values":return [...o.values()];
        }
    }
    switch(n){
    case "iterator":return {i:0,list:o};
    case "hasNext":return +(o.i<o.list.length);
    case "next":return o.list[o.i++];
    case "getKey":return o[0];
    case "getValue":return o[1];
    case "openDatabase":return x.includes("ChiDB")?chinese:database;
    case "getVersion":return 1;
    case "rawQuery":return query(o,x);
    case "execSQL":o.run(x);dirty=true;return;
    case "put":o[x]=y;return;
    case "update":{
        const keys=Object.keys(y).filter(k=>k!=="$");
        o.run("UPDATE "+x+" SET "+keys.map(k=>k+"=?").join(",")+" WHERE "+z,[...keys.map(k=>y[k]),...(w||[])]);
        dirty=true;return o.getRowsModified();
    }
    case "getColumnIndex":return o.cols.indexOf(x.toLowerCase());
    case "getInt":return parseInt(o.rows[o.at][x],10)||0;
    case "getString":if(c==="Cursor")return o.rows[o.at][x]==null?0:String(o.rows[o.at][x]);
        return o.text;
    case "moveToNext":return +(++o.at<o.rows.length);
    case "getAssets":case "getCon":case "getRes":case "obtainMessage":return {};
    case "getInputStream":return "obb/"+x.split("/").pop();
    case "decodeStream":return x;
    case "open":return new TextEncoder().encode((info?.g_System?.language===4&&Zh.texts[x])||Assets.texts[x]||"");
    case "available":return o.length;
    case "read":for(let i=0;i<o.length;i++)x[i]=o[i];return o.length;
    case "getX":return o.x;
    case "getY":return o.y;
    case "setLocation":o.x=x;o.y=y;return;
    case "sharedAudio":case "sharedSound":return sound;
    case "playSoundWithFile":return sound.effect(x);
    case "playAudioWithFileName":return sound.music(x);
    case "playAudio":return sound.music(data.defSound);
    case "resumeAudio":if(sound.bg)sound.resume();else sound.music(data.defSound);return;
    case "pause":case "stopAudio":sound.pause();return;
    case "unLoadAll":if(c==="AudioPlayer")sound.stop();return;
    case "playVibrator":if(info?.g_System.isOnVibrator&&navigator.vibrate)navigator.vibrate(70);return;
    case "createAudioWithFileName":case "close":case "setVersion":case "releaseMemory":
    case "_createBanner":case "_setTitleBanner":case "_linkBanner":
    case "Gameday_Space":case "facebook":case "startActivity":
    case "i":case "gc":case "sendMessage":case "onResume":case "purgeCachedData":
    case "removeAllTextures":case "removeAllBitmap":case "printStackTrace":return 0;
    }
    return cocos(o,c,n,s,a);
}
const sound={
    active:false,bg:null,track:"",enabled:false,playing:new Set(),
    path(name){
        const key=String(name).toLowerCase().replace(/\.(mp3|ogg|wav)$/,"");
        return stageAudio.get(key)||Assets.sound[key];
    },
    effect(name){
        const path=this.path(name);
        if(!path||!this.active||!info.g_System.isOnEffectSound||document.hidden)return 0;
        const el=new Audio(path); el.volume=0.68;
        this.playing.add(el);el.onended=()=>this.playing.delete(el);
        el.play().catch(()=>this.playing.delete(el));return 1;
    },
    music(name){
        const path=this.path(name);
        if(!path)return 0;
        info.g_RoomInfo._nowAudioPlayer=String(name).replace(/\.mp3$/i,"");
        if(path!==this.track){this.stop();this.bg=new Audio(path);this.bg.loop=true;this.bg.volume=.43;this.track=path}
        this.resume();return 1;
    },
    resume(){this.enabled=true;this.sync()},
    sync(){
        if(this.bg&&this.enabled&&this.active&&info.g_System.isOnBgmSound&&!document.hidden){
            if(this.bg.paused)this.bg.play().catch(()=>{});
        }else this.bg?.pause();
    },
    pause(){this.enabled=false;this.sync()},
    stop(){this.pause();this.bg=null;this.track=""}
};
function noCharges(){
    const texts=["","남은 사용 횟수가 없습니다.","No uses left.","残り回数がありません。","此能力的使用次数已用完。"];
    invoke(call(0,"MessageBox","shared",""),"showMessageBox",(texts[info.g_System.language]||texts[4])+"\n\n");
}
function setup(SQL){
    load(SQL);
    for(const [c,table] of Object.entries(methods)){
        if(!c.startsWith("ActionModeHitCircle")&&c!=="EventSceneControl")table.get("<clinit>()")?.();
    }
    info=call(0,"GameInfo","shared","");
    data=call(0,"DataControl","shared","");
    info.expansionFile={};info.Armtest=1;
    info.g_WinSize=size(800,480);info.g_DeviceGap=size();
    info.g_System.language=invoke(data,"getLanguageInfo")||4;
    for(const [i,key] of ["isOnEffectSound","isOnBgmSound","isOnVibrator"].entries())info.g_System[key]=invoke(data,"isOnConfig",i);
    info.g_System.textAniSpeed=invoke(data,"getTextSpeed");
    invoke(data,"getAbilityCount");
    methods.EventSceneControl.get("<clinit>()")();
}


