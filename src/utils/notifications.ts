import * as Notifications from "expo-notifications";
import { AppState, Platform, Vibration } from "react-native";

import { messages, type Language } from "../i18n/messages";

import { playTimerFinishedSound } from "./sounds";

const REST_NOTIFICATION_ID = "rest-finished";
const REST_NOTIFICATION_CHANNEL_ID = "workout-rest";
const REST_VIBRATION_PATTERN = [0, 250, 250, 250];

let notificationsEnabled = true;
let restNotificationQueue: Promise<void> = Promise.resolve();
let restNotificationVersion = 0;

function enqueueRestNotificationOperation<T>(operation: () => Promise<T>): Promise<T> {
    const result = restNotificationQueue.then(operation);

    restNotificationQueue = result.then(
        () => undefined,
        () => undefined
    );

    return result;
}

Notifications.setNotificationHandler({
    handleNotification: async (notification) => {
        const { data } = notification.request.content;
        const isForegroundRest =
            data?.type === REST_NOTIFICATION_ID && AppState.currentState === "active";

        if (isForegroundRest) {
            if (typeof data.endAt === "number") {
                void playTimerFinishedSound(data.endAt);
            }

            if (Platform.OS === "android" && notificationsEnabled) {
                void vibrateForForegroundRest();
            }
        }

        return {
            shouldShowBanner: true,
            shouldShowList: true,
            shouldPlaySound: !isForegroundRest,
            shouldSetBadge: false,
        };
    },
});

async function vibrateForForegroundRest() {
    try {
        const channel = await Notifications.getNotificationChannelAsync(
            REST_NOTIFICATION_CHANNEL_ID
        );
        // Expo suppresses vibration along with the system sound in the foreground.
        if (channel?.enableVibrate && notificationsEnabled && AppState.currentState === "active") {
            Vibration.vibrate(channel.vibrationPattern ?? REST_VIBRATION_PATTERN);
        }
    } catch (error) {
        console.warn("Unable to vibrate for the rest timer", error);
    }
}

export function setNotificationsEnabled(value: boolean) {
    notificationsEnabled = value;
}

async function configureNotificationChannel(language: Language) {
    if (Platform.OS !== "android") return;

    await Notifications.setNotificationChannelAsync(REST_NOTIFICATION_CHANNEL_ID, {
        name: messages[language].restChannel,
        description: messages[language].restChannelDescription,
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: REST_VIBRATION_PATTERN,
    });
}

async function requestNotificationPermissions(language: Language) {
    if (Platform.OS === "web") return false;

    /*
     * On Android 13+, a channel must exist before Android can
     * display the notification permission prompt.
     */
    await configureNotificationChannel(language);

    const currentPermissions = await Notifications.getPermissionsAsync();

    if (currentPermissions.status === "granted") {
        return true;
    }

    const requestedPermissions = await Notifications.requestPermissionsAsync();

    return requestedPermissions.status === "granted";
}

export async function scheduleRestFinishedNotification(endAt: number, language: Language) {
    if (
        !notificationsEnabled ||
        Platform.OS === "web" ||
        !Number.isFinite(endAt) ||
        endAt <= Date.now()
    ) {
        return null;
    }

    const version = ++restNotificationVersion;

    const hasPermission = await requestNotificationPermissions(language);

    if (!hasPermission || version !== restNotificationVersion) {
        return null;
    }

    return enqueueRestNotificationOperation(async () => {
        if (version !== restNotificationVersion) {
            return null;
        }

        await cancelRestFinishedNotificationInternal();

        if (version !== restNotificationVersion || endAt <= Date.now()) {
            return null;
        }

        return Notifications.scheduleNotificationAsync({
            identifier: REST_NOTIFICATION_ID,
            content: {
                title: messages[language].restFinished,
                body: messages[language].nextSetTime,
                sound: true,
                data: {
                    type: REST_NOTIFICATION_ID,
                    endAt,
                },
            },
            trigger: {
                type: Notifications.SchedulableTriggerInputTypes.DATE,
                date: new Date(endAt),
                channelId: Platform.OS === "android" ? REST_NOTIFICATION_CHANNEL_ID : undefined,
            },
        });
    });
}

async function cancelRestFinishedNotificationInternal() {
    if (Platform.OS === "web") return false;

    const scheduledNotifications = await Notifications.getAllScheduledNotificationsAsync();

    const hadPendingNotification = scheduledNotifications.some(
        (notification) => notification.identifier === REST_NOTIFICATION_ID
    );

    await Notifications.cancelScheduledNotificationAsync(REST_NOTIFICATION_ID);

    try {
        await Notifications.dismissNotificationAsync(REST_NOTIFICATION_ID);
    } catch {
        // The notification may not have been displayed yet.
    }

    return hadPendingNotification;
}

export function cancelRestFinishedNotification() {
    restNotificationVersion += 1;

    return enqueueRestNotificationOperation(cancelRestFinishedNotificationInternal);
}
