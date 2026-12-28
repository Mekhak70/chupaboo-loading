export function deliveryFee(total: number, distance: number) {
  if (!Number.isFinite(distance) || distance < 0 || distance > 500)
    throw Error("Առաքման հեռավորությունը չի որոշվել։");
  return total >= 20000
    ? distance <= 10
      ? 0
      : Math.ceil((distance - 10) / 5) * 500
    : 1000 + Math.max(0, Math.ceil((distance - 5) / 5)) * 500;
}

type Place = {
  lat: string;
  lon: string;
  class: string;
  address?: Record<string, string>;
};

const normalize = (text: string) => text.toLowerCase().replace(/եւ/g, "և").trim();
const yerevan = /^(երևան|yerevan|erevan|ереван)$/u;

async function findStreet(query: string, locality: string) {
  const target = new URL("https://nominatim.openstreetmap.org/search");
  const language = /[ա-ֆԱ-Ֆ]/u.test(locality) ? "hy" : /[а-яё]/iu.test(locality) ? "ru" : "en";
  target.search = new URLSearchParams({
    q: query, format: "json", countrycodes: "am", limit: "8",
    addressdetails: "1", "accept-language": language,
  }).toString();
  const response = await fetch(target, {
    headers: { "User-Agent": "ChupabooApp/1.0 (https://www.chupaboo.com)" },
    signal: AbortSignal.timeout(10000),
    next: { revalidate: 86400 },
  });
  if (!response.ok) throw Error("Հասցեի որոնումը ժամանակավորապես հասանելի չէ։");
  const places: Place[] = await response.json();
  const numberedStreet = query.match(/(?:^|[ ,])(\d+)-(?:րդ|ին) փողոց/u);
  const matches = places.filter(place => {
    const details = place.address;
    if (!details || !place.lat || !place.lon || place.class === "boundary" ||
        !(details.road || place.class === "highway" || details.house_number)) return false;
    if (numberedStreet && !query.includes("նրբ") &&
        details.road?.split(" ").slice(-2).join(" ") !== numberedStreet[0].trim()) return false;
    if (yerevan.test(normalize(locality)))
      return details["ISO3166-2-lvl4"] === "AM-ER" || yerevan.test(normalize(details.city || ""));
    return [details.city, details.town, details.village, details.hamlet, details.municipality]
      .some(name => name && normalize(name) === normalize(locality));
  });
  const number = query.match(/(?:^|\s)(\d+(?:\/\d+)?)(?=,|$)/u)?.[1];
  return matches.find(place => number && place.address?.house_number === number)
    ?? matches.find(place => !place.address?.house_number);
}

async function resolveStreet(street: string) {
  const parts = street.replace(/^(?:քաղաք|գյուղ|ք\.|գ\.|г\.|с\.)\s*/iu, "")
    .split(/\s*[,;]\s*/).filter(Boolean);
  if (parts.length > 1 && !/^[0-9/ -]+$/.test(parts[1]) && !/\d/.test(parts[0])) {
    // An explicit settlement must never fall back to a different city.
    return findStreet(parts.join(", "), parts[0]);
  }
  const line = parts.join(" ");
  const numbered = line.match(/^([\p{L} -]+?) (\d+-(?:րդ|ին) փողոց.*)$/u);
  if (numbered) return findStreet(numbered[1] + ", " + numbered[2], numbered[1]);
  const prefix = line.match(/^(\p{L}+)\s+(\p{L}.*)$/u);
  if (prefix && !/^(?:փողոց|փող|փ\.|պողոտա|street|st\.?|avenue|улица|ул\.?)($|\s)/iu.test(prefix[2])) {
    // Without a comma the first word may also be part of a street name.
    const match = await findStreet(prefix[1] + ", " + prefix[2], prefix[1]);
    if (match || yerevan.test(normalize(prefix[1]))) return match;
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
  return findStreet(line + ", Yerevan", "Yerevan");
}

export async function drivingDistance(address: string): Promise<number> {
  // Unit and entrance details belong on the order, not in the map lookup.
  const street = address.replace(/(?:^|[\s,;]+)(?:բնակարան|բն\.?|մուտք|հարկ|apt\.?|apartment|кв\.?|подъезд|этаж)\s*[:№#-]?\s*\d[\s\S]*$/iu, "")
    .replace(/\s+/g, " ").trim()
    .replace(/(\d+)\s*[-֊]?\s*(?:րդ|ին)?\s+փողոց(?=\s|,|$)/giu,
      (_, n) => n + (n === "1" ? "-ին" : "-րդ") + " փողոց")
    .replace(/[, ]+(?:տուն|շենք)\s*[:№#-]?\s*(?=\d)/giu, " ");
  if (street.length < 3) throw Error("Հասցեն չի գտնվել։");
  let place = await resolveStreet(street);
  const road = street.replace(/[, ]+\d+(?:\/\d+)?[ա-ֆa-z]?$/iu, "");
  if (!place && road !== street && road.length >= 3) {
    await new Promise(resolve => setTimeout(resolve, 1000));
    place = await resolveStreet(road);
  }
  const lat = Number(place?.lat), lon = Number(place?.lon);
  if (!Number.isFinite(lat) || !Number.isFinite(lon))
    throw Error("Հասցեն չի գտնվել։ Նշիր քաղաքը և փողոցի անունը։");
  return distanceToPoint(lat, lon);
}

export async function distanceToPoint(lat: number, lon: number) {
  if (!Number.isFinite(lat) || !Number.isFinite(lon) ||
      lat < 38.8 || lat > 41.4 || lon < 43.4 || lon > 46.7)
    throw Error("INVALID_POINT");
  const route = await fetch(
    `https://router.project-osrm.org/route/v1/driving/44.488427,40.195059;${lon},${lat}?overview=false`,
    { signal: AbortSignal.timeout(10000), next: { revalidate: 86400 } },
  );
  if (!route.ok)
    throw Error(
      "Երթուղին չի հաշվարկվել։ Փորձիր կրկին կամ ընտրիր ինքնուրույն վերցնելը։",
    );
  const result = await route.json();
  const distance = Number(result.routes?.[0]?.distance) / 1000;
  if (result.code !== "Ok" || !Number.isFinite(distance) || distance <= 0)
    throw Error("Երթուղին չի հաշվարկվել։");
  return distance;
}
