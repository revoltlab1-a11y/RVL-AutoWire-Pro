export type UserRole = "admin" | "technician" | "student";

export interface UserAccount {
  username: string;
  password: string;
  email?: string;
  authProvider?: "google" | "email" | "local";
  displayName: string;
  role: UserRole;
  purchasedDiagramIds: string[];
  purchasedPluginIds: string[];
  createdAt: string;
}

export interface VehicleCategory {
  id: string;
  make: string;
  model: string;
  chassisOrEngine: string;
  icon: string;
  order: number;
}

export interface ConnectionStep {
  pinOrWire: string;
  color: string;
  colorHex: string;
  destination: string;
  note: string;
}

export interface WiringDiagram {
  id: string;
  title: string;
  categoryId: string;
  make: string;
  model: string;
  system: string; // e.g., "Ignition & ECU", "Charging & Starter", "Lighting", "Fuel System"
  summary: string;
  imageDataUrl: string; // Supports uploaded PNG/JPG or built-in vector SVG data URL
  mediaType: "diagram" | "photo";
  connections: ConnectionStep[];
  tags: string[];
  isPaid: boolean;
  priceLkr: number;
  uploadedBy: string;
  createdAt: string;
  cachedOffline: boolean;
}

export interface DiagramComment {
  id: string;
  diagramId: string;
  username: string;
  userRole: UserRole;
  text: string;
  createdAt: string;
  syncStatus: "synced" | "pending";
}

export type PluginKind = "wire-calculator" | "relay-guide" | "obd-lookup" | "custom-tool";

export interface AppPlugin {
  id: string;
  name: string;
  description: string;
  kind: PluginKind;
  enabled: boolean;
  isPaid: boolean;
  priceLkr: number;
  iconName: string;
  customContent?: string;
  customFormulaNote?: string;
  externalUrl?: string;
}

export interface CustomMenuItem {
  id: string;
  label: string;
  filterTag: string;
  enabled: boolean;
}

export interface AppConfig {
  id: "main";
  appName: string;
  tagline: string;
  announcement: string;
  customMenuItems: CustomMenuItem[];
}
