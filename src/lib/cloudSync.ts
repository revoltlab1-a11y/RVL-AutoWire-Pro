"use client";

import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  setDoc,
  writeBatch,
  type Firestore,
} from "firebase/firestore";
import { getFirebaseApp, isFirebaseConfigured } from "@/lib/firebaseClient";
import type {
  AppConfig,
  AppPlugin,
  DiagramComment,
  UserAccount,
  VehicleCategory,
  WiringDiagram,
} from "@/types/autowire";

let cachedDb: Firestore | null = null;

function getDb(): Firestore | null {
  if (!isFirebaseConfigured()) return null;
  if (!cachedDb) {
    cachedDb = getFirestore(getFirebaseApp());
  }
  return cachedDb;
}

export interface CloudSnapshot {
  categories: VehicleCategory[];
  diagrams: WiringDiagram[];
  comments: DiagramComment[];
  plugins: AppPlugin[];
  config: AppConfig | null;
}

export async function pullOrInitCloudSnapshot(params: {
  isAdmin: boolean;
  localFallback: CloudSnapshot;
}): Promise<{ connected: boolean; snapshot: CloudSnapshot | null; reason?: string }> {
  const db = getDb();
  if (!db) {
    return { connected: false, snapshot: null, reason: "firebase-not-configured" };
  }

  try {
    const metaRef = doc(db, "meta", "initialized");
    const metaSnap = await getDoc(metaRef);

    if (!metaSnap.exists()) {
      if (!params.isAdmin) {
        return { connected: true, snapshot: null, reason: "awaiting-admin-init" };
      }
      // First-time Admin cloud initialization
      const batch = writeBatch(db);
      for (const cat of params.localFallback.categories) {
        batch.set(doc(db, "categories", cat.id), cat);
      }
      for (const diag of params.localFallback.diagrams) {
        batch.set(doc(db, "diagrams", diag.id), diag);
      }
      for (const cmt of params.localFallback.comments) {
        batch.set(doc(db, "comments", cmt.id), cmt);
      }
      for (const plg of params.localFallback.plugins) {
        batch.set(doc(db, "plugins", plg.id), plg);
      }
      if (params.localFallback.config) {
        batch.set(doc(db, "config", "main"), params.localFallback.config);
      }
      batch.set(metaRef, { initializedAt: new Date().toISOString() });
      await batch.commit();
      return { connected: true, snapshot: params.localFallback };
    }

    const [catSnap, diagSnap, cmtSnap, plgSnap, cfgSnap] = await Promise.all([
      getDocs(collection(db, "categories")),
      getDocs(collection(db, "diagrams")),
      getDocs(collection(db, "comments")),
      getDocs(collection(db, "plugins")),
      getDoc(doc(db, "config", "main")),
    ]);

    const categories = catSnap.docs
      .map((d) => d.data() as VehicleCategory)
      .sort((a, b) => a.order - b.order);

    const diagrams = diagSnap.docs
      .map((d) => d.data() as WiringDiagram)
      .sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );

    const comments = cmtSnap.docs
      .map((d) => d.data() as DiagramComment)
      .sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );

    const plugins = plgSnap.docs.map((d) => d.data() as AppPlugin);
    const config = cfgSnap.exists() ? (cfgSnap.data() as AppConfig) : null;

    return {
      connected: true,
      snapshot: { categories, diagrams, comments, plugins, config },
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Cloud sync unavailable";
    return { connected: false, snapshot: null, reason: message };
  }
}

export async function cloudPutDoc<T extends object>(
  collectionName: string,
  docId: string,
  data: T
): Promise<boolean> {
  const db = getDb();
  if (!db) return false;
  try {
    await setDoc(doc(db, collectionName, docId), data);
    return true;
  } catch {
    return false;
  }
}

export async function cloudDeleteDoc(
  collectionName: string,
  docId: string
): Promise<boolean> {
  const db = getDb();
  if (!db) return false;
  try {
    await deleteDoc(doc(db, collectionName, docId));
    return true;
  } catch {
    return false;
  }
}

export async function cloudSyncUserAccount(user: UserAccount): Promise<UserAccount> {
  const db = getDb();
  if (!db) return user;
  const userKey = (user.email || user.username).trim().toLowerCase();
  try {
    const ref = doc(db, "users", userKey);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        username: user.username,
        email: userKey,
        displayName: user.displayName,
        role: user.role,
        purchasedDiagramIds: user.purchasedDiagramIds,
        purchasedPluginIds: user.purchasedPluginIds,
        updatedAt: new Date().toISOString(),
      });
      return user;
    }
    const cloudData = snap.data() as Partial<UserAccount>;
    const mergedDiagrams = Array.from(
      new Set([...(user.purchasedDiagramIds || []), ...(cloudData.purchasedDiagramIds || [])])
    );
    const mergedPlugins = Array.from(
      new Set([...(user.purchasedPluginIds || []), ...(cloudData.purchasedPluginIds || [])])
    );
    const merged: UserAccount = {
      ...user,
      purchasedDiagramIds: mergedDiagrams,
      purchasedPluginIds: mergedPlugins,
    };
    await setDoc(
      ref,
      {
        username: merged.username,
        email: userKey,
        displayName: merged.displayName,
        role: merged.role,
        purchasedDiagramIds: mergedDiagrams,
        purchasedPluginIds: mergedPlugins,
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    );
    return merged;
  } catch {
    return user;
  }
}
