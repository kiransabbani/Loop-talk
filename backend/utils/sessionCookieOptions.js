export function sessionCookieOptions(env = process.env) {
  const isProduction = env.NODE_ENV === 'production' || env.RENDER === 'true';
  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'none' : 'strict',
    ...(isProduction ? { partitioned: true } : {}),
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/'
  };
}
