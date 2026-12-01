import {
  SEED_CATEGORIES,
  SEED_COMMENTS,
  SEED_CONFIG,
  SEED_DIAGRAMS,
  SEED_PLUGINS,
  SEED_USERS,
} from "@/lib/seedData";
import type {
  AppConfig,
  AppPlugin,
  DiagramComment,
  UserAccount,
  UserRole,
  VehicleCategory,
  WiringDiagram,
} from "@/types/autowire";

const DB_NAME = "rvl_autowire_db";
const DB_VERSION = 1;
const SESSION_KEY = "rvl_active_username";

type StoreName =
  | "users"
  | "categories"
  | "diagrams"
  | "comments"
  | "plugins"
  | "config";

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined" || !("indexedDB" in window)) {
      reject(new Error("IndexedDB is unavailable in this environment."));
      return;
    }

    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains("users")) {
        db.createObjectStore("users", { keyPath: "username" });
      }
      if (!db.objectStoreNames.contains("categories")) {
        db.createObjectStore("categories", { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains("diagrams")) {
        db.createObjectStore("diagrams", { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains("comments")) {
        db.createObjectStore("comments", { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains("plugins")) {
        db.createObjectStore("plugins", { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains("config")) {
        db.createObjectStore("config", { keyPath: "id" });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Failed to open IndexedDB"));
  });
}

function getAll<T>(db: IDBDatabase, storeName: StoreName): Promise<T[]> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, "readonly");
    const store = tx.objectStore(storeName);
    const req = store.getAll();
    req.onsuccess = () => resolve(req.result as T[]);
    req.onerror = () => reject(req.error);
  });
}

function putItem<T>(db: IDBDatabase, storeName: StoreName, value: T): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, "readwrite");
    const store = tx.objectStore(storeName);
    store.put(value);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

function deleteItem(db: IDBDatabase, storeName: StoreName, key: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, "readwrite");
    const store = tx.objectStore(storeName);
    store.delete(key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function seedStoreIfEmpty<T>(
  db: IDBDatabase,
  storeName: StoreName,
  seedItems: T[]
): Promise<T[]> {
  const seedFlagKey = `rvl_seeded_${storeName}`;
  const existing = await getAll<T>(db, storeName);
  const alreadySeeded =
    typeof window !== "undefined" && window.localStorage.getItem(seedFlagKey) === "1";

  if (existing.length > 0 || alreadySeeded) {
    if (typeof window !== "undefined" && !alreadySeeded) {
      window.localStorage.setItem(seedFlagKey, "1");
    }
    return existing;
  }

  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(storeName, "readwrite");
    const store = tx.objectStore(storeName);
    for (const item of seedItems) {
      store.put(item);
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  if (typeof window !== "undefined") {
    window.localStorage.setItem(seedFlagKey, "1");
  }
  return seedItems;
}

export async function replaceStoreItems<T>(
  storeName: StoreName,
  items: T[]
): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(storeName, "readwrite");
    const store = tx.objectStore(storeName);
    store.clear();
    for (const item of items) {
      store.put(item);
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  if (typeof window !== "undefined") {
    window.localStorage.setItem(`rvl_seeded_${storeName}`, "1");
  }
}

export interface HydratedStore {
  users: UserAccount[];
  categories: VehicleCategory[];
  diagrams: WiringDiagram[];
  comments: DiagramComment[];
  plugins: AppPlugin[];
  config: AppConfig;
  activeUser: UserAccount | null;
}

export async function initializeOfflineStore(): Promise<HydratedStore> {
  const db = await openDb();
  const [users, categories, diagrams, comments, plugins, configs] = await Promise.all([
    seedStoreIfEmpty(db, "users", SEED_USERS),
    seedStoreIfEmpty(db, "categories", SEED_CATEGORIES),
    seedStoreIfEmpty(db, "diagrams", SEED_DIAGRAMS),
    seedStoreIfEmpty(db, "comments", SEED_COMMENTS),
    seedStoreIfEmpty(db, "plugins", SEED_PLUGINS),
    seedStoreIfEmpty(db, "config", [SEED_CONFIG]),
  ]);

  const savedUsername =
    typeof window !== "undefined" ? window.localStorage.getItem(SESSION_KEY) : null;
  const activeUser = savedUsername
    ? users.find((u) => u.username.toLowerCase() === savedUsername.toLowerCase()) ?? null
    : null;

  return {
    users,
    categories: [...categories].sort((a, b) => a.order - b.order),
    diagrams: [...diagrams].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    ),
    comments: [...comments].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    ),
    plugins,
    config: configs[0] ?? SEED_CONFIG,
    activeUser,
  };
}

export async function loginWithCredentials(
  username: string,
  password: string
): Promise<UserAccount> {
  const db = await openDb();
  const users = await getAll<UserAccount>(db, "users");
  const normalized = username.trim().toLowerCase();
  const found = users.find(
    (u) => u.username.toLowerCase() === normalized && u.password === password
  );
  if (!found) {
    throw new Error("Invalid username or password.");
  }
  window.localStorage.setItem(SESSION_KEY, found.username);
  return found;
}

export async function registerUserAccount(params: {
  username: string;
  password: string;
  displayName: string;
  role: Extract<UserRole, "technician" | "student">;
}): Promise<UserAccount> {
  const db = await openDb();
  const users = await getAll<UserAccount>(db, "users");
  const cleanUsername = params.username.trim().toLowerCase();

  if (cleanUsername.length < 3) {
    throw new Error("Username must be at least 3 characters.");
  }
  if (params.password.length < 4) {
    throw new Error("Password must be at least 4 characters.");
  }
  if (users.some((u) => u.username.toLowerCase() === cleanUsername)) {
    throw new Error("This username is already registered.");
  }

  const newUser: UserAccount = {
    username: cleanUsername,
    password: params.password,
    displayName: params.displayName.trim() || cleanUsername,
    role: params.role,
    purchasedDiagramIds: [],
    purchasedPluginIds: [],
    createdAt: new Date().toISOString(),
  };

  await putItem(db, "users", newUser);
  window.localStorage.setItem(SESSION_KEY, newUser.username);
  return newUser;
}

export async function upsertExternalUserSession(params: {
  email: string;
  displayName: string;
  authProvider: "google" | "email";
  role: UserRole;
  password?: string;
}): Promise<UserAccount> {
  const db = await openDb();
  const users = await getAll<UserAccount>(db, "users");
  const normalizedEmail = params.email.trim().toLowerCase();
  const existing = users.find(
    (u) =>
      u.username.toLowerCase() === normalizedEmail ||
      u.email?.toLowerCase() === normalizedEmail
  );

  const account: UserAccount = {
    username: existing?.username ?? normalizedEmail,
    password: params.password ?? existing?.password ?? "",
    email: normalizedEmail,
    authProvider: params.authProvider,
    displayName:
      params.displayName.trim() ||
      existing?.displayName ||
      normalizedEmail.split("@")[0],
    role: params.role === "admin" || existing?.role === "admin" ? "admin" : params.role,
    purchasedDiagramIds: existing?.purchasedDiagramIds ?? [],
    purchasedPluginIds: existing?.purchasedPluginIds ?? [],
    createdAt: existing?.createdAt ?? new Date().toISOString(),
  };

  await putItem(db, "users", account);
  window.localStorage.setItem(SESSION_KEY, account.username);
  return account;
}

export function logoutSession(): void {
  if (typeof window !== "undefined") {
    window.localStorage.removeItem(SESSION_KEY);
  }
}

export async function saveUserPurchase(
  username: string,
  itemType: "diagram" | "plugin",
  itemId: string
): Promise<UserAccount> {
  const db = await openDb();
  const users = await getAll<UserAccount>(db, "users");
  const user = users.find((u) => u.username.toLowerCase() === username.toLowerCase());
  if (!user) {
    throw new Error("User account not found.");
  }

  const updated: UserAccount = {
    ...user,
    purchasedDiagramIds:
      itemType === "diagram" && !user.purchasedDiagramIds.includes(itemId)
        ? [...user.purchasedDiagramIds, itemId]
        : user.purchasedDiagramIds,
    purchasedPluginIds:
      itemType === "plugin" && !user.purchasedPluginIds.includes(itemId)
        ? [...user.purchasedPluginIds, itemId]
        : user.purchasedPluginIds,
  };

  await putItem(db, "users", updated);
  return updated;
}

export async function saveDiagram(diagram: WiringDiagram): Promise<void> {
  const db = await openDb();
  await putItem(db, "diagrams", diagram);
}

export async function removeDiagram(id: string): Promise<void> {
  const db = await openDb();
  await deleteItem(db, "diagrams", id);
}

export async function saveCategory(category: VehicleCategory): Promise<void> {
  const db = await openDb();
  await putItem(db, "categories", category);
}

export async function removeCategory(id: string): Promise<void> {
  const db = await openDb();
  await deleteItem(db, "categories", id);
}

export async function saveComment(comment: DiagramComment): Promise<void> {
  const db = await openDb();
  await putItem(db, "comments", comment);
}

export async function syncPendingCommentsInDb(): Promise<DiagramComment[]> {
  const db = await openDb();
  const comments = await getAll<DiagramComment>(db, "comments");
  const pending = comments.filter((c) => c.syncStatus === "pending");
  if (pending.length === 0) return comments;

  const updated = comments.map((c) =>
    c.syncStatus === "pending" ? { ...c, syncStatus: "synced" as const } : c
  );

  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction("comments", "readwrite");
    const store = tx.objectStore("comments");
    for (const item of updated) {
      if (pending.some((p) => p.id === item.id)) {
        store.put(item);
      }
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });

  return [...updated].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export async function savePlugin(plugin: AppPlugin): Promise<void> {
  const db = await openDb();
  await putItem(db, "plugins", plugin);
}

export async function removePlugin(id: string): Promise<void> {
  const db = await openDb();
  await deleteItem(db, "plugins", id);
}

export async function saveAppConfig(config: AppConfig): Promise<void> {
  const db = await openDb();
  await putItem(db, "config", config);
}
