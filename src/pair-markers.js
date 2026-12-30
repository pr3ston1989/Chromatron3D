// Project just the six possible mounts. Keep nodes out of the hit-test path.
export function createPairMarkers(layer,project){
 const pool=[];
 return function update(parts,selected){
  let count=0;
  for(const part of parts){
   if(!part.coupling)continue;
   const {letter}=part.coupling;
   let badge=pool[count];
   if(!badge){
    badge=document.createElement('span');
    pool.push(badge);
    layer.append(badge);
   }
   count++;
   if(badge.dataset.pair!==letter){
    badge.dataset.pair=letter;
    badge.textContent=letter;
   }
   const {x,y}=project(part.x,part.y,.42);
   badge.style.transform='translate('+Math.round(x)+'px,'+Math.round(y)+'px)';
   badge.classList.toggle('paired',selected?.coupling?.letter===letter);
   badge.hidden=false;
  }
  for(let i=count;i<pool.length;i++)pool[i].hidden=true;
 };
}
