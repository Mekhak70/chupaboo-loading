import type { CakePattern } from "@/lib/layered-cake";

// Both the catalog thumbnail and the cylinder use the same piped-cream shapes.
export function CakePatternMotif({pattern,color}:{pattern:CakePattern;color:string}){
  if(pattern==="DROPS")return <g>{[-12,0,12].map(x=><g key={x}><path d={`M${x} -10C${x-1} -4 ${x-7} -3 ${x-6} 3C${x-5} 10 ${x+6} 10 ${x+6} 3Q${x+5} -3 ${x} -10Z`} fill={color} stroke="#795c4433" strokeWidth=".6"/><path d={`M${x-1} -4Q${x-5} 3 ${x-2} 5`} fill="none" stroke="#ffffff88" strokeWidth="1.5"/></g>)}</g>;
  if(pattern==="SWAG")return <g fill="none" strokeLinecap="round">{[0,2,4].map(y=><g key={y}><path d={`M-19 -7Q0 ${18+y} 19 -7`} stroke={color} strokeWidth="2.2"/><path d={`M-19 -8Q0 ${17+y} 19 -8`} stroke="#ffffff70" strokeWidth=".6"/></g>)}</g>;
  if(pattern==="WAVE")return <g fill="none" strokeLinecap="round"><path d="M-20 2C-12-10-8-10 0 2S12 14 20 2" stroke="#67483144" strokeWidth="6"/><path d="M-20 1C-12-11-8-11 0 1S12 13 20 1" stroke={color} strokeWidth="5"/><path d="M-20 0C-12-12-8-12 0 0S12 12 20 0" stroke="#ffffff66" strokeWidth="1.1"/></g>;
  if(pattern==="ROPE")return <g strokeLinecap="round" strokeLinejoin="round">
    <path d="M-20 1H20" fill="none" stroke={color} strokeWidth="7"/>
    {[-18,0,18].map(x=><g key={x}>
      <path d={`M${x-10} 2C${x-8} -5 ${x-3} -8 ${x+2} -6C${x+7} -4 ${x+4} 3 ${x+10} 4C${x+5} 10 ${x-1} 9 ${x-4} 5Q${x-6} 1 ${x-10} 2Z`} fill={color} stroke="#795c4438" strokeWidth=".65"/>
      <path d={`M${x-7} 0Q${x-2} -7 ${x+2} -4Q${x+3} 1 ${x+7} 4`} fill="none" stroke="#ffffff90" strokeWidth="1.6"/>
      <path d={`M${x-4} 3Q${x} 8 ${x+6} 5`} fill="none" stroke="#795c442b" strokeWidth=".8"/>
    </g>)}
  </g>;
  if(pattern==="LEAVES")return <g strokeLinejoin="round"><path d="M-20 0H20" stroke={color} strokeWidth="3"/>{[-10,10].map(x=><g key={x}><path d={`M${x-11} 0Q${x-5} -15 ${x+10} -5Q${x+2} 1 ${x-11} 0Q${x-4} 15 ${x+10} 5Q${x+2} -1 ${x-11} 0Z`} fill={color} stroke="#67483133" strokeWidth=".6"/><path d={`M${x-8} 0L${x+6} -5M${x-8} 0L${x+6} 5`} fill="none" stroke="#ffffff80" strokeWidth="1.2"/></g>)}</g>;
  const shells=pattern==="BEADS"||pattern==="SHELLS"||pattern==="CONFETTI";
  return shells?<g strokeLinecap="round" strokeLinejoin="round">
    <path d="M-16 5C-18-1-13-10-5-11C3-13 11-7 14-1Q16 4 20 7C11 6 7 12-2 12C-9 12-14 10-16 5Z" fill={color} stroke="#49304f33" strokeWidth=".65"/>
    {[-2,1,4,7].map((offset,i)=><g key={offset} fill="none"><path d={`M${-14+i*2} ${5+i}C${-15+i*2} ${-3+i} ${-6+i*2} ${-10+i} ${2+i*2} ${-5+i}Q${9+i} ${-1+i} ${15+i} 7`} stroke="#49304f30" strokeWidth="2.1"/><path d={`M${-14+i*2} ${4+i}C${-15+i*2} ${-4+i} ${-6+i*2} ${-11+i} ${2+i*2} ${-6+i}Q${9+i} ${-2+i} ${15+i} 6`} stroke="#ffffff55" strokeWidth="1.2"/></g>)}
  </g>:<g strokeLinecap="round" strokeLinejoin="round">
    <path d="M-19-8Q0-4 19-8L19 3C13 3 12 9 6 10Q0 13-6 10C-12 9-13 3-19 3Z" fill={color} stroke="#67483128" strokeWidth=".45"/>
    {[-13,-8,-3,3,8,13].map((x,i)=><g key={x}><path d={`M${x} -6Q${x-3} 2 ${x+(i%2?1:-1)} 9`} stroke="#ffffff80" strokeWidth="1.6" fill="none"/><path d={`M${x+2} -5Q${x} 3 ${x+3} 8`} stroke="#68433120" strokeWidth=".8" fill="none"/></g>)}
    <path d="M-19-8Q0-4 19-8" fill="none" stroke="#ffffff90" strokeWidth="2"/>
  </g>;
}
