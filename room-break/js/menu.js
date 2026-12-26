"use strict";
// The lobby and the player use the same menu list and the same cache.
// Include both translations so changing language never swaps in a late image.
const roomBreakMenu=(()=>{
    const root=new URL("../assets/hd/",document.currentScript.src);
    const files=[];
    for(const path of Object.keys(HighRes)){
        if(!/^assets\/base\/(title_|main_|loading_|trophy_|mes_|Default\.|icon_facebook\.|left_black\.)/.test(path))continue;
        const key=path.slice("assets/base/".length);
        for(const source of new Set([path,Zh.images[key]])){
            if(!source)continue;
            files.push({key,language:source===path?2:4,url:new URL(HighRes[source]+".webp",root).href});
        }
    }

    // Cache Storage survives a navigation from the lobby. If it is unavailable,
    // the browser's regular image cache and the player readiness check still work.
    const storage=Promise.resolve().then(()=>caches.open("EscapeRoomArcade-menu-v1")).catch(()=>null);
    async function read(url){
        const cache=await storage;
        const hit=await cache?.match(url).catch(()=>null);
        if(hit)return hit.blob();
        const response=await fetch(url,{cache:"force-cache"});
        if(!response.ok)throw Error("Menu image "+response.status);
        const blob=await response.blob();
        // Some static servers send WebP as application/octet-stream.
        if(!blob.size||blob.type==="text/html")throw Error("Invalid menu image");
        if(cache)await cache.put(url,new Response(blob)).catch(()=>{});
        return blob;
    }
    async function prepare(useImage){
        const pending=files.slice();
        const downloads=new Map();
        async function worker(){
            while(pending.length){
                const file=pending.shift();
                if(!downloads.has(file.url))downloads.set(file.url,read(file.url).catch(()=>null));
                const blob=await downloads.get(file.url);
                if(useImage)await useImage(file,blob);
            }
        }
        await Promise.all(Array.from({length:8},worker));
    }
    if(document.currentScript.hasAttribute("data-lobby"))prepare();
    return {prepare};
})();
