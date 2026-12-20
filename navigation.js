import {Vector3} from "three";
const clearRadius=7.95;
export function waterLeg(a,b,centers){
 const dx=b.x-a.x,dz=b.z-a.z,q=dx*dx+dz*dz;
 return centers.every(c=>{
  const t=q?Math.max(0,Math.min(1,((c.x-a.x)*dx+(c.z-a.z)*dz)/q)):0;
  return (c.x-a.x-t*dx)**2+(c.z-a.z-t*dz)**2>=clearRadius**2
 });
}
// Visibility graph: each island gets an outer ring of safe waypoints.
export function routeAround(start,end,centers){
 if(waterLeg(start,end,centers))return [end.clone()];
 const nodes=[start.clone(),end.clone()];
 for(const c of centers)for(let j=0;j<14;j++){
  const a=2*Math.PI*j/14;
  const n=new Vector3(c.x+Math.cos(a)*9.75,0,c.z+Math.sin(a)*9.75);
  if(waterLeg(n,n,centers))nodes.push(n)
 }
 const dist=nodes.map((_,i)=>i?Infinity:0),parent=nodes.map(()=>-1),seen=new Set();
 for(let j=0;j<nodes.length;j++){
  let v=-1;
  for(let k=0;k<nodes.length;k++)if(!seen.has(k)&&Number.isFinite(dist[k])&&(v<0||dist[k]<dist[v]))v=k;
  if(v<0||v===1)break;
  seen.add(v);
  for(let k=1;k<nodes.length;k++)if(!seen.has(k)){
   const q=dist[v]+nodes[v].distanceTo(nodes[k]);
   if(q<dist[k]&&waterLeg(nodes[v],nodes[k],centers)){dist[k]=q;parent[k]=v}
  }
 }
 if(parent[1]<0)return [];
 const out=[];for(let i=1;i>0;i=parent[i])out.unshift(nodes[i]);return out;
}

// Work in boat space. The shared lateral offset gives the slight shoulder
// perspective without changing the camera's heading relative to the bow.
export function chasePose(boat,heading,portrait,position,look){
 const x=Math.sin(heading),z=Math.cos(heading);
 const behind=portrait?7.9:7.0, up=portrait?3.4:3.15, side=portrait?.29:.42, ahead=3.8;
 position.set(boat.x-x*behind+z*side,boat.y+up,boat.z-z*behind-x*side);
 look.set(boat.x+x*ahead+z*side,boat.y+.91,boat.z+z*ahead-x*side);
}
