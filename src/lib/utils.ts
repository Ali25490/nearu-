export function cn(...v:(string|false|null|undefined)[]){return v.filter(Boolean).join(" ")}
export function money(n:number){return new Intl.NumberFormat("ko-KR",{style:"currency",currency:"KRW",maximumFractionDigits:0}).format(n)}
export function distanceKm(a:{latitude:number|null;longitude:number|null},lat:number,lng:number){if(a.latitude==null||a.longitude==null)return null;const r=Math.PI/180,dLat=(lat-a.latitude)*r,dLng=(lng-a.longitude)*r,x=Math.sin(dLat/2)**2+Math.cos(a.latitude*r)*Math.cos(lat*r)*Math.sin(dLng/2)**2;return 6371*2*Math.atan2(Math.sqrt(x),Math.sqrt(1-x))}
