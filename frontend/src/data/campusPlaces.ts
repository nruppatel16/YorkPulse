// Places on York's Keele campus that people can meet at.
// Positions are the middle of each building in OpenStreetMap (© OpenStreetMap contributors, ODbL).
// The codes are York's own building codes, as on a class schedule.

export interface CampusPlace {
  name: string;
  /** York's building code, or null for a place without one. */
  code: string | null;
  /** What York U Sim, the 3D campus, calls this place in a link. Null if it isn't in there. */
  go: string | null;
  lat: number;
  lng: number;
  /** Other names people use for it. */
  also?: string[];
}

export const campusPlaces: CampusPlace[] = [
  { name: "Accolade East", code: "ACE", go: "ACE", lat: 43.77285, lng: -79.49986 },
  { name: "Accolade West", code: "ACW", go: "ACW", lat: 43.77251, lng: -79.50251 },
  { name: "Atkinson", code: "ATK", go: "ATK", lat: 43.77108, lng: -79.50239 },
  { name: "Behavioural Science Building", code: "BSB", go: "BSB", lat: 43.77357, lng: -79.50376, also: ["Behavioural Sciences Building", "Behavioural Sciences"] },
  { name: "Bennett Centre for Student Services", code: "BCS", go: "BCS", lat: 43.77218, lng: -79.49836, also: ["Bennett Centre"] },
  { name: "Bergeron Centre", code: "BRG", go: "BRG", lat: 43.7722, lng: -79.50659, also: ["Bergeron"] },
  { name: "Bethune College", code: "BC", go: "BC", lat: 43.77314, lng: -79.509, also: ["Norman Bethune College"] },
  { name: "Bethune Residence", code: "BR", go: "BR", lat: 43.77315, lng: -79.50845, also: ["Norman Bethune Residence", "Bethune College Residence"] },
  { name: "Calumet College", code: "CC", go: "CC", lat: 43.77281, lng: -79.50957 },
  { name: "Calumet Residence", code: "CR", go: "CR", lat: 43.77234, lng: -79.50971, also: ["Calumet College Residence"] },
  { name: "Central Square", code: "CSQ", go: "CSQ", lat: 43.77256, lng: -79.50473 },
  { name: "Centre for Film and Theatre", code: "CFT", go: "CFT", lat: 43.7727, lng: -79.5012 },
  { name: "Chemistry Building", code: "CB", go: "CB", lat: 43.77341, lng: -79.50782 },
  { name: "Curtis Lecture Halls", code: "CLH", go: "CLH", lat: 43.77317, lng: -79.50519, also: ["Curtis"] },
  { name: "Dahdaleh Building", code: "DB", go: "DB", lat: 43.77126, lng: -79.50073, also: ["Victor Phillip Dahdaleh Building", "TEL Building"] },
  { name: "Farquharson Life Sciences", code: "FRQ", go: "FRQ", lat: 43.7742, lng: -79.50444, also: ["Farquharson"] },
  { name: "First Student Centre", code: "FSC", go: "FSC", lat: 43.77389, lng: -79.50295, also: ["Student Centre"] },
  { name: "Founders College", code: "FC", go: "FC", lat: 43.77589, lng: -79.50329 },
  { name: "Goldfarb Centre for Fine Arts", code: "CFA", go: "CFA", lat: 43.77206, lng: -79.50212 },
  { name: "Goldfarb Gallery", code: null, go: "Gallery", lat: 43.77291, lng: -79.50058, also: ["Joan and Martin Goldfarb Gallery"] },
  { name: "Health, Nursing and Environmental Studies", code: "HNE", go: "HNE", lat: 43.77134, lng: -79.50474, also: ["HNES Building", "HNES"] },
  { name: "Kaneff Tower", code: "KT", go: "KT", lat: 43.77486, lng: -79.50002 },
  { name: "Lassonde Building", code: "LAS", go: "LAS", lat: 43.77392, lng: -79.50526, also: ["Lassonde Engineering Building"] },
  { name: "Life Sciences Building", code: "LSB", go: "LSB", lat: 43.77413, lng: -79.5079 },
  { name: "McEwen Graduate Study & Research Building", code: "MB", go: "MB", lat: 43.77405, lng: -79.49723, also: ["McEwen Building"] },
  { name: "McLaughlin College", code: "MC", go: "MC", lat: 43.77675, lng: -79.50257 },
  { name: "Osgoode Hall Law School", code: "IKB", go: "IKB", lat: 43.77075, lng: -79.50453, also: ["Ignat Kaneff Building", "Osgoode"] },
  { name: "Petrie Science & Engineering", code: "PSE", go: "PSE", lat: 43.77364, lng: -79.50694, also: ["Carswell Observatory", "Petrie"] },
  { name: "Pond Road Residence", code: "PON", go: "PON", lat: 43.77048, lng: -79.5017, also: ["The Pond Road Residence"] },
  { name: "Ross Building", code: "R", go: "R", lat: 43.77272, lng: -79.50412 },
  { name: "School of Continuing Studies", code: "SCS", go: "SCS", lat: 43.77132, lng: -79.49768 },
  { name: "Schulich School of Business", code: "SSB", go: "SSB", lat: 43.77341, lng: -79.49849, also: ["Seymour Schulich Building", "Schulich"] },
  { name: "Scott Library", code: "SCL", go: "SCL", lat: 43.77243, lng: -79.50555, also: ["Scott"] },
  { name: "Second Student Centre", code: "SSC", go: "SSC", lat: 43.77145, lng: -79.5035 },
  { name: "Steacie Science Library", code: "STL", go: "STL", lat: 43.77374, lng: -79.50602, also: ["Steacie Library", "Steacie"] },
  { name: "Stedman Lecture Halls", code: "SLH", go: "SLH", lat: 43.77439, lng: -79.50316, also: ["Stedman"] },
  { name: "Stong College", code: "SC", go: "SC", lat: 43.77271, lng: -79.50847 },
  { name: "Stong Residence", code: "SR", go: "SR", lat: 43.77245, lng: -79.5086, also: ["Stong College Residence"] },
  { name: "Tait McKenzie Centre", code: "TM", go: "TM", lat: 43.77449, lng: -79.5096, also: ["Tait McKenzie", "Tait"] },
  { name: "Tatham Hall", code: "TH", go: "TH", lat: 43.77711, lng: -79.50227, also: ["Tatham Hall Residence"] },
  { name: "The Common", code: null, go: "Common", lat: 43.77377, lng: -79.50215, also: ["Harry Arthurs Common"] },
  { name: "Toronto Track & Field Centre", code: "TFC", go: "TFC", lat: 43.77665, lng: -79.50685, also: ["Track and Field Centre"] },
  { name: "Vanier College", code: "VC", go: "VC", lat: 43.77553, lng: -79.50223 },
  { name: "Vanier Residence", code: "VR", go: "VR", lat: 43.77541, lng: -79.50272, also: ["Vanier College Residence"] },
  { name: "Vari Hall", code: "VH", go: "VH", lat: 43.77267, lng: -79.50338 },
  { name: "William Small Centre", code: "WSC", go: "WSC", lat: 43.77298, lng: -79.50734 },
  { name: "Winters College", code: "WC", go: "WC", lat: 43.77624, lng: -79.50225 },
  { name: "Winters Residence", code: "WR", go: "WR", lat: 43.77649, lng: -79.50123, also: ["Winters College Residence"] },
  { name: "York Lanes", code: "YL", go: "YL", lat: 43.77432, lng: -79.50155, also: ["York Lanes Mall"] },
  { name: "York Lions Stadium", code: null, go: "YLS", lat: 43.77524, lng: -79.50666, also: ["York Lions stadium field"] },
  { name: "York University Station", code: null, go: "YUS", lat: 43.7741, lng: -79.50028, also: ["York U Station", "York University subway"] },
  { name: "Sobeys Stadium", code: null, go: null, lat: 43.77162, lng: -79.5121, also: ["Aviva Centre", "Tennis Canada"] },
  { name: "Canlan Ice Sports", code: null, go: null, lat: 43.77452, lng: -79.51383, also: ["Ice Gardens"] },
  { name: "Pioneer Village Station", code: null, go: null, lat: 43.77797, lng: -79.51205 },
];

/** Indoor places with a lot of people around, for meeting someone you don't know yet. */
export const busyPlaces = ["York Lanes", "First Student Centre", "Central Square", "Scott Library", "Vari Hall"].map(
  (name) => campusPlaces.find((place) => place.name === name)!
);

/** How a place is written in a post: "Vari Hall (VH)". */
export function placeLabel(place: CampusPlace): string {
  return place.code ? `${place.name} (${place.code})` : place.name;
}

const plain = (text: string) =>
  ` ${text
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()} `;

// Longest first, so "Stong Residence" isn't taken for a shorter name inside it
const names = campusPlaces
  .flatMap((place) => [place.name, ...(place.also ?? [])].map((name) => ({ place, key: plain(name) })))
  .sort((a, b) => b.key.length - a.key.length);

// "Scott" or "The Common" can also be part of something else, like "Scott's place" or "the common room"
const isOneWord = (key: string) => key.replace(/^ the /, " ").trim().split(" ").length === 1;

/** The first part of what someone typed, without "near", "the" and so on, or a room number. */
const firstPart = (text: string) =>
  plain(text.split(/[,(]/)[0])
    .replace(/^( (near|at|in|inside|outside|by|the))+ /, " ")
    .replace(/ \d+ $/, " ");

const byCode = new Map(campusPlaces.filter((place) => place.code).map((place) => [place.code!, place]));

/**
 * Finds the campus place in what someone typed: "Vari Hall (VH)", "Scott Library, 2nd floor" or "CLH 110".
 * Returns null when it names no place we know.
 */
export function findPlace(text: string | null | undefined): CampusPlace | null {
  if (!text) return null;
  const inBrackets = text.match(/\(([A-Z]{1,3})\)/);
  if (inBrackets && byCode.has(inBrackets[1])) return byCode.get(inBrackets[1])!;
  const said = plain(text);
  const first = firstPart(text);
  const named = names.find(({ key }) =>
    isOneWord(key) ? first === key.replace(/^ the /, " ") : said.includes(key)
  );
  if (named) return named.place;
  // A code on its own or with a room number. One letter is too easy to mix up with something else
  const code = text.match(/\b([A-Z]{2,3})(?=\s?[A-Z]?\d|\s*$)/);
  return (code && byCode.get(code[1])) || null;
}

/** Distance in metres. Good enough at the size of a campus. */
function metresBetween(lat1: number, lng1: number, lat2: number, lng2: number): number {
  return Math.hypot((lat1 - lat2) * 111_100, (lng1 - lng2) * 80_400);
}

/** The place a pin on the map belongs to, or null when none is within 60 metres. */
export function placeNear(lat: number, lng: number): CampusPlace | null {
  let best: CampusPlace | null = null;
  let distance = 60;
  for (const place of campusPlaces) {
    const metres = metresBetween(lat, lng, place.lat, place.lng);
    if (metres < distance) {
      best = place;
      distance = metres;
    }
  }
  return best;
}

/** Places that match what someone is typing, best first. */
export function searchPlaces(query: string): CampusPlace[] {
  const said = plain(query).trim();
  if (!said) return campusPlaces;
  const rank = (place: CampusPlace) => {
    const code = place.code?.toLowerCase();
    if (code === said) return 0;
    if (plain(place.name).startsWith(` ${said}`)) return 1;
    const words = [place.name, ...(place.also ?? [])].map(plain);
    if (words.some((word) => word.includes(` ${said}`))) return 2;
    if (code?.startsWith(said)) return 3;
    return words.some((word) => word.includes(said)) ? 4 : 9;
  };
  return campusPlaces
    .map((place) => ({ place, score: rank(place) }))
    .filter(({ score }) => score < 9)
    .sort((a, b) => a.score - b.score)
    .map(({ place }) => place);
}
