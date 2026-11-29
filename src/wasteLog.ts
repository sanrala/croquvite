import AsyncStorage from '@react-native-async-storage/async-storage';
import type { LogEntry } from './wasteLogic';

const KEY = 'frigo:waste-log:v1';

export async function loadLog(): Promise<LogEntry[]> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed as LogEntry[]) : [];
  } catch {
    return [];
  }
}

export async function saveLog(log: LogEntry[]): Promise<void> {
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify(log));
  } catch {
    // le journal est facultatif
  }
}
