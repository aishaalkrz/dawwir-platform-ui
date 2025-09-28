export const environment = {
  production: false,
  apiBase: 'https://localhost:7160/api'
};



export function fileUrl(path?: string | null): string {
  if (!path) return '/icons/user.svg';                       // fallback
  if (/^https?:\/\//i.test(path)) return path;               // أصلاً مطلق

  // اشتقّ origin من apiBase = https://localhost:7160/api  →  https://localhost:7160
  const origin = new URL(environment.apiBase).origin;
  // ضمّن السلاش إذا الناقل نسبي مثل "/uploads/..."
  return `${origin}${path.startsWith('/') ? '' : '/'}${path}`;
}