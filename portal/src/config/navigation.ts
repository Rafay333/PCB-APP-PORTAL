export type NavItem = {
  to: string;
  label: string;
  icon: string;
  superOnly?: boolean;
  adminOnly?: boolean;
  end?: boolean;
};

export const mainNav: NavItem[] = [
  { to: '/', label: 'Dashboard', icon: 'bi-speedometer2', end: true },
  { to: '/regions', label: 'Regions', icon: 'bi-map', superOnly: true },
  { to: '/districts', label: 'Districts', icon: 'bi-pin-map', adminOnly: true },
  { to: '/venues', label: 'Venues', icon: 'bi-geo-alt', superOnly: true },
  { to: '/users', label: 'HR / Staff', icon: 'bi-people' },
  { to: '/attendance', label: 'Attendance', icon: 'bi-calendar-check' },
  { to: '/faces', label: 'Face gallery', icon: 'bi-person-bounding-box' },
];

export const settingsNav: NavItem[] = [
  { to: '/users', label: 'Users & access', icon: 'bi-person-badge', end: true },
];

export type PageMeta = {
  kicker?: string;
  title: string;
  lead: string;
};

export const pageMeta: Record<string, PageMeta> = {
  '/': {
    kicker: 'Operations overview',
    title: 'Dashboard',
    lead: 'Regional ground staff — attendance, HR, and face enrollment.',
  },
  '/regions': {
    kicker: 'National coverage',
    title: 'Regions',
    lead: 'Sixteen official PCB regions on the ground staff register.',
  },
  '/districts': {
    kicker: 'Regional coverage',
    title: 'Districts',
    lead: 'Districts belong to a region. Staff choose one of these after the region and venue.',
  },
  '/venues': {
    kicker: 'Ground directory',
    title: 'Venues & grounds',
    lead: 'Sports complexes and grounds linked to each region.',
  },
  '/users': {
    kicker: 'Workforce register',
    title: 'HR / Staff',
    lead: 'Filter by role and manager. CNIC is the unique key for mobile login.',
  },
  '/users/new': {
    kicker: 'New profile',
    title: 'Add staff member',
    lead: 'Assign region, venue, district, manager, and issue an initial password.',
  },
  '/attendance': {
    kicker: 'Field operations',
    title: 'Daily attendance',
    lead: 'Live board of every employee and the attendance stored for that day: check-in, check-out, enrolled face, and the face captured at the mark.',
  },
  '/faces': {
    kicker: 'Biometric registry / Mobile attendance',
    title: 'Face gallery',
    lead: 'View and verify enrolled employee face records for mobile attendance.',
  },
  '/import': {
    kicker: 'Data load',
    title: 'Import ground staff',
    lead: 'Load the Regional Ground Staff spreadsheet into the register.',
  },
};

export function getPageMeta(pathname: string): PageMeta {
  if (pathname.startsWith('/users/') && pathname !== '/users/new') {
    return {
      kicker: 'Edit profile',
      title: 'Edit staff member',
      lead: pageMeta['/users/new'].lead,
    };
  }
  return pageMeta[pathname] ?? { title: 'PCB Smart Employee', lead: '' };
}
