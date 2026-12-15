import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import packageJson from '../../package.json';

const STORAGE_KEY = 'embrace_hd_whats_new_seen_version';

function readSeenVersion(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function writeSeenVersion(version: string): void {
  try {
    localStorage.setItem(STORAGE_KEY, version);
  } catch {
    // ignore
  }
}

export async function getAppVersionLabel(): Promise<string> {
  if (Capacitor.isNativePlatform()) {
    try {
      const info = await CapApp.getInfo();
      if (info.version?.trim()) return info.version.trim();
    } catch {
      // fall through
    }
  }
  return packageJson.version || '0.0.0';
}

/** True once per installed app version until the user dismisses What's New. */
export async function shouldShowWhatsNew(): Promise<{
  show: boolean;
  version: string;
}> {
  const version = await getAppVersionLabel();
  const seen = readSeenVersion();
  return { show: seen !== version, version };
}

export async function markWhatsNewSeen(version: string): Promise<void> {
  writeSeenVersion(version);
}
