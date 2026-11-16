import { useCallback, useEffect, useRef, useState } from "react";
import { Pressable, Switch, Text, View } from "react-native";

import AppInput from "../components/common/AppInput";
import Card from "../components/common/Card";
import ScreenContainer from "../components/common/ScreenContainer";
import { useAuth } from "../context/AuthContext";
import { useBodyProfile } from "../context/BodyProfileContext";
import { useToast } from "../context/ToastContext";
import { useLanguage } from "../i18n/LanguageProvider";
import { getUserSettings, updateUserSettings, UserSettings } from "../services/settingsService";
import { useSettingsStore } from "../store/settingsStore";
import { spacing, useAppTheme, createThemedStyles } from "../theme";
import { setNotificationsEnabled } from "../utils/notifications";
import { setSoundsEnabled } from "../utils/sounds";

export default function SettingsScreen() {
    const { language, setLanguage, t } = useLanguage();
    const { colors, sharedStyles, preference, setPreference } = useAppTheme();
    const styles = getStyles(colors);
    const { preference: model, setPreference: setModel, ready: modelReady } = useBodyProfile();
    const { user } = useAuth();
    const { showToast } = useToast();
    const [settings, setSettings] = useState<UserSettings | null>(null);
    const setGlobalTimers = useSettingsStore((state) => state.setGlobalTimers);

    const [globalSetRestInput, setGlobalSetRestInput] = useState("");
    const [globalExerciseRestInput, setGlobalExerciseRestInput] = useState("");

    const updateQueueRef = useRef<Promise<void>>(Promise.resolve());
    const settingsRef = useRef<UserSettings | null>(null);
    const userIdRef = useRef<string | null>(null);
    const settingsRevisionRef = useRef(0);

    const applySettings = useCallback(
        (nextSettings: UserSettings, ownerId: string) => {
            if (userIdRef.current !== ownerId) return;

            settingsRef.current = nextSettings;
            setSettings(nextSettings);
            setGlobalTimers(ownerId, nextSettings);
        },
        [setGlobalTimers]
    );

    const fetchSettings = useCallback(async () => {
        if (!user?.id) return;

        const ownerId = user.id;
        const revisionAtStart = settingsRevisionRef.current;

        try {
            const data = await getUserSettings(ownerId);

            if (userIdRef.current !== ownerId || settingsRevisionRef.current !== revisionAtStart) {
                return;
            }

            applySettings(data, ownerId);

            setGlobalSetRestInput(String(data.global_set_rest_seconds));
            setGlobalExerciseRestInput(String(data.global_exercise_rest_seconds));

            setSoundsEnabled(data.sounds_enabled);
            setNotificationsEnabled(data.notifications_enabled);
        } catch (error: any) {
            showToast({
                type: "error",
                message: error instanceof Error ? error.message : t("settingsLoadError"),
            });
        }
    }, [applySettings, user, showToast, t]);

    useEffect(() => {
        const ownerId = user?.id ?? null;

        if (userIdRef.current !== ownerId) {
            userIdRef.current = ownerId;
            settingsRevisionRef.current += 1;

            settingsRef.current = null;
            setSettings(null);

            setGlobalSetRestInput("");
            setGlobalExerciseRestInput("");

            useSettingsStore.getState().clearSettings();
        }

        if (ownerId) {
            void fetchSettings();
        }
    }, [user?.id, fetchSettings]);

    function updateSetting(updates: Partial<UserSettings>): Promise<void> {
        const ownerId = user?.id;

        if (!ownerId || !settingsRef.current) {
            return Promise.resolve();
        }

        settingsRevisionRef.current += 1;

        const operation = updateQueueRef.current.then(async () => {
            if (userIdRef.current !== ownerId) return;

            try {
                const updated = await updateUserSettings({
                    userId: ownerId,
                    updates,
                });

                if (userIdRef.current !== ownerId) return;

                applySettings(updated, ownerId);

                if (updates.global_set_rest_seconds !== undefined) {
                    setGlobalSetRestInput(String(updated.global_set_rest_seconds));
                }

                if (updates.global_exercise_rest_seconds !== undefined) {
                    setGlobalExerciseRestInput(String(updated.global_exercise_rest_seconds));
                }

                if (updates.sounds_enabled !== undefined) {
                    setSoundsEnabled(updated.sounds_enabled);
                }

                if (updates.notifications_enabled !== undefined) {
                    setNotificationsEnabled(updated.notifications_enabled);
                }
            } catch (error: unknown) {
                if (userIdRef.current !== ownerId) return;

                showToast({
                    type: "error",
                    message: error instanceof Error ? error.message : t("settingsSaveError"),
                });
            }
        });

        updateQueueRef.current = operation.then(
            () => undefined,
            () => undefined
        );

        return operation;
    }

    function saveGlobalRestInput(
        field: "global_set_rest_seconds" | "global_exercise_rest_seconds",
        input: string
    ) {
        const trimmed = input.trim();

        const currentValue = settingsRef.current?.[field];

        if (!/^\d+$/.test(trimmed)) {
            if (currentValue !== undefined) {
                if (field === "global_set_rest_seconds") {
                    setGlobalSetRestInput(String(currentValue));
                } else {
                    setGlobalExerciseRestInput(String(currentValue));
                }
            }
            return;
        }

        const value = Number(trimmed);

        if (!Number.isSafeInteger(value)) return;

        if (value === currentValue) return;

        void updateSetting({ [field]: value });
    }

    function renderOptions<T extends string>(
        label: string,
        choices: readonly T[],
        selected: T,
        optionLabel: (value: T) => string,
        onSelect: (value: T) => void,
        disabled = false
    ) {
        return (
            <View style={styles.optionGroup}>
                <Text style={styles.label}>{label}</Text>
                <View style={styles.row}>
                    {choices.map((option) => (
                        <Pressable
                            key={option}
                            accessibilityRole="button"
                            accessibilityState={{ selected: selected === option, disabled }}
                            disabled={disabled}
                            style={[
                                styles.optionButton,
                                selected === option && styles.optionButtonActive,
                            ]}
                            onPress={() => onSelect(option)}
                        >
                            <Text
                                style={[
                                    styles.optionText,
                                    selected === option && styles.optionTextActive,
                                ]}
                            >
                                {optionLabel(option)}
                            </Text>
                        </Pressable>
                    ))}
                </View>
            </View>
        );
    }

    function renderSwitch(
        field:
            | "sounds_enabled"
            | "notifications_enabled"
            | "update_routine_after_workout"
            | "use_global_timers",
        label: string,
        description?: string
    ) {
        return (
            <View style={styles.settingRow}>
                <View style={styles.settingInfo}>
                    <Text style={styles.label}>{label}</Text>
                    {description && <Text style={styles.helperText}>{description}</Text>}
                </View>
                <Switch
                    accessibilityLabel={label}
                    value={settings?.[field] ?? false}
                    onValueChange={(value) => void updateSetting({ [field]: value })}
                />
            </View>
        );
    }

    return (
        <ScreenContainer scroll>
            <Text style={sharedStyles.screenTitle}>{t("settings")}</Text>
            <Card style={styles.card}>
                <Text style={sharedStyles.cardTitle}>{t("appearanceAndLanguage")}</Text>
                {renderOptions(t("theme"), ["dark", "light", "system"], preference, t, (value) => {
                    void setPreference(value).catch(() =>
                        showToast({ type: "error", message: t("themeSaveError") })
                    );
                })}
                {renderOptions(
                    t("language"),
                    ["en", "es"],
                    language,
                    (value) => (value === "en" ? "English" : "Español"),
                    (value) => {
                        void setLanguage(value).catch(() =>
                            showToast({ type: "error", message: t("languageSaveError") })
                        );
                    }
                )}
                {renderOptions(
                    t("exerciseModel"),
                    ["male", "female", "system"],
                    model,
                    t,
                    (value) => {
                        void setModel(value).catch(() =>
                            showToast({ type: "error", message: t("bodyProfileSaveError") })
                        );
                    },
                    !modelReady
                )}
                <Text style={styles.helperText}>{t("exerciseModelSystem")}</Text>
            </Card>
            {!settings ? (
                <Text style={styles.helperText}>{t("loading")}</Text>
            ) : (
                <>
                    <Card style={styles.card}>
                        <Text style={sharedStyles.cardTitle}>{t("workoutSettings")}</Text>
                        {renderSwitch(
                            "update_routine_after_workout",
                            t("updateRoutine"),
                            t("updateRoutineDescription")
                        )}
                        {renderSwitch("use_global_timers", t("globalTimers"))}
                        {settings.use_global_timers ? (
                            <>
                                <View>
                                    <Text style={styles.label}>{t("setRest")}</Text>
                                    <AppInput
                                        style={styles.input}
                                        value={globalSetRestInput}
                                        keyboardType="numeric"
                                        placeholder="90"
                                        onChangeText={setGlobalSetRestInput}
                                        onBlur={() =>
                                            saveGlobalRestInput(
                                                "global_set_rest_seconds",
                                                globalSetRestInput
                                            )
                                        }
                                    />
                                    <Text style={styles.helperText}>{t("setRestDescription")}</Text>
                                </View>

                                <View>
                                    <Text style={styles.label}>{t("exerciseRest")}</Text>
                                    <AppInput
                                        style={styles.input}
                                        value={globalExerciseRestInput}
                                        keyboardType="numeric"
                                        placeholder="120"
                                        onChangeText={setGlobalExerciseRestInput}
                                        onBlur={() =>
                                            saveGlobalRestInput(
                                                "global_exercise_rest_seconds",
                                                globalExerciseRestInput
                                            )
                                        }
                                    />
                                    <Text style={styles.helperText}>
                                        {t("exerciseRestDescription")}
                                    </Text>
                                </View>
                            </>
                        ) : null}
                    </Card>
                    <Card style={styles.card}>
                        <Text style={sharedStyles.cardTitle}>{t("soundsAndNotifications")}</Text>
                        {renderSwitch("sounds_enabled", t("sounds"), t("workoutSounds"))}
                        {renderSwitch(
                            "notifications_enabled",
                            t("notifications"),
                            t("enableNotifications")
                        )}
                    </Card>
                </>
            )}
        </ScreenContainer>
    );
}

const getStyles = createThemedStyles((colors) => ({
    card: {
        marginBottom: spacing.md,
        gap: spacing.md,
    },
    label: {
        color: colors.text,
        fontWeight: "800",
    },
    optionGroup: { gap: spacing.sm },
    row: {
        flexDirection: "row",
        gap: spacing.xs,
    },
    optionButton: {
        flex: 1,
        paddingVertical: 12,
        borderRadius: 10,
        backgroundColor: colors.background,
        alignItems: "center",
        borderWidth: 1,
        borderColor: colors.cardBorder,
    },
    optionButtonActive: {
        backgroundColor: colors.primary,
        borderColor: colors.primary,
    },
    optionText: {
        color: colors.text,
        fontWeight: "700",
        textAlign: "center",
    },
    optionTextActive: { color: colors.onAccent },
    input: {
        backgroundColor: colors.background,
        borderWidth: 1,
        borderColor: colors.cardBorder,
        borderRadius: 10,
        paddingHorizontal: 12,
        paddingVertical: 12,
        color: colors.text,
        marginTop: 6,
    },
    helperText: {
        color: colors.textSecondary,
        marginTop: 8,
    },
    settingRow: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
    },
    settingInfo: {
        flex: 1,
        marginRight: spacing.md,
    },
}));
