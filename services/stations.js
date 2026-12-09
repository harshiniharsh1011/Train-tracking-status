/**
 * Station coordinates for autocomplete and live 3D map route plotting.
 */
import { CHENNAI_SUBURBAN_STATION_CODES } from "./suburban.js";

export const STATIONS = [
  { code: "NDLS", name: "New Delhi", state: "Delhi", lat: 28.6429, lng: 77.2191 },
  { code: "DLI", name: "Old Delhi", state: "Delhi", lat: 28.6619, lng: 77.2280 },
  { code: "NZM", name: "Hazrat Nizamuddin", state: "Delhi", lat: 28.5878, lng: 77.2510 },
  { code: "ANVT", name: "Anand Vihar Terminal", state: "Delhi", lat: 28.6498, lng: 77.3156 },
  { code: "MMCT", name: "Mumbai Central", state: "Maharashtra", lat: 18.9696, lng: 72.8194 },
  { code: "BCT", name: "Mumbai Central", state: "Maharashtra", lat: 18.9696, lng: 72.8194 },
  { code: "CSMT", name: "Chhatrapati Shivaji Maharaj Terminus", state: "Maharashtra", lat: 18.9398, lng: 72.8355 },
  { code: "LTT", name: "Lokmanya Tilak Terminus", state: "Maharashtra", lat: 19.0699, lng: 72.8913 },
  { code: "BDTS", name: "Bandra Terminus", state: "Maharashtra", lat: 19.0626, lng: 72.8407 },
  { code: "BVI", name: "Borivali", state: "Maharashtra", lat: 19.2291, lng: 72.8573 },
  { code: "DR", name: "Dadar", state: "Maharashtra", lat: 19.0183, lng: 72.8432 },
  { code: "TNA", name: "Thane", state: "Maharashtra", lat: 19.1860, lng: 72.9759 },
  { code: "KYN", name: "Kalyan Jn", state: "Maharashtra", lat: 19.2355, lng: 73.1305 },
  { code: "PUNE", name: "Pune Jn", state: "Maharashtra", lat: 18.5289, lng: 73.8744 },
  { code: "NGP", name: "Nagpur Jn", state: "Maharashtra", lat: 21.1520, lng: 79.0887 },
  { code: "BSL", name: "Bhusaval Jn", state: "Maharashtra", lat: 21.0455, lng: 75.7878 },
  { code: "MMR", name: "Manmad Jn", state: "Maharashtra", lat: 20.2516, lng: 74.4394 },
  { code: "NK", name: "Nashik Road", state: "Maharashtra", lat: 19.9476, lng: 73.8421 },
  { code: "SUR", name: "Solapur", state: "Maharashtra", lat: 17.6606, lng: 75.8931 },
  { code: "HWH", name: "Howrah Jn", state: "West Bengal", lat: 22.5839, lng: 88.3426 },
  { code: "SDAH", name: "Sealdah", state: "West Bengal", lat: 22.5675, lng: 88.3702 },
  { code: "KOAA", name: "Kolkata", state: "West Bengal", lat: 22.6012, lng: 88.3845 },
  { code: "SRC", name: "Santragachi Jn", state: "West Bengal", lat: 22.5836, lng: 88.2842 },
  { code: "ASN", name: "Asansol Jn", state: "West Bengal", lat: 23.6914, lng: 86.9746 },
  { code: "DGR", name: "Durgapur", state: "West Bengal", lat: 23.4954, lng: 87.3119 },
  { code: "NJP", name: "New Jalpaiguri", state: "West Bengal", lat: 26.6848, lng: 88.4424 },
  { code: "KGP", name: "Kharagpur Jn", state: "West Bengal", lat: 22.3396, lng: 87.3250 },
  { code: "MAS", name: "MGR Chennai Central", state: "Tamil Nadu", lat: 13.0827, lng: 80.2757 },
  { code: "MASS", name: "Chennai Central Suburban", state: "Tamil Nadu", lat: 13.0827, lng: 80.2757 },
  { code: "MS", name: "Chennai Egmore", state: "Tamil Nadu", lat: 13.0782, lng: 80.2614 },
  { code: "MSB", name: "Chennai Beach", state: "Tamil Nadu", lat: 13.0965, lng: 80.2923 },
  { code: "TBM", name: "Tambaram", state: "Tamil Nadu", lat: 12.9258, lng: 80.1180 },
  { code: "CGL", name: "Chengalpattu Jn", state: "Tamil Nadu", lat: 12.6930, lng: 79.9770 },
  { code: "AJJ", name: "Arakkonam Jn", state: "Tamil Nadu", lat: 13.0837, lng: 79.6697 },
  { code: "TRT", name: "Tiruttani", state: "Tamil Nadu", lat: 13.1830, lng: 79.6160 },
  { code: "VLCY", name: "Velachery", state: "Tamil Nadu", lat: 12.9750, lng: 80.2200 },
  { code: "AVD", name: "Avadi", state: "Tamil Nadu", lat: 13.1158, lng: 80.1019 },
  { code: "STMM", name: "St Thomas Mount", state: "Tamil Nadu", lat: 12.9941, lng: 80.1987 },
  { code: "CJ", name: "Kanchipuram", state: "Tamil Nadu", lat: 12.8355, lng: 79.7054 },
  { code: "TMLP", name: "Tirumalpur", state: "Tamil Nadu", lat: 12.8715, lng: 79.7079 },
  { code: "KPD", name: "Katpadi Jn", state: "Tamil Nadu", lat: 12.9718, lng: 79.1380 },
  { code: "SA", name: "Salem Jn", state: "Tamil Nadu", lat: 11.6708, lng: 78.1135 },
  { code: "ED", name: "Erode Jn", state: "Tamil Nadu", lat: 11.3283, lng: 77.7263 },
  { code: "CBE", name: "Coimbatore Jn", state: "Tamil Nadu", lat: 10.9969, lng: 76.9669 },
  { code: "MDU", name: "Madurai Jn", state: "Tamil Nadu", lat: 9.9195, lng: 78.1100 },
  { code: "TPJ", name: "Tiruchchirappalli Jn", state: "Tamil Nadu", lat: 10.7958, lng: 78.6856 },
  { code: "SBC", name: "KSR Bengaluru", state: "Karnataka", lat: 12.9781, lng: 77.5696 },
  { code: "YPR", name: "Yesvantpur Jn", state: "Karnataka", lat: 13.0239, lng: 77.5504 },
  { code: "SMVB", name: "SMVT Bengaluru", state: "Karnataka", lat: 12.9990, lng: 77.6410 },
  { code: "MYS", name: "Mysuru Jn", state: "Karnataka", lat: 12.3156, lng: 76.6458 },
  { code: "UBL", name: "Hubballi Jn", state: "Karnataka", lat: 15.3458, lng: 75.1436 },
  { code: "MAQ", name: "Mangaluru Central", state: "Karnataka", lat: 12.8634, lng: 74.8424 },
  { code: "SC", name: "Secunderabad Jn", state: "Telangana", lat: 17.4344, lng: 78.5013 },
  { code: "HYB", name: "Hyderabad Deccan", state: "Telangana", lat: 17.3914, lng: 78.4673 },
  { code: "KCG", name: "Kacheguda", state: "Telangana", lat: 17.3887, lng: 78.4995 },
  { code: "WL", name: "Warangal", state: "Telangana", lat: 17.9689, lng: 79.6130 },
  { code: "BZA", name: "Vijayawada Jn", state: "Andhra Pradesh", lat: 16.5186, lng: 80.6199 },
  { code: "VSKP", name: "Visakhapatnam", state: "Andhra Pradesh", lat: 17.7215, lng: 83.2896 },
  { code: "TPTY", name: "Tirupati", state: "Andhra Pradesh", lat: 13.6288, lng: 79.4192 },
  { code: "GDR", name: "Gudur Jn", state: "Andhra Pradesh", lat: 14.1489, lng: 79.8458 },
  { code: "NLR", name: "Nellore", state: "Andhra Pradesh", lat: 14.4533, lng: 79.9854 },
  { code: "OGL", name: "Ongole", state: "Andhra Pradesh", lat: 15.4989, lng: 80.0442 },
  { code: "ADI", name: "Ahmedabad Jn", state: "Gujarat", lat: 23.0265, lng: 72.6011 },
  { code: "BRC", name: "Vadodara Jn", state: "Gujarat", lat: 22.3107, lng: 73.1808 },
  { code: "ST", name: "Surat", state: "Gujarat", lat: 21.2049, lng: 72.8407 },
  { code: "VAPI", name: "Vapi", state: "Gujarat", lat: 20.3728, lng: 72.9096 },
  { code: "RJT", name: "Rajkot Jn", state: "Gujarat", lat: 22.3134, lng: 70.8022 },
  { code: "JP", name: "Jaipur Jn", state: "Rajasthan", lat: 26.9196, lng: 75.7878 },
  { code: "KOTA", name: "Kota Jn", state: "Rajasthan", lat: 25.2238, lng: 75.8808 },
  { code: "SWM", name: "Sawai Madhopur", state: "Rajasthan", lat: 26.0173, lng: 76.3565 },
  { code: "JU", name: "Jodhpur Jn", state: "Rajasthan", lat: 26.2838, lng: 73.0226 },
  { code: "UDZ", name: "Udaipur City", state: "Rajasthan", lat: 24.5718, lng: 73.7000 },
  { code: "AII", name: "Ajmer Jn", state: "Rajasthan", lat: 26.4565, lng: 74.6377 },
  { code: "RTM", name: "Ratlam Jn", state: "Madhya Pradesh", lat: 23.3413, lng: 75.0504 },
  { code: "NAD", name: "Nagda Jn", state: "Madhya Pradesh", lat: 23.4570, lng: 75.4176 },
  { code: "BPL", name: "Bhopal Jn", state: "Madhya Pradesh", lat: 23.2687, lng: 77.4126 },
  { code: "RKMP", name: "Rani Kamalapati", state: "Madhya Pradesh", lat: 23.2296, lng: 77.4385 },
  { code: "ET", name: "Itarsi Jn", state: "Madhya Pradesh", lat: 22.6079, lng: 77.7647 },
  { code: "JBP", name: "Jabalpur", state: "Madhya Pradesh", lat: 23.1653, lng: 79.9502 },
  { code: "INDB", name: "Indore Jn", state: "Madhya Pradesh", lat: 22.7177, lng: 75.8685 },
  { code: "GWL", name: "Gwalior Jn", state: "Madhya Pradesh", lat: 26.2156, lng: 78.1818 },
  { code: "VGLJ", name: "Virangana Lakshmibai Jhansi", state: "Uttar Pradesh", lat: 25.4484, lng: 78.5562 },
  { code: "JHS", name: "Jhansi Jn", state: "Uttar Pradesh", lat: 25.4484, lng: 78.5562 },
  { code: "AGC", name: "Agra Cantt", state: "Uttar Pradesh", lat: 27.1578, lng: 77.9899 },
  { code: "MTJ", name: "Mathura Jn", state: "Uttar Pradesh", lat: 27.4754, lng: 77.6741 },
  { code: "CNB", name: "Kanpur Central", state: "Uttar Pradesh", lat: 26.4539, lng: 80.3510 },
  { code: "LKO", name: "Lucknow NR", state: "Uttar Pradesh", lat: 26.8318, lng: 80.9191 },
  { code: "PRYJ", name: "Prayagraj Jn", state: "Uttar Pradesh", lat: 25.4448, lng: 81.8300 },
  { code: "ALD", name: "Prayagraj Jn", state: "Uttar Pradesh", lat: 25.4448, lng: 81.8300 },
  { code: "BSB", name: "Varanasi Jn", state: "Uttar Pradesh", lat: 25.3268, lng: 82.9860 },
  { code: "DDU", name: "Pt DD Upadhyaya Jn", state: "Uttar Pradesh", lat: 25.2809, lng: 83.1197 },
  { code: "GKP", name: "Gorakhpur Jn", state: "Uttar Pradesh", lat: 26.7588, lng: 83.3812 },
  { code: "PNBE", name: "Patna Jn", state: "Bihar", lat: 25.6033, lng: 85.1376 },
  { code: "GAYA", name: "Gaya Jn", state: "Bihar", lat: 24.8035, lng: 84.9994 },
  { code: "DHN", name: "Dhanbad Jn", state: "Jharkhand", lat: 23.7905, lng: 86.4288 },
  { code: "RNC", name: "Ranchi", state: "Jharkhand", lat: 23.3526, lng: 85.3435 },
  { code: "TATA", name: "Tatanagar Jn", state: "Jharkhand", lat: 22.7689, lng: 86.1977 },
  { code: "BBS", name: "Bhubaneswar", state: "Odisha", lat: 20.2665, lng: 85.8436 },
  { code: "PURI", name: "Puri", state: "Odisha", lat: 19.8147, lng: 85.8390 },
  { code: "CTC", name: "Cuttack", state: "Odisha", lat: 20.4648, lng: 85.8995 },
  { code: "R", name: "Raipur Jn", state: "Chhattisgarh", lat: 21.2568, lng: 81.6296 },
  { code: "BSP", name: "Bilaspur Jn", state: "Chhattisgarh", lat: 22.0630, lng: 82.1670 },
  { code: "GHY", name: "Guwahati", state: "Assam", lat: 26.1823, lng: 91.7506 },
  { code: "ERS", name: "Ernakulam Jn", state: "Kerala", lat: 9.9693, lng: 76.2906 },
  { code: "TVC", name: "Thiruvananthapuram Central", state: "Kerala", lat: 8.4875, lng: 76.9525 },
  { code: "CLT", name: "Kozhikode", state: "Kerala", lat: 11.2474, lng: 75.7804 },
  { code: "TCR", name: "Thrissur", state: "Kerala", lat: 10.5142, lng: 76.2087 },
  { code: "CDG", name: "Chandigarh", state: "Chandigarh", lat: 30.7016, lng: 76.8213 },
  { code: "UMB", name: "Ambala Cantt Jn", state: "Haryana", lat: 30.3375, lng: 76.8294 },
  { code: "ASR", name: "Amritsar Jn", state: "Punjab", lat: 31.6331, lng: 74.8672 },
  { code: "LDH", name: "Ludhiana Jn", state: "Punjab", lat: 30.9120, lng: 75.8481 },
  { code: "JAT", name: "Jammu Tawi", state: "Jammu & Kashmir", lat: 32.7059, lng: 74.8797 },
  { code: "MAO", name: "Madgaon Jn", state: "Goa", lat: 15.2683, lng: 73.9699 },
  { code: "DDN", name: "Dehradun", state: "Uttarakhand", lat: 30.3143, lng: 78.0334 },
  { code: "HW", name: "Haridwar", state: "Uttarakhand", lat: 29.9482, lng: 78.1558 },
];

const byCode = new Map(STATIONS.map((s) => [s.code.toUpperCase(), s]));

function normalizeName(name) {
  return String(name || "")
    .toUpperCase()
    .replace(/\b(JN|JUNCTION|TERMINUS|TERMINAL|CANTT|CENTRAL|CITY|ROAD|TOWN|RAILWAY|STATION|MGR|KSR|PT|DR|SHIVAJI|MAHARAJ)\b/g, "")
    .replace(/[^A-Z0-9]/g, "")
    .trim();
}

const byNormalizedName = new Map();
for (const s of STATIONS) {
  const key = normalizeName(s.name);
  if (key && !byNormalizedName.has(key)) byNormalizedName.set(key, s);
}

const suburbanStations = STATIONS.filter((station) =>
  CHENNAI_SUBURBAN_STATION_CODES.has(station.code)
);

export function findStationCoords(nameOrCode) {
  if (!nameOrCode) return null;
  const raw = String(nameOrCode).trim().toUpperCase();
  if (byCode.has(raw)) return byCode.get(raw);

  const norm = normalizeName(raw);
  if (!norm) return null;
  if (byNormalizedName.has(norm)) return byNormalizedName.get(norm);

  for (const [k, s] of byNormalizedName.entries()) {
    if (norm.includes(k) || k.includes(norm)) return s;
  }
  return null;
}

export function searchStations(query, limit = 12) {
  const q = String(query || "").trim().toLowerCase();
  if (!q) return suburbanStations.slice(0, limit);
  const scored = [];
  for (const s of suburbanStations) {
    const code = s.code.toLowerCase();
    const name = s.name.toLowerCase();
    const state = s.state.toLowerCase();
    let score = 0;
    if (code === q) score = 100;
    else if (code.startsWith(q)) score = 80;
    else if (name.startsWith(q)) score = 60;
    else if (name.includes(q)) score = 40;
    else if (state.includes(q)) score = 20;
    if (score > 0) scored.push({ s, score });
  }
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((x) => x.s);
}
