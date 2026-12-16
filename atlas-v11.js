(()=> {
"use strict";
const RAW="https://raw.githubusercontent.com/guillaume51bertrand-collab/chroniques-infini-preview-import/develop-archiviste/";
const SPR=RAW+"atlas-pixijs-prototype/assets/atlas-v11-sprites/";
const API="https://archiviste-infini-test.guillaume51-bertrand.workers.dev";
const $=id=>document.getElementById(id);
const BIOMES={
 forest:{label:"Forêt ancestrale",folder:"forest",bg:"atlas-biomes/biome-forest/forest-03.webp",h:"rempart-horizontal.png",v:"rempart-vertical.png",p:"pilier.png",portal:"portail-topdown.png"},
 desert:{label:"Grand désert",folder:"desert",bg:"atlas-biomes/biome-desert/desert-03.webp",h:"rempart-horizontal.png",v:"rempart-vertical.png",p:"pilier.png",portal:"portail-topdown.png"},
 plains:{label:"Plaines ancestrales",folder:"ancestral-plains",bg:"atlas-biomes/biome-plain/plaines-03-menhirs-anciens.webp",h:"rempart-horizontal.png",v:"rempart-vertical.png",p:"pilier.png",portal:"portail-topdown.png"},
 ice:{label:"Terres gelées",folder:"ice",bg:"atlas-pixijs-prototype/assets/biomes/ice-03-hautes-terres.png",h:"rempart-horizontal.png",v:"rempart-vertical.png",p:"pilier.png",portal:"portail-topdown.png"},
 volcanic:{label:"Terres volcaniques",folder:"volcanic",bg:"atlas-biomes/biome-volcan/volcanique-03-champs-de-fissures.webp",h:"rempart-horizontal.png",v:"rempart-vertical.png",p:"pilier.png",portal:"portail-topdown.png"},
 marsh:{label:"Marais et tourbières",folder:"marsh",bg:"atlas-biomes/biome-marsh/marais-03-clairiere-des-eaux.webp",h:"rempart-horizontal.png",v:"rempart-vertical.png",p:"pilier.png",portal:"portail-topdown.png"},
 ocean:{label:"Littoral et archipels",folder:"ocean",bg:"atlas-biomes/biome-ocean/ocean-03-fonds-marins-antiques.webp",h:"rempart-horizontal-ocean.png",v:"rempart-vertical-ocean.png",p:"pilier-ocean.png",portal:"portal-ocean-topdown.png"}
};
const ORDER=["forest","desert","plains","ice","volcanic"];
let game=null,scene=null,currentMap=null,chatHistory=[];
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function activeCharacter(){try{return typeof active==="function"?active():null}catch(e){return null}}
function saveMap(map){const c=activeCharacter();if(c){if(!c.adventure)c.adventure={};c.adventure.atlasV11=map;if(typeof saveCharacters==="function")saveCharacters()}currentMap=map;renderSavedMaps()}
function renderSavedMaps(){const el=$("atlasV11Saved");if(!el)return;const c=activeCharacter(),m=c&&c.adventure&&c.adventure.atlasV11;el.innerHTML=m?'<strong>Carte actuelle :</strong> '+esc(m.name||"Réseau d’exploration")+' · '+(m.rooms||[]).length+' pièces · '+(m.links||[]).length+' liaisons · sauvegardée avec le personnage actif.':'Aucune carte V11 enregistrée pour ce personnage.'}
function defaultMap(randomize){
 const ids=randomize?Array.from({length:5},()=>Object.keys(BIOMES)[Math.floor(Math.random()*7)]):ORDER.slice();
 const rooms=ids.map((biome,i)=>({id:String.fromCharCode(65+i),biome,name:BIOMES[biome].label,backgroundVariant:3}));
 const links=[{from:"A",to:"B"},{from:"B",to:"C"},{from:"C",to:"E"},{from:"E",to:"D"},{from:"D",to:"A"}];
 if(randomize){for(let i=0;i<rooms.length;i++)for(let j=i+2;j<rooms.length;j++){if(!(i===0&&j===4)&&Math.random()<.22)links.push({from:rooms[i].id,to:rooms[j].id})}}
 return {version:"Atlas V11",name:randomize?"Nouvelle contrée":"Réseau des cinq régions",rooms,links,createdAt:new Date().toISOString(),rules:{view:"top-down orthographique",closedPerimeters:true,passages:0,corridors:0,portals:"bidirectional"}};
}
function normalizeAIMap(raw){
 let obj=raw;if(typeof obj==="string"){const a=obj.indexOf("{"),b=obj.lastIndexOf("}");if(a<0||b<=a)throw Error("L’Archiviste n’a pas renvoyé de structure cartographique JSON.");obj=JSON.parse(obj.slice(a,b+1))}
 if(obj&&obj.atlas)obj=obj.atlas;if(!obj||!Array.isArray(obj.rooms)||obj.rooms.length!==5)throw Error("La proposition de l’Archiviste doit contenir exactement cinq pièces.");
 const rooms=obj.rooms.slice(0,5).map((r,i)=>{const biome=BIOMES[r.biome]?r.biome:"forest";return {id:String(r.id||String.fromCharCode(65+i)),biome,name:String(r.name||BIOMES[biome].label),description:String(r.description||""),backgroundVariant:3}});
 const ids=new Set(rooms.map(r=>r.id)),degree={};let links=[],seen=new Set();(Array.isArray(obj.links)?obj.links:[]).forEach(l=>{const from=String(l.from||l.a||""),to=String(l.to||l.b||""),key=[from,to].sort().join("::");if(!ids.has(from)||!ids.has(to)||from===to||seen.has(key)||(degree[from]||0)>=4||(degree[to]||0)>=4)return;seen.add(key);degree[from]=(degree[from]||0)+1;degree[to]=(degree[to]||0)+1;links.push({from,to})});
 const reached=new Set([rooms[0].id]);let changed=true;while(changed){changed=false;links.forEach(l=>{if(reached.has(l.from)&&!reached.has(l.to)){reached.add(l.to);changed=true}if(reached.has(l.to)&&!reached.has(l.from)){reached.add(l.from);changed=true}})}
 rooms.forEach(r=>{if(!reached.has(r.id)){const anchor=rooms.find(x=>reached.has(x.id)&&((degree[x.id]||0)<4));if(anchor&&(degree[r.id]||0)<4){links.push({from:anchor.id,to:r.id});degree[anchor.id]=(degree[anchor.id]||0)+1;degree[r.id]=(degree[r.id]||0)+1;reached.add(r.id)}}});
 if(reached.size!==5)throw Error("Le réseau proposé n’est pas connexe; demande une carte avec des portails appariés.")
 return {version:"Atlas V11",name:String(obj.name||"Carte de l’Archiviste"),rooms,links,createdAt:new Date().toISOString(),rules:{view:"top-down orthographique",closedPerimeters:true,passages:0,corridors:0,portals:"bidirectional"}};
}
function makeSceneMap(map){const rooms=map.rooms.slice(0,5),pos=[{x:230,y:285},{x:685,y:285},{x:1140,y:285},{x:455,y:760},{x:910,y:760}];return rooms.map((r,i)=>Object.assign({},r,pos[i]||{x:230+(i%3)*455,y:285+Math.floor(i/3)*475},{w:390,h:350}));}
class AtlasScene extends Phaser.Scene{
 constructor(){super("AtlasV11");this.teleportEndpoints=[]}
 preload(){
  const rooms=makeSceneMap(currentMap||defaultMap(false)),seen=new Set();
  rooms.forEach(r=>{const b=BIOMES[r.biome]||BIOMES.forest,base=SPR+b.folder+"/",items=[["bg",RAW+b.bg],["h",base+b.h],["v",base+b.v],["p",base+b.p],["portal",base+b.portal]];
   items.forEach(([kind,url])=>{const key=r.id+"-"+kind;if(!seen.has(key)){seen.add(key);this.load.image(key,url)}});
  });
 }
 create(){scene=this;this.cameras.main.setBackgroundColor("#0b1319");this.drawMap(currentMap||defaultMap(false))}
 drawImage(key,x,y,w,h,depth){if(!this.textures.exists(key)){this.add.text(x,y,"Ressource V11 absente",{fontSize:"10px",color:"#ff8585"}).setOrigin(.5);return null}const im=this.add.image(x,y,key).setDepth(depth||2);const scale=Math.min(w/im.width,h/im.height);im.setScale(scale);return im}
 drawMap(map){
  this.children.removeAll();this.teleportEndpoints=[];const rooms=makeSceneMap(map),degree={};map.links.forEach((l,i)=>{degree[l.from]=(degree[l.from]||0)+1;degree[l.to]=(degree[l.to]||0)+1});
  this.add.text(28,16,"ATLAS V11 · "+String(map.name||"RÉSEAU D’EXPLORATION").toUpperCase(),{fontSize:"22px",fontStyle:"bold",color:"#f5e8c7"});
  this.add.text(28,45,"Vue top-down · "+rooms.length+" pièces fermées · "+map.links.length+" liaisons bidirectionnelles · sprites V11 par biome",{fontSize:"13px",color:"#a9bac3"});
  rooms.forEach(r=>{
   const b=BIOMES[r.biome]||BIOMES.forest,cx=r.x+r.w/2,cy=r.y+r.h/2,base=SPR+b.folder+"/";
   this.add.rectangle(cx,cy,r.w,r.h,0x24352d).setStrokeStyle(1,0x71806b).setDepth(0);
   this.drawImage(r.id+"-bg",cx,cy,r.w-38,r.h-38,1);
   const hKey=r.id+"-h",vKey=r.id+"-v",hTex=this.textures.exists(hKey)?this.textures.get(hKey).get():null,vTex=this.textures.exists(vKey)?this.textures.get(vKey).get():null;
   if(hTex){const scale=.48,sw=hTex.width*scale,sh=hTex.height*scale,step=sw*.72,n=Math.ceil((r.w-60)/step);for(let k=0;k<n;k++){const x=cx-(n-1)*step/2+k*step;this.add.image(x,r.y+sh/2+3,hKey).setScale(scale).setDepth(4);this.add.image(x,r.y+r.h-sh/2-3,hKey).setScale(scale).setDepth(4)}}
   if(vTex){const scale=.48,sw=vTex.width*scale,sh=vTex.height*scale,step=sh*.72,n=Math.ceil((r.h-60)/step);for(let k=0;k<n;k++){const y=cy-(n-1)*step/2+k*step;this.add.image(r.x+sw/2+3,y,vKey).setScale(scale).setDepth(4);this.add.image(r.x+r.w-sw/2-3,y,vKey).setScale(scale).setFlipX(true).setDepth(4)}}
   [[r.x+18,r.y+32],[r.x+r.w-18,r.y+32],[r.x+18,r.y+r.h-32],[r.x+r.w-18,r.y+r.h-32]].forEach(([x,y])=>this.drawImage(r.id+"-p",x,y,58,62,11));
   this.add.text(cx,r.y-22,r.id+" · "+b.label.toUpperCase(),{fontSize:"14px",fontStyle:"bold",color:"#f5e8c7"}).setOrigin(.5);
   const roomLinks=map.links.filter(l=>l.from===r.id||l.to===r.id),spots=[[-78,-42],[78,-42],[-78,42],[78,42]];
   roomLinks.forEach((link,i)=>{const x=cx+spots[i%4][0],y=cy+spots[i%4][1],other=link.from===r.id?link.to:link.from,id=r.id+(i+1),ep={id,room:r.id,pair:other,x,y,other};this.teleportEndpoints.push(ep);const p=this.add.image(x,y,r.id+"-portal").setDisplaySize(60,60).setDepth(8).setInteractive({useHandCursor:true});p.on("pointerdown",()=>this.teleport(ep));this.add.circle(x,y+38,9,0x101820).setStrokeStyle(1,0xd7b978).setDepth(9);this.add.text(x,y+38,id,{fontSize:"9px",fontStyle:"bold",color:"#f5e8c7"}).setOrigin(.5).setDepth(10)});
   this.add.text(cx,r.y+r.h-15,"ENCEINTE FERMÉE · "+roomLinks.length+" PORTAIL(S)",{fontSize:"9px",color:"#e4d6ae"}).setOrigin(.5).setDepth(12);
  });
  this.player=this.add.circle(0,0,8,0xffe39a).setStrokeStyle(2,0x17232b).setDepth(20);const first=this.teleportEndpoints[0];if(first)this.player.setPosition(first.x,first.y+48);
  const links=map.links.map(l=>l.from+" ↔ "+l.to).join("   ·   ");this.add.text(28,1018,"RÉSEAU : "+links,{fontSize:"12px",color:"#75d7c0",wordWrap:{width:1300}});
  this.status=this.add.text(28,1072,"Réseau prêt · "+this.teleportEndpoints.length+" extrémités de portail.",{fontSize:"13px",color:"#75d7c0"});
 }
 teleport(source){const target=this.teleportEndpoints.find(e=>e.room===source.other&&e.other===source.room);if(!target)return;this.player.setPosition(target.x,target.y+48);this.status.setText("Téléportation réussie : "+source.room+" → "+target.room+" · arrivée au portail "+target.id+".")}
}
function startMap(map){
 currentMap=map;if(game){game.destroy(true);game=null;scene=null}
 const host=$("atlasV11Game");if(!host)return;host.innerHTML="";
 game=new Phaser.Game({type:Phaser.AUTO,parent:"atlasV11Game",width:1370,height:1125,backgroundColor:"#0b1319",scene:[AtlasScene],render:{antialias:true,pixelArt:false},scale:{mode:Phaser.Scale.FIT,autoCenter:Phaser.Scale.CENTER_BOTH},banner:false});
 renderSavedMaps();
}
function activate(){if(!currentMap){const c=activeCharacter();currentMap=c&&c.adventure&&c.adventure.atlasV11?c.adventure.atlasV11:defaultMap(false)}if(!game)startMap(currentMap);else if(scene)scene.drawMap(currentMap);renderSavedMaps()}
function appendChat(role,text){const log=$("archivisteChatLog");if(!log)return;const div=document.createElement("div");div.className="entry";div.innerHTML="<strong>"+(role==="user"?"Toi":"Archiviste")+"</strong><p>"+esc(text).replace(/\n/g,"<br>")+"</p>";log.appendChild(div);log.scrollTop=log.scrollHeight}
async function callArchiviste(message,atlasMode){
 const c=activeCharacter(),charContext={character:c&&c.sheet||{},atlas:c&&c.adventure&&c.adventure.atlasV11||null,atlasV11Rules:"Monde en pièces rectangulaires autonomes, dimensions variables, biomes parmi forest, desert, plains, ice, volcanic, marsh, ocean. Vue top-down orthographique stricte. Chaque pièce est fermée par remparts V11 horizontaux et verticaux, piliers propres au biome aux quatre coins, sans sprites d'angle, sans remparts V2/V3/V4, sans couloirs. Déplacements uniquement par portails bidirectionnels appariés. Chaque pièce possède 1 à 5 portails. Les liens doivent être réciproques et chaque extrémité doit être appariée."};
 const payloadMessage=atlasMode?("Tu es le cartographe de l’Archiviste. Conçois une carte Colostle avec exactement 5 pièces. Respecte les règles Atlas V11 dans characterContext. Réponds avec un objet JSON brut uniquement, sans Markdown, sous cette forme : {\"name\":\"...\",\"rooms\":[{\"id\":\"A\",\"biome\":\"forest\",\"name\":\"...\",\"description\":\"...\"}],\"links\":[{\"from\":\"A\",\"to\":\"B\"}]}. Les liens sont des portails bidirectionnels; crée un réseau connexe, au moins 1 et au plus 4 liaisons par pièce, sans doublons. Biomes autorisés : forest, desert, plains, ice, volcanic, marsh, ocean. Demande : "+message):message;
 const history=chatHistory.slice(-12).map(x=>({role:x.role,content:x.content}));
 const res=await fetch(API+"/api/chat",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({message:payloadMessage,history,characterContext:charContext})});
 if(!res.ok)throw Error("Worker Archiviste : HTTP "+res.status);
 const data=await res.json(),reply=data.reply||data.message||data.output_text||(data.proposal&&JSON.stringify(data.proposal))||JSON.stringify(data);
 chatHistory.push({role:"user",content:message},{role:"assistant",content:String(reply)});
 if(c){if(!c.adventure)c.adventure={};c.adventure.archivisteHistory=chatHistory;if(typeof saveCharacters==="function")saveCharacters()}
 if(atlasMode){let map;try{map=normalizeAIMap(reply)}catch(e){if(data.proposal)map=normalizeAIMap(data.proposal);else throw e}saveMap(map);startMap(map);return "Carte proposée par l’Archiviste chargée : "+map.rooms.length+" pièces, "+map.links.length+" liaisons."}
 return String(reply);
}
function loadCharacter(){const c=activeCharacter();chatHistory=c&&c.adventure&&Array.isArray(c.adventure.archivisteHistory)?c.adventure.archivisteHistory:[];currentMap=c&&c.adventure&&c.adventure.atlasV11?c.adventure.atlasV11:null;const log=$("archivisteChatLog");if(log){log.innerHTML="";chatHistory.forEach(m=>appendChat(m.role==="user"?"user":"assistant",m.content))}renderSavedMaps();if(scene&&currentMap)scene.drawMap(currentMap)}
function init(){
 const c=activeCharacter();if(c&&c.adventure&&Array.isArray(c.adventure.archivisteHistory))chatHistory=c.adventure.archivisteHistory;
 const gen=$("atlasV11Generate"),save=$("atlasV11Save"),send=$("archivisteSend"),ask=$("archivisteGenerateAtlas");
 if(gen)gen.onclick=()=>startMap(defaultMap(true));
 if(save)save.onclick=()=>{if(currentMap){saveMap(currentMap);const s=$("atlasV11Status");if(s)s.textContent="Carte V11 enregistrée dans l’aventure du personnage actif."}};
 if(send)send.onclick=async()=>{const input=$("archivisteMessage"),msg=input.value.trim();if(!msg)return;input.value="";appendChat("user",msg);send.disabled=true;try{const answer=await callArchiviste(msg,false);appendChat("assistant",answer)}catch(e){appendChat("assistant","Connexion impossible : "+e.message)}finally{send.disabled=false}};
 if(ask)ask.onclick=async()=>{const input=$("archivisteMessage"),msg=input.value.trim()||"Génère un réseau cohérent de cinq pièces.";ask.disabled=true;try{const answer=await callArchiviste(msg,true);appendChat("assistant",answer);const s=$("atlasV11Status");if(s)s.textContent=answer;if(typeof tab==="function")tab("atlas")}catch(e){appendChat("assistant","Je n’ai pas pu construire la carte : "+e.message)}finally{ask.disabled=false}};
 renderSavedMaps();
}
window.AtlasV11={activate,loadCharacter,generate:()=>startMap(defaultMap(true)),save:()=>currentMap&&saveMap(currentMap),getMap:()=>currentMap,generateFromArchiviste:p=>callArchiviste(p||"Génère une carte de cinq pièces.",true)};
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();
})();