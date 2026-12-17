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
    <path d="M-15 8C-16 1-12-8-6-10C0-13 8-8 12-2L17 9C8 6 2 13-6 12Q-12 12-15 8Z" fill={color} stroke="#67483128" strokeWidth=".45"/>
    <path d="M-12 7Q-13-3-5-7M-8 9Q-10 0-2-7M-3 9Q-5 1 3-5M3 8Q1 2 8-1M8 7Q6 3 11 2" fill="none" stroke="#ffffff66" strokeWidth="1.5"/>
    <path d="M-10 10Q-10 1-4-5M-5 11Q-6 2 1-4M1 10Q0 3 6-1" fill="none" stroke="#68433125" strokeWidth=".8"/>
  </g>:<g strokeLinecap="round" strokeLinejoin="round">
    <path d="M-19-8Q0-4 19-8L19 3C13 3 12 9 6 10Q0 13-6 10C-12 9-13 3-19 3Z" fill={color} stroke="#67483128" strokeWidth=".45"/>
    {[-13,-8,-3,3,8,13].map((x,i)=><g key={x}><path d={`M${x} -6Q${x-3} 2 ${x+(i%2?1:-1)} 9`} stroke="#ffffff80" strokeWidth="1.6" fill="none"/><path d={`M${x+2} -5Q${x} 3 ${x+3} 8`} stroke="#68433120" strokeWidth=".8" fill="none"/></g>)}
    <path d="M-19-8Q0-4 19-8" fill="none" stroke="#ffffff90" strokeWidth="2"/>
  </g>;
}
