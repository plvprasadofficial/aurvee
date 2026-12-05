export function divisionPath(division) {
  const configuredPath = String(division?.link || '').trim();
  if (configuredPath) {
    if (/^(https?:|mailto:|tel:)/i.test(configuredPath)) return configuredPath;
    return configuredPath.startsWith('/') ? configuredPath : `/${configuredPath}`;
  }

  const slug = String(division?.slug || '').trim().replace(/^\/+|\/+$/g, '');
  return slug ? `/${slug}` : '/divisions';
}
