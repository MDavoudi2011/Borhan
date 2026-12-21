import {
  FolderGit2,
  Home,
  MessagesSquare,
  Target,
  Trophy,
  User,
} from "lucide-react";

export const APP_NAV_TABS = [
  { href: "/learn", label: "خانه", icon: Home },
  { href: "/practice", label: "تمرین", icon: Target },
  { href: "/community", label: "انجمن", icon: MessagesSquare },
  { href: "/leaderboard", label: "رتبه‌بندی", icon: Trophy },
  { href: "/profile", label: "پروفایل", icon: User },
] as const;

export const APP_TOP_NAV_TABS = [
  { href: "/learn", label: "خانه", icon: Home },
  { href: "/practice", label: "تمرین", icon: Target },
  { href: "/projects", label: "پروژه‌ها", icon: FolderGit2 },
  { href: "/community", label: "انجمن", icon: MessagesSquare },
  { href: "/leaderboard", label: "رتبه‌بندی", icon: Trophy },
] as const;

export function isAppTabActive(currentPath: string, tabHref: string): boolean {
  return currentPath === tabHref || currentPath.startsWith(`${tabHref}/`);
}

