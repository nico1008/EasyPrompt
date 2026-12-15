import type { IconName } from "./iconNames";

// Insertion order defines the PNG atlas. Extra control symbols never enter user content.
export const glyphs = {
  meal: "Utensils", letter: "MailOpen", lesson: "GraduationCap", email: "Mail",
  house: "House", toast: "Wine", workout: "Dumbbell", code: "CodeXml",
  review: "ClipboardCheck", teacher: "Presentation", chart: "ChartNoAxesCombined",
  briefcase: "BriefcaseBusiness", search: "Search", copy: "Copy", download: "Download",
  share: "Share2", check: "Check", star: "Star", "arrow-right": "ArrowRight",
  menu: "Menu", zap: "Zap", clock: "Clock", bookmark: "Bookmark", plus: "Plus",
  x: "X", trash: "Trash2", chevron: "ChevronDown", list: "List", user: "User",
  users: "Users", megaphone: "Megaphone", shield: "Shield", wrench: "Wrench",
  book: "BookOpen", scale: "Scale", note: "StickyNote", heading: "Heading",
  minus: "Minus", more: "Ellipsis", folder: "Folder", library: "Library",
  logOut: "LogOut", sliders: "SlidersHorizontal", settings: "Settings",
  settings2: "Settings2", sort: "ArrowDownWideNarrow", bookmarkActive: "Bookmark",
  eye: "Eye", eyeOff: "EyeOff", grid: "LayoutGrid", rows: "Rows3", edit: "Pencil",
  folderPlus: "FolderPlus", bold: "Bold", italic: "Italic", quote: "Quote", lock: "LockKeyhole",
  globe: "Globe", undo: "Undo2", layers: "Layers", file: "FileText", brackets: "Braces",
  heart: "Heart", external: "ArrowUpRight",
} as const satisfies Record<IconName, string> & Record<string, string>;
