export const PERMISSIONS = [
  "dashboard.view",
  "news.manage",
  "comments.moderate",
  "players.manage",
  "staff.manage",
  "matches.manage",
  "competitions.manage",
  "media.manage",
  "sponsors.manage",
  "pages.manage",
  "history.manage",
  "academy.manage",
  "polls.manage",
  "messages.manage",
  "notifications.manage",
  "settings.manage",
  "users.manage",
  "audit.view",
] as const;

export type Permission = (typeof PERMISSIONS)[number];

export const ROLES = ["super_admin", "club_manager", "news_editor", "match_manager", "team_manager", "media_manager"] as const;
export type RoleKey = (typeof ROLES)[number];

export function can(permissions: readonly string[] | Set<string>, permission: Permission) {
  return permissions instanceof Set ? permissions.has(permission) : permissions.includes(permission);
}
