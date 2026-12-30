// Preserve the authored opening of each pack. The old itinerary already
// visits all four historical regions per quartet. Swap every second quartet
// for a guest circuit, changing the light on both routes on the next lap.
const guests=['cyber','steam','springs','ink'];
export function challengeRoute(route,offset){
 const initialDusk=new Set(route.slice(0,4).filter(id=>id.endsWith('-dusk')).map(id=>id.split('-')[0]));
 return route.map((original,i)=>{
  const visit=Math.floor(i/8);
  const slot=i%4;
  const guest=i%8>=4;
  const region=guest?guests[(slot+offset+2*Math.floor(visit/2))%4]:original.split('-')[0];
  const evening=(visit%2===1)!==initialDusk.has(region);
  return region+(evening?'-dusk':'');
 });
}
