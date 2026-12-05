import * as Notifications from "expo-notifications";
import { AppState, Vibration } from "react-native";

import "../../src/utils/notifications";
import {
    playPersonalRecordSound,
    playTimerFinishedSound,
    setSoundsEnabled,
} from "../../src/utils/sounds";

const mockTimerPlayer = { seekTo: jest.fn().mockResolvedValue(undefined), play: jest.fn() };
const mockRecordPlayer = { seekTo: jest.fn().mockResolvedValue(undefined), play: jest.fn() };
const mockSetAudioMode = jest.fn().mockResolvedValue(undefined);

jest.mock("../../assets/sounds/timer-finished.wav", () => "timer");
jest.mock("../../assets/sounds/personal-record.wav", () => "record");
jest.mock("expo-audio", () => ({
    createAudioPlayer: (source: string) =>
        source === "timer" ? mockTimerPlayer : mockRecordPlayer,
    setAudioModeAsync: (mode: unknown) => mockSetAudioMode(mode),
}));
jest.mock("expo-notifications", () => ({
    setNotificationHandler: jest.fn(),
    getNotificationChannelAsync: jest.fn(),
}));
jest.mock("react-native", () =>
    Object.create(jest.requireActual("react-native"), {
        AppState: { value: { currentState: "active" } },
        Platform: { value: { OS: "android" } },
        Vibration: { value: { vibrate: jest.fn() } },
    })
);

const handler = jest.mocked(Notifications.setNotificationHandler).mock.calls[0][0]!;

function restNotification(endAt: number): Notifications.Notification {
    return {
        date: endAt,
        request: {
            identifier: "rest-finished",
            trigger: null,
            content: {
                title: "Rest finished",
                subtitle: null,
                body: null,
                categoryIdentifier: null,
                sound: "default",
                data: { type: "rest-finished", endAt },
            },
        },
    };
}

beforeEach(() => {
    AppState.currentState = "active";
    setSoundsEnabled(true);
    jest.mocked(Notifications.getNotificationChannelAsync).mockResolvedValue({
        enableVibrate: true,
        vibrationPattern: [0, 250, 250, 250],
    } as Notifications.NotificationChannel);
});

it("ducks other audio and plays the timer only once when both foreground paths fire", async () => {
    const endAt = 60000;

    const timerPlayback = playTimerFinishedSound(endAt);
    const behavior = await handler.handleNotification(restNotification(endAt));
    await timerPlayback;

    expect(mockSetAudioMode).toHaveBeenCalledWith({ interruptionMode: "duckOthers" });
    expect(behavior.shouldPlaySound).toBe(false);
    expect(mockTimerPlayer.play).toHaveBeenCalledTimes(1);
    expect(Vibration.vibrate).toHaveBeenCalledWith([0, 250, 250, 250]);

    await playPersonalRecordSound();
    expect(mockRecordPlayer.play).toHaveBeenCalledTimes(1);
});

it("keeps the system sound for a background notification without playing the WAV", async () => {
    const endAt = 120000;
    AppState.currentState = "background";

    await playTimerFinishedSound(endAt);
    const behavior = await handler.handleNotification(restNotification(endAt));

    expect(behavior.shouldPlaySound).toBe(true);
    expect(mockTimerPlayer.play).not.toHaveBeenCalled();
    expect(Vibration.vibrate).not.toHaveBeenCalled();
});

it("leaves workout sounds muted when the sounds preference is off", async () => {
    setSoundsEnabled(false);

    await playPersonalRecordSound();
    const behavior = await handler.handleNotification(restNotification(180000));

    expect(behavior.shouldPlaySound).toBe(false);
    expect(mockTimerPlayer.play).not.toHaveBeenCalled();
    expect(mockRecordPlayer.play).not.toHaveBeenCalled();
});
