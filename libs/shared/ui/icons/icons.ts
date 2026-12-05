// Names and SVG geometry ported from Almohtaref ui/icons/icons.ts.
// Only used assets are served on demand; SVG markup is never included in the JS registry.
export const ICON_NAMES = ["add", "ban", "barChart", "bell", "bookmark", "bookmarkFilled", "briefcase", "building", "calendar", "check", "chevronDown", "chevronLeft", "chevronRight", "close", "documentCheck", "edit", "email", "eye", "eyeOff", "facebook", "filter", "finance", "globe", "home", "info", "instagram", "invoice", "location", "logoutAr", "menu", "note", "package", "refresh", "search", "send", "settings", "sort", "star", "technical", "trash", "upload", "user", "users", "warning", "workHour", "x"] as const;
export type IconName = typeof ICON_NAMES[number];
export const ICONS: Readonly<Record<IconName, string>> = Object.freeze(Object.fromEntries(ICON_NAMES.map(name => [name, `icons/ui/${name}.svg`])) as Record<IconName, string>);
