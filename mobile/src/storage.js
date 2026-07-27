import AsyncStorage from "@react-native-async-storage/async-storage";
import { mergeRecent } from "./recent";

const KEYS = {
  theme: "@aurevia/theme",
  user: "@aurevia/user",
  guest: "@aurevia/guest",
  recent: "@aurevia/recent"
};

export async function getStoredTheme() {
  return AsyncStorage.getItem(KEYS.theme);
}

export async function storeTheme(mode) {
  await AsyncStorage.setItem(KEYS.theme, mode);
}

export async function getStoredUser() {
  const value = await AsyncStorage.getItem(KEYS.user);
  return value ? JSON.parse(value) : null;
}

export async function storeUser(user) {
  await AsyncStorage.setItem(KEYS.user, JSON.stringify(user));
}

export async function getGuestId() {
  let value = await AsyncStorage.getItem(KEYS.guest);
  if (!value) {
    value = `guest-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    await AsyncStorage.setItem(KEYS.guest, value);
  }
  return value;
}

export async function getLocalRecent() {
  const value = await AsyncStorage.getItem(KEYS.recent);
  return value ? JSON.parse(value) : [];
}

export async function addLocalRecent(item) {
  const current = await getLocalRecent();
  const merged = mergeRecent(current, [item], 20);
  await AsyncStorage.setItem(KEYS.recent, JSON.stringify(merged));
  return merged;
}
