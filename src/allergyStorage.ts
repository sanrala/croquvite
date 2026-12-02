import AsyncStorage from '@react-native-async-storage/async-storage';
import { ALLERGEN_BY_KEY, AllergenKey } from './allergens';

const KEY = 'croquvite:allergies:v1';

export async function loadAllergies(): Promise<AllergenKey[]> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    const arr = raw ? (JSON.parse(raw) as string[]) : [];
    return arr.filter((k): k is AllergenKey => k in ALLERGEN_BY_KEY);
  } catch {
    return [];
  }
}

export async function saveAllergies(keys: AllergenKey[]): Promise<void> {
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify(keys));
  } catch {
    // facultatif
  }
}

const TRACES_KEY = 'croquvite:allergies-traces:v1';

export async function loadTraces(): Promise<boolean> {
  try {
    return (await AsyncStorage.getItem(TRACES_KEY)) === '1';
  } catch {
    return false;
  }
}

export async function saveTraces(on: boolean): Promise<void> {
  try {
    await AsyncStorage.setItem(TRACES_KEY, on ? '1' : '0');
  } catch {
    // facultatif
  }
}
