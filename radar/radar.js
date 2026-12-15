const get=id=>document.getElementById(id);
const clips=[
 ['Quem comeu 28 gigas?','ShareX','Original · 16 s'],
 ['28 GB sumiram','Reels','Reels · 12,5 s'],
 ['Quem instalou o Sherex?','TikTok','TikTok · 9,5 s'],
 ['O Pix caiu','pix-caiu'],['Boleto vencido','pov-boleto'],['Metrô atrasado','metro-atrasado'],
 ['Entrevista de emprego','entrevista'],['Favela venceu','favela'],['É método','metodo'],['Tropa boa divide o crédito','tropa-boas']
].map(([name,id,tag])=>{
 const base=tag?id:'../media/reel-'+id;
 return {name,id,tag:tag||'Da Tropa',src:base+'.mp4',poster:base+(tag?'':'-cover')+'.jpg'};
});
const video=document.querySelector('video');
let active=0;
clips.forEach(({name,poster,tag},i)=>{
 const button=document.createElement('button'),img=new Image(),label=document.createElement('span'),meta=document.createElement('small');
 img.loading='lazy';img.src=poster;img.alt='';label.textContent=name;meta.textContent=tag;
 button.dataset.clip=i;button.append(img,label,meta);get('library').append(button);
});
function play(i,autoplay=true){
 active=(i+clips.length)%clips.length;
 const c=clips[active];
 get('list').close();
 video.poster=c.poster;video.src=c.src;video.title=c.name;
 get('player').setAttribute('aria-label',c.name);
 if(!get('player').open)get('player').showModal();
 if(autoplay)video.play().catch(()=>{});
 get('cliplink').textContent='Copiar link';
}
get('prev').onclick=()=>play(active-1);
get('next').onclick=()=>play(active+1);
document.querySelectorAll('[data-id]').forEach(el=>el.onclick=()=>get(el.dataset.id).showModal());
document.querySelectorAll('[data-clip]').forEach(el=>el.onclick=()=>play(Number(el.dataset.clip)));
get('player').onclose=()=>{video.pause();if(location.hash.startsWith('#v='))history.replaceState(null,'',location.pathname+location.search)};
document.querySelectorAll('dialog').forEach(d=>d.onclick=e=>{if(e.target===d)d.close()});
get('cliplink').onclick=async()=>{
 const url=new URL('./#v='+clips[active].id,location.href).href;
 try{await navigator.clipboard.writeText(url);get('cliplink').textContent='Copiado!'}
 catch{let input=document.querySelector('input');input.value=url;get('copy').showModal();input.select()}
};
function deepLink(){const index=clips.findIndex(c=>location.hash==='#v='+c.id);if(index>=0)play(index,false)}
window.addEventListener('hashchange',deepLink);deepLink();
get('share').onclick=async()=>{
 const url=new URL('./',location.href).href;
 try{
  if(navigator.share)return await navigator.share({title:document.title,url});
  await navigator.clipboard.writeText(url);
  const label=get('share').firstChild;label.textContent='Copiado!';
  setTimeout(()=>label.textContent='Compartilhar ',1800);
 }catch(e){if(e.name!=='AbortError'){const input=document.querySelector('input');input.value=url;get('copy').showModal();input.select()}}
};
