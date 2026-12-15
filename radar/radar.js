const get=id=>document.getElementById(id);
const clips=[['Quem comeu 28 gigas?','ShareX.mp4'],['O Pix caiu','../media/reel-pix-caiu.mp4'],['Boleto vencido','../media/reel-pov-boleto.mp4'],['Metrô atrasado','../media/reel-metro-atrasado.mp4']];
const video=document.querySelector('video');
clips.forEach(([name],i)=>{
 const button=document.createElement('button');
 button.textContent=name+'  ▶'; button.dataset.clip=i;
 get('list').append(button);
});
document.querySelectorAll('[data-id]').forEach(el=>el.onclick=()=>get(el.dataset.id).showModal());
document.querySelectorAll('[data-clip]').forEach(el=>el.onclick=()=>{
 get('list').close();
 const [title,url]=clips[el.dataset.clip];
 video.src=url;video.title=title;
 get('player').showModal();video.play().catch(()=>{});
});
get('player').onclose=()=>video.pause();
document.querySelectorAll('dialog').forEach(d=>d.onclick=e=>{if(e.target===d)d.close()});
get('share').onclick=async()=>{
 const url=new URL('./',location.href).href;
 try{
  if(navigator.share)return await navigator.share({title:document.title,url});
  await navigator.clipboard.writeText(url);
  const label=get('share').firstChild;label.textContent='Copiado!';
  setTimeout(()=>label.textContent='Compartilhar ',1800);
 }catch(e){if(e.name!=='AbortError'){const input=document.querySelector('input');input.value=url;get('copy').showModal();input.select()}}
};
