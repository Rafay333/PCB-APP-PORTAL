/**
 * Official 16 PCB regions (per PCB org chart).
 * Excel may use short names — see aliases.
 */
export type PcbRegionDef = {
  code: string;
  name: string;
  aliases: string[];
};

export const PCB_REGIONS: PcbRegionDef[] = [
  { code: 'QUETTA', name: 'Quetta', aliases: ['Quetta'] },
  { code: 'DERA_MURAD_JAMALI', name: 'Dera Murad Jamali', aliases: ['Dera Murad Jamali', 'DM Jamali', 'D.M. Jamali'] },
  { code: 'KARACHI', name: 'Karachi', aliases: ['Karachi'] },
  { code: 'HYDERABAD', name: 'Hyderabad', aliases: ['Hyderabad'] },
  { code: 'LARKANA', name: 'Larkana', aliases: ['Larkana'] },
  { code: 'MULTAN', name: 'Multan', aliases: ['Multan'] },
  { code: 'BAHAWALPUR', name: 'Bahawalpur', aliases: ['Bahawalpur'] },
  { code: 'LAHORE', name: 'Lahore', aliases: ['Lahore'] },
  { code: 'FAISALABAD', name: 'Faisalabad', aliases: ['Faisalabad'] },
  { code: 'RAWALPINDI', name: 'Rawalpindi', aliases: ['Rawalpindi'] },
  { code: 'ISLAMABAD', name: 'Islamabad', aliases: ['Islamabad'] },
  { code: 'SIALKOT', name: 'Sialkot', aliases: ['Sialkot'] },
  { code: 'PESHAWAR', name: 'Peshawar', aliases: ['Peshawar'] },
  { code: 'ABBOTTABAD', name: 'Abbottabad', aliases: ['Abbottabad'] },
  { code: 'FATA', name: 'FATA', aliases: ['FATA', 'Fata'] },
  {
    code: 'AJK',
    name: 'Azad Jammu Kashmir (AJK)',
    aliases: ['AJK', 'Azad Jammu Kashmir', 'Azad Jammu Kashmir (AJK)'],
  },
];

const aliasMap = new Map<string, PcbRegionDef>();
for (const r of PCB_REGIONS) {
  for (const a of r.aliases) {
    aliasMap.set(a.trim().toLowerCase(), r);
  }
  aliasMap.set(r.name.trim().toLowerCase(), r);
  aliasMap.set(r.code.trim().toLowerCase(), r);
}

/** Normalize spreadsheet / UI label to official region. */
export function resolvePcbRegion(raw: string): PcbRegionDef | null {
  const key = raw.trim().toLowerCase();
  if (!key) return null;
  return aliasMap.get(key) ?? null;
}

export const PCB_REGION_COUNT = PCB_REGIONS.length;