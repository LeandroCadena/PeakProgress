import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from "expo-audio";
import { AppState } from "react-native";

let timerPlayer: AudioPlayer | null = null;
let personalRecordPlayer: AudioPlayer | null = null;
let audioModeReady: Promise<void> | null = null;
let soundsEnabled = true;
let lastPlayedRestEndAt: number | null = null;

export function setSoundsEnabled(value: boolean) {
    soundsEnabled = value;
}

export function initializeSounds() {
    audioModeReady ??= setAudioModeAsync({ interruptionMode: "duckOthers" }).catch((error) => {
        audioModeReady = null;
        console.warn("Unable to configure workout audio", error);
    });

    timerPlayer ??= createAudioPlayer(require("../../assets/sounds/timer-finished.wav"));
    personalRecordPlayer ??= createAudioPlayer(require("../../assets/sounds/personal-record.wav"));
}

async function playSound(player: AudioPlayer) {
    try {
        await audioModeReady;
        await player.seekTo(0);

        if (soundsEnabled && AppState.currentState === "active") {
            player.play();
        }
    } catch (error) {
        console.warn("Unable to play workout sound", error);
    }
}

export function playTimerFinishedSound(endAt: number) {
    if (!soundsEnabled || AppState.currentState !== "active" || lastPlayedRestEndAt === endAt) {
        return;
    }

    // The workout countdown and the foreground notification can report the same deadline.
    lastPlayedRestEndAt = endAt;
    initializeSounds();
    if (timerPlayer) return playSound(timerPlayer);
}

export function playPersonalRecordSound() {
    if (!soundsEnabled || AppState.currentState !== "active") return;

    initializeSounds();
    if (personalRecordPlayer) return playSound(personalRecordPlayer);
}
