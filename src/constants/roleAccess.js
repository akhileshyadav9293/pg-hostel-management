export const roleAccess = {
  'property-admin': {
    homePath: '/',
    paths: ['*'],
  },
  'property-manager': {
    homePath: '/',
    paths: [
      '/',
      '/properties',
      '/rooms-beds',
      '/residents',
      '/bookings',
      '/check-in-out',
      '/billing',
      '/payments',
      '/expenses',
      '/complaints',
      '/visitors',
      '/attendance',
      '/mess',
      '/inventory',
      '/agreements',
      '/reports',
      '/notifications',
    ],
  },
  staff: {
    homePath: '/',
    paths: [
      '/',
      '/properties',
      '/rooms-beds',
      '/residents',
      '/bookings',
      '/check-in-out',
      '/complaints',
      '/visitors',
      '/attendance',
      '/mess',
      '/inventory',
      '/notifications',
    ],
  },
  resident: {
    homePath: '/resident-portal',
    paths: ['/resident-portal', '/complaints', '/notifications'],
  },
};

export function getCurrentRoleId() {
  const roleId =
    window.sessionStorage.getItem('hpm-role') ??
    window.localStorage.getItem('hpm-role');
  return Object.hasOwn(roleAccess, roleId) ? roleId : 'property-admin';
}

export function getRoleHomePath(roleId) {
  return roleAccess[roleId]?.homePath ?? roleAccess['property-admin'].homePath;
}

export function canAccessPath(roleId, pathname) {
  if (pathname === '/404') return true;

  const access = roleAccess[roleId] ?? roleAccess['property-admin'];
  return access.paths.some(
    (path) =>
      path === '*' ||
      path === pathname ||
      (path !== '/' && pathname.startsWith(`${path}/`)),
  );
}
