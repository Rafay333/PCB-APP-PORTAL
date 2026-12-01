import sharp from 'sharp';

export type StampPlace = {
  latitude?: number | null;
  longitude?: number | null;
  action: 'Check-in' | 'Check-out';
  when?: Date;
};

type Place = { city: string; address: string };

function xml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function clip(value: string, max: number): string {
  const text = value.replace(/\s+/g, ' ').trim();
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

function pakistanClock(when: Date): string {
  const local = new Date(when.getTime() + 5 * 60 * 60 * 1000);
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const dd = String(local.getUTCDate()).padStart(2, '0');
  const mm = String(local.getUTCMonth() + 1).padStart(2, '0');
  const yyyy = local.getUTCFullYear();
  const hours24 = local.getUTCHours();
  const ampm = hours24 >= 12 ? 'PM' : 'AM';
  const hours = hours24 % 12 || 12;
  const min = String(local.getUTCMinutes()).padStart(2, '0');
  return `${days[local.getUTCDay()]}, ${dd}/${mm}/${yyyy} ${String(hours).padStart(2, '0')}:${min} ${ampm} GMT+05:00`;
}

async function reverseGeocode(latitude: number, longitude: number): Promise<Place | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4000);
  try {
    const lat = latitude.toFixed(6);
    const lng = longitude.toFixed(6);
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&addressdetails=1&accept-language=en`;
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'PCB-Smart-Employee/1.0 (attendance photo stamp)',
        'Accept-Language': 'en',
      },
    });
    if (!response.ok) return null;
    const json = (await response.json()) as {
      display_name?: string;
      address?: Record<string, string | undefined>;
    };
    const address = json.address ?? {};
    const city = address.city || address.town || address.village || address.county || address.state || '';
    const country = address.country || '';
    const cityLine = [city, country].filter(Boolean).join(', ');
    return {
      city: cityLine || 'Location unavailable',
      address: json.display_name?.trim() || 'Address unavailable',
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function mapTile(latitude: number, longitude: number): Promise<Buffer | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4000);
  try {
    const zoom = 16;
    const n = 2 ** zoom;
    const x = ((longitude + 180) / 360) * n;
    const latRad = (latitude * Math.PI) / 180;
    const y =
      ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n;
    const tileX = Math.min(n - 1, Math.max(0, Math.floor(x)));
    const tileY = Math.min(n - 1, Math.max(0, Math.floor(y)));
    const url = `https://tile.openstreetmap.org/${zoom}/${tileX}/${tileY}.png`;
    const response = await fetch(url, {
      signal: controller.signal,
      headers: { 'User-Agent': 'PCB-Smart-Employee/1.0 (attendance photo stamp)' },
    });
    if (!response.ok) return null;
    const bytes = Buffer.from(await response.arrayBuffer());
    return bytes.length ? bytes : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function barSvg(width: number, height: number, lines: string[], textX: number): Buffer {
  const sizes = [26, 18, 18, 18, 16];
  const weights = [700, 400, 700, 400, 400];
  let y = 34;
  const text = lines
    .map((line, index) => {
      const piece = `<text x="${textX}" y="${y}" fill="${index === 0 || index === 2 ? '#FFFFFF' : '#ECF0F4'}" font-size="${sizes[index]}" font-weight="${weights[index]}" font-family="Segoe UI, Arial, sans-serif">${xml(clip(line, index === 1 ? 78 : 64))}</text>`;
      y += index === 0 ? 34 : 26;
      return piece;
    })
    .join('');
  const svg = `<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg"><rect width="100%" height="100%" fill="rgba(16,20,24,0.72)"/>${text}</svg>`;
  return Buffer.from(svg);
}

/** Dark location bar on the bottom of the attendance photo, same idea as SmartSWM. */
export async function stampAttendancePhoto(filePath: string, place: StampPlace): Promise<Buffer> {
  const when = place.when ?? new Date();
  const hasGps =
    place.latitude != null &&
    place.longitude != null &&
    Number.isFinite(place.latitude) &&
    Number.isFinite(place.longitude);

  const [located, tile] = hasGps
    ? await Promise.all([
        reverseGeocode(place.latitude as number, place.longitude as number),
        mapTile(place.latitude as number, place.longitude as number),
      ])
    : [null, null];

  const rotated = await sharp(filePath).rotate().jpeg({ quality: 90 }).toBuffer();
  const meta = await sharp(rotated).metadata();
  const width = meta.width ?? 1080;
  const height = meta.height ?? 1440;
  const barHeight = Math.round(Math.min(Math.max(width * 0.22, 168), height * 0.38));
  const pad = Math.round(14 * Math.min(Math.max(width / 1080, 0.7), 1.6));
  const mapSize = Math.min(barHeight - pad * 2, Math.round(128 * Math.min(Math.max(width / 1080, 0.7), 1.6)));
  const textX = pad + (tile ? mapSize + pad : 0);
  const latLong = hasGps
    ? `Lat ${(place.latitude as number).toFixed(6)}, Long ${(place.longitude as number).toFixed(6)}`
    : 'Lat unavailable, Long unavailable';
  const svg = barSvg(width, barHeight, [
    located?.city || 'Location unavailable',
    located?.address || 'Address unavailable',
    latLong,
    pakistanClock(when),
    `Note : ${place.action}`,
  ], textX);

  const layers: { input: Buffer; left: number; top: number }[] = [];
  if (tile) {
    const map = await sharp(tile).resize(mapSize, mapSize, { fit: 'cover' }).png().toBuffer();
    layers.push({ input: map, left: pad, top: height - barHeight + pad });
  }
  layers.push({ input: svg, left: 0, top: height - barHeight });

  return sharp(rotated).composite(layers).jpeg({ quality: 86 }).toBuffer();
}
