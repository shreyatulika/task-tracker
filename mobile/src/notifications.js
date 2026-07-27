import { Platform } from "react-native";
import Constants from "expo-constants";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import * as TaskManager from "expo-task-manager";
import { api, requestOptions } from "./api";

export const BACKGROUND_NOTIFICATION_TASK = "AUREVIA_BACKGROUND_NOTIFICATION";

if (!TaskManager.isTaskDefined(BACKGROUND_NOTIFICATION_TASK)) {
  TaskManager.defineTask(BACKGROUND_NOTIFICATION_TASK, ({ data, error }) => {
    if (error) console.warn("Background notification error", error.message);
    if (data) console.log("Background notification received", data);
  });
}

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false
  })
});

export async function enableNotifications(userId) {
  if (Platform.OS === "web") {
    if (!("Notification" in globalThis)) throw new Error("Browser notifications are unavailable");
    const permission = await globalThis.Notification.requestPermission();
    if (permission !== "granted") throw new Error("Notification permission was not granted");
    const token = `web-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    await api("/notifications/register", requestOptions("POST", { userId, token }));
    new globalThis.Notification("Aurevia alerts enabled");
    return token;
  }

  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("orders", {
      name: "Order updates",
      importance: Notifications.AndroidImportance.HIGH
    });
  }

  const current = await Notifications.getPermissionsAsync();
  const permission = current.status === "granted" ? current : await Notifications.requestPermissionsAsync();
  if (permission.status !== "granted") throw new Error("Notification permission was not granted");

  try {
    await Notifications.registerTaskAsync(BACKGROUND_NOTIFICATION_TASK);
  } catch {
    // Registration can already exist in a development build.
  }

  const projectId =
    process.env.EXPO_PUBLIC_EAS_PROJECT_ID ||
    Constants.expoConfig?.extra?.eas?.projectId ||
    Constants.easConfig?.projectId;

  let token;
  if (Device.isDevice && projectId) {
    token = (await Notifications.getExpoPushTokenAsync({ projectId })).data;
  } else {
    token = `development-${Platform.OS}-${Date.now()}`;
  }

  await api("/notifications/register", requestOptions("POST", { userId, token }));
  await Notifications.scheduleNotificationAsync({
    content: {
      title: "Aurevia alerts enabled",
      body: "Order updates and evidence-based price alerts are ready.",
      data: { screen: "transactions" }
    },
    trigger: null
  });
  return token;
}

export async function scheduleCartReminder() {
  if (Platform.OS === "web") return;
  await Notifications.scheduleNotificationAsync({
    content: {
      title: "Still deciding?",
      body: "Your saved evidence and cart are waiting. Review price changes before checkout.",
      data: { screen: "bag" }
    },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 1800 }
  });
}

function routeFromResponse(response) {
  const screen = response?.notification?.request?.content?.data?.screen;
  return ["bag", "transactions", "recommendations", "recent", "shop"].includes(screen)
    ? screen
    : null;
}

export async function initializeNotificationRouting(onRoute, onForeground) {
  const receivedSubscription = Notifications.addNotificationReceivedListener((notification) => {
    onForeground?.(notification.request.content);
  });
  const responseSubscription = Notifications.addNotificationResponseReceivedListener((response) => {
    const route = routeFromResponse(response);
    if (route) onRoute(route);
  });
  const lastResponse = await Notifications.getLastNotificationResponseAsync();
  const initialRoute = routeFromResponse(lastResponse);
  if (initialRoute) onRoute(initialRoute);

  return () => {
    receivedSubscription.remove();
    responseSubscription.remove();
  };
}
