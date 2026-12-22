export async function shareCard(_ref, uri, stats) {
  const image=new Image();
  image.src=uri;
  await image.decode();
  const canvas=document.createElement('canvas');
  canvas.width=1080;
  canvas.height=1350;
  const context=canvas.getContext('2d');
  const scale=Math.max(1080/image.width,1350/image.height);
  const width=image.width*scale,height=image.height*scale;
  context.drawImage(image,(1080-width)/2,(1350-height)/2,width,height);
  context.fillStyle='#07120edc';
  context.fillRect(0,1020,1080,330);
  context.fillStyle='#91fc84';
  context.beginPath();
  context.moveTo(60,113);
  context.lineTo(130,48);
  context.lineTo(128,113);
  context.lineTo(107,99);
  context.fill();
  context.fillStyle='#ffffff';
  context.font='bold 46px sans-serif';
  context.fillText('CLUBE HEALTH',150,104);
  context.textAlign='center';
  const metrics=[[stats.distance+' km','DISTÂNCIA'],[stats.pace,'PACE / KM'],[stats.time,'TEMPO TOTAL']];
  metrics.forEach(([value,label],index)=>{
    const x=180+index*360;
    context.fillStyle='#fff';
    context.font='bold 55px sans-serif';
    context.fillText(value,x,1190,335);
    context.fillStyle='#a9c6b6';
    context.font='26px sans-serif';
    context.fillText(label,x,1255,335);
  });
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
  if(!blob)throw new Error('Não foi possível gerar o cartão.');
  const file=new File([blob],'clube-health-corrida.png',{type:'image/png'});
  if(navigator.canShare?.({files:[file]})){
    try{await navigator.share({files:[file],title:'Corrida · Clube Health'});return;}
    catch(error){if(error.name==='AbortError')return;}
  }
  const href=URL.createObjectURL(file);
  const link=document.createElement('a');
  link.href=href;
  link.download=file.name;
  link.click();
  setTimeout(()=>URL.revokeObjectURL(href),1000);
}
