export type Lang = "en" | "si";

export const UI_TEXT: Record<
  Lang,
  {
    searchPlaceholder: string;
    allModels: string;
    allSystems: string;
    freeOnly: string;
    purchasedOnly: string;
    offlineReady: string;
    offlineMode: string;
    onlineMode: string;
    syncPending: string;
    pluginsTitle: string;
    adminPanel: string;
    logout: string;
    openDiagram: string;
    unlockNow: string;
    freeBadge: string;
    unlockedBadge: string;
    connectionsTitle: string;
    commentsTitle: string;
    addCommentPlaceholder: string;
    postComment: string;
    offlineQueueHint: string;
    fastLookupSubtitle: string;
  }
> = {
  en: {
    searchPlaceholder: "Search vehicle, engine code (1NZ-FE, GP5), relay, ECU, fuse...",
    allModels: "All Vehicle Models",
    allSystems: "All Systems",
    freeOnly: "Free Diagrams",
    purchasedOnly: "Unlocked / Pro",
    offlineReady: "Offline Cache Ready",
    offlineMode: "Offline Mode",
    onlineMode: "Online",
    syncPending: "Sync Pending",
    pluginsTitle: "Technician Tools & Plugins",
    adminPanel: "Admin Studio",
    logout: "Logout",
    openDiagram: "Open Diagram",
    unlockNow: "Unlock Pro",
    freeBadge: "FREE",
    unlockedBadge: "OWNED",
    connectionsTitle: "Wiring Connections & Pinout Guide",
    commentsTitle: "Technician & Student Comments",
    addCommentPlaceholder: "Add field tip, wire color note, or study question...",
    postComment: "Post Comment",
    offlineQueueHint: "Saved offline — will auto-sync when internet returns.",
    fastLookupSubtitle: "Built for fast workshop lookup — zero clutter, instant diagrams.",
  },
  si: {
    searchPlaceholder: "වාහන මාදිලිය, Engine code (1NZ-FE, GP5), Relay, ECU සොයන්න...",
    allModels: "සියලුම වාහන මාදිලි",
    allSystems: "සියලුම පද්ධති",
    freeOnly: "නොමිලේ Diagrams",
    purchasedOnly: "මිලදී ගත් / Pro",
    offlineReady: "Offline Save වී ඇත",
    offlineMode: "Offline (Internet නැත)",
    onlineMode: "Online",
    syncPending: "Sync වීමට ඇත",
    pluginsTitle: "Technician Tools & Plugins",
    adminPanel: "Admin පාලන පුවරුව",
    logout: "ඉවත් වන්න",
    openDiagram: "Diagram බලන්න",
    unlockNow: "Pro Unlock කරන්න",
    freeBadge: "නොමිලේ",
    unlockedBadge: "හිමිකම් ඇත",
    connectionsTitle: "වයර් සම්බන්ධතා සහ Pinout උපදෙස්",
    commentsTitle: "Technician & Student අදහස් (Comments)",
    addCommentPlaceholder: "ඔබේ අත්දැකීම්, වයර් පාට හෝ ප්‍රශ්න මෙහි ලියන්න...",
    postComment: "Comment දමන්න",
    offlineQueueHint: "Offline ලෙස save වුණා — Internet ආ විගස auto-sync වේ.",
    fastLookupSubtitle: "කාලය නාස්ති නොකර ඉක්මනින් අවශ්‍ය Wiring Diagram එක ලබා ගන්න.",
  },
};
