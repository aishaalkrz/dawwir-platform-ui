export const environment = {
  production: false,
  apiBase: 'https://localhost:7160/api'
};



export function fileUrl(path?: string | null): string {
  if (!path) return '/icons/user.svg';                       
  if (/^https?:\/\//i.test(path)) return path;               

  const origin = new URL(environment.apiBase).origin;
  return `${origin}${path.startsWith('/') ? '' : '/'}${path}`;
}


export const signalR = {
  hubUrl: 'https://localhost:7160/hubs/notifications',
};