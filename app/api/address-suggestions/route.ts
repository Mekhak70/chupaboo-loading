import { NextResponse } from "next/server";

type Feature = { properties: Record<string,string>; geometry: {coordinates: number[]} };

export async function GET(request: Request) {
  const input = new URL(request.url).searchParams.get("q")?.trim() ?? "";
  if (input.length < 3 || input.length > 150) return NextResponse.json([]);
  const query = input.replace(/(\d+)րդ\s/gu, "$1-րդ ").replace(/\s+(?:տուն|շենք)\s+/giu," ");
  const nameOnly = /^[\p{L}-]+$/u.test(query);
  const simple = /^[\p{L}-]+(?:\s+(?:փողոց|պողոտա|street|ул\.?))?(?:\s+\d+[\d/]*)?$/iu.test(query);
  const number = query.match(/\s(\d+[\d/]*)$/)?.[1];
  const first = query.split(/[ ,]+/)[0].toLowerCase();
  const numbered = query.match(/^(.+?)[, ]+(\d+-(?:րդ|ին)) փողոց/iu);
  const explicit = numbered?.[1] || (query.includes(",") ? query.split(",")[0] : "");
  async function search(q: string) {
    const params = new URLSearchParams({q, limit:"20", lat:"40.18", lon:"44.51",
      bbox: simple && !nameOnly ? "44.35,40.07,44.66,40.28" : "43.4,38.8,46.7,41.4"});
    if (/^[a-z]/i.test(query)) params.set("lang","en");
    const response = await fetch("https://photon.komoot.io/api/?" + params, {
      signal: AbortSignal.timeout(4500), next:{revalidate:86400},
      headers:{"User-Agent":"ChupabooApp/1.0 (https://www.chupaboo.com)"},
    });
    if (!response.ok) return [];
    const {features}: {features:Feature[]} = await response.json();
    const results = new Map<string,{label:string;lat:number;lon:number;rank:number;settlement?:string}>();
    for (const {properties:p,geometry} of features) {
      const [lon,lat] = geometry.coordinates;
      if (nameOnly && p.countrycode === "AM" && ["city","town","village","hamlet"].includes(p.type)
          && p.name?.toLowerCase().startsWith(first)) {
        const label = [p.name, p.state].filter(Boolean).join(", ");
        results.set(label.toLowerCase(), {label,lat,lon,settlement:p.name,
          rank:p.name.toLowerCase() === first ? -1 : 1});
        continue;
      }
      const city = p.city || p.locality;
      if (p.countrycode !== "AM" || !city || !Number.isFinite(lat) || !Number.isFinite(lon)) continue;
      const capital = /^(Երևան|Երեւան|Yerevan|Ереван)$/iu.test(city);
      if (simple && !capital) continue;
      const street = p.type === "street" ? p.name : p.street;
      if (!street || (number && p.housenumber && p.housenumber !== number)) continue;
      const road = street.startsWith(city+" ") ? street.slice(city.length+1) : street;
      if (explicit && city.toLowerCase() !== explicit.toLowerCase()) continue;
      if (numbered && !road.startsWith(numbered[2]+" ")) continue;
      const words = road.toLowerCase().split(/[\s.-]+/);
      if (simple && !/[а-яё]/iu.test(first) && !words.some(word=>word.startsWith(first))) continue;
      const label = city + ", " + road + (p.housenumber ? " "+p.housenumber : "");
      const rank = (number ? p.housenumber ? 0 : 2 : p.type === "street" ? 0 : 2) + (capital ? 0 : 1);
      if (!results.has(label.toLowerCase())) results.set(label.toLowerCase(),{label,lat,lon,rank});
    }
    const all = [...results.values()];
    const local = all.filter(item => !item.settlement && item.label.toLowerCase().startsWith(first+","));
    return (local.length ? local : all).sort((a,b)=>a.rank-b.rank).slice(0,5);
  }
  try {
    let suggestions = await search(query);
    if (!suggestions.length && number) suggestions = await search(query.replace(/\s[\d/]+$/,""));
    return NextResponse.json(suggestions);
  } catch {
    return NextResponse.json([]);
  }
}
