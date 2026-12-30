export function isTrustedOrigin(origin, allowedOrigins) {
  return !origin || allowedOrigins.includes(origin);
}
