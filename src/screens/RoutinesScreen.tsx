import { useFocusEffect } from "@react-navigation/native";
import { useCallback, useEffect, useState } from "react";
import { FlatList, StyleSheet, Text } from "react-native";

import AppButton from "../components/common/AppButton";
import AppInput from "../components/common/AppInput";
import EmptyStateCard from "../components/common/EmptyStateCard";
import ScreenContainer from "../components/common/ScreenContainer";
import RoutineCard from "../components/routine/RoutineCard";
import RoutineCoverPicker from "../components/routine/RoutineCoverPicker";
import ActiveWorkoutBanner from "../components/workout/ActiveWorkoutBanner";
import ActiveWorkoutModal from "../components/workout/ActiveWorkoutModal";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { GUEST_USER_ID } from "../database/guestAccount";
import { getLocalRoutines } from "../database/repositories/routineRepository";
import { useLanguage } from "../i18n/LanguageProvider";
import { createRoutine as createRoutineService } from "../services/routineService";
import { hydrateMissingRemoteRoutines } from "../services/sync/routineInitialHydrationService";
import { syncRemoteRoutineDeletions } from "../services/sync/routineRemoteDeletionService";
import {
    createWorkoutSession,
    getActiveWorkoutSession,
    getOrCreateWorkoutAfterDiscard,
} from "../services/workoutService";
import { useWorkoutSessionStore } from "../store/workoutSessionStore";
import { subscribeToRoutineChanges } from "../sync/routineEvents";
import { spacing, useAppTheme } from "../theme";
import { Routine } from "../types/routine";
import type { RoutineCover } from "../types/routineCover";

export default function RoutinesScreen({ navigation }: any) {
    const { t } = useLanguage();
    const { sharedStyles } = useAppTheme();
    const { user } = useAuth();
    const userId = user?.id;
    const { showToast } = useToast();
    const [activeSession, setActiveSession] = useState<any>(null);
    const localSessionId = useWorkoutSessionStore((state) => state.sessionId);
    const localRestTimerEndAt = useWorkoutSessionStore((state) => state.restTimerEndAt);
    const [now, setNow] = useState(() => Date.now());

    const [routines, setRoutines] = useState<Routine[]>([]);
    const [name, setName] = useState("");
    const [creating, setCreating] = useState(false);
    const [showCreate, setShowCreate] = useState(false);
    const [cover, setCover] = useState<RoutineCover>("fullBody");

    const [activeWorkoutModalVisible, setActiveWorkoutModalVisible] = useState(false);
    const [activeWorkout, setActiveWorkout] = useState<any>(null);
    const [pendingRoutine, setPendingRoutine] = useState<Routine | null>(null);
    const [startingRoutineId, setStartingRoutineId] = useState<string | null>(null);

    useEffect(() => {
        const intervalId = setInterval(() => {
            setNow(Date.now());
        }, 1000);

        return () => clearInterval(intervalId);
    }, []);

    const fetchRoutines = useCallback(async () => {
        if (!userId) {
            setRoutines([]);
            return;
        }

        try {
            const localRoutines = await getLocalRoutines(userId);

            setRoutines(localRoutines);
        } catch (error: unknown) {
            showToast({
                type: "error",
                message: error instanceof Error ? error.message : t("routinesLoadError"),
            });
        }
    }, [userId, showToast, t]);

    useEffect(() => {
        if (!userId) return;

        return subscribeToRoutineChanges((changedUserId) => {
            if (changedUserId === userId) {
                void fetchRoutines();
            }
        });
    }, [userId, fetchRoutines]);

    const hydrateRoutines = useCallback(async () => {
        if (!userId || userId === GUEST_USER_ID) return;

        try {
            await syncRemoteRoutineDeletions(userId);
            await hydrateMissingRemoteRoutines(userId);
            await fetchRoutines();
        } catch (error) {
            console.warn("Routine hydration unavailable:", error);
        }
    }, [userId, fetchRoutines]);

    const fetchActiveSession = useCallback(async () => {
        if (!user) return;

        try {
            const data = await getActiveWorkoutSession(user.id);
            setActiveSession(data);
        } catch (error) {
            console.log("Active workout error:", error);
        }
    }, [user]);

    useFocusEffect(
        useCallback(() => {
            void fetchRoutines();
            void fetchActiveSession();
            void hydrateRoutines();
        }, [fetchRoutines, fetchActiveSession, hydrateRoutines])
    );

    async function createRoutine() {
        if (!user?.id) {
            showToast({
                type: "error",
                message: "User is not logged in",
            });
            return;
        }

        if (!name.trim() || creating) return;
        setCreating(true);
        try {
            const routineName = name.trim();
            const routineId = await createRoutineService({
                userId: user.id,
                name: routineName,
                cover,
            });
            setShowCreate(false);
            navigation.navigate("RoutineDetail", { routineId, routineName });
        } catch (error: any) {
            showToast({
                type: "error",
                message: error instanceof Error ? error.message : t("createRoutineError"),
            });
        } finally {
            setCreating(false);
        }
    }

    async function startWorkout(routine: Routine) {
        if (!user) {
            showToast({
                type: "error",
                message: t("userNotFound"),
            });
            return;
        }
        if (startingRoutineId) return;

        setStartingRoutineId(routine.id);

        try {
            const active = await getActiveWorkoutSession(user.id);

            if (active) {
                setActiveWorkout(active);
                setPendingRoutine(routine);
                setActiveWorkoutModalVisible(true);
                return;
            }

            const session = await createWorkoutSession({
                userId: user.id,
                routineId: routine.id,
            });

            navigation.navigate("WorkoutSession", {
                sessionId: session.id,
                routineId: routine.id,
                routineName: routine.name,
            });
        } catch (error: any) {
            showToast({
                type: "error",
                message: error instanceof Error ? error.message : t("startWorkoutError"),
            });
        } finally {
            setStartingRoutineId(null);
        }
    }

    function getElapsedText(startedAt: string) {
        const diffMs = now - new Date(startedAt).getTime();
        const minutes = Math.floor(diffMs / 60000);
        const hours = Math.floor(minutes / 60);
        const restMinutes = minutes % 60;

        if (hours > 0) return `${hours}h ${restMinutes}m`;
        return `${minutes}m`;
    }

    function resumeActiveWorkout() {
        if (!activeWorkout) return;

        setActiveWorkoutModalVisible(false);

        navigation.navigate("WorkoutSession", {
            sessionId: activeWorkout.id,
            routineId: activeWorkout.routine_id,
            routineName: getActiveRoutineName(activeWorkout) ?? t("workout"),
        });
    }

    async function discardAndStartWorkout() {
        if (!user || !activeWorkout || !pendingRoutine) return;
        if (startingRoutineId) return;

        setStartingRoutineId(pendingRoutine.id);

        try {
            setActiveWorkoutModalVisible(false);

            const session = await getOrCreateWorkoutAfterDiscard({
                userId: user.id,
                routineId: pendingRoutine.id,
                activeSessionId: activeWorkout.id,
            });

            navigation.navigate("WorkoutSession", {
                sessionId: session.id,
                routineId: pendingRoutine.id,
                routineName: pendingRoutine.name,
            });
        } catch (error: any) {
            showToast({
                type: "error",
                message: error instanceof Error ? error.message : t("discardWorkoutError"),
            });
        } finally {
            setStartingRoutineId(null);
        }
    }

    function getActiveRoutineName(active: any) {
        if (!active) return t("workout");

        return Array.isArray(active.routines) ? active.routines[0]?.name : active.routines?.name;
    }

    function getRestRemainingText(restTimerEndAt?: string | null) {
        if (!restTimerEndAt) return undefined;

        const remainingSeconds = Math.max(
            0,
            Math.ceil((new Date(restTimerEndAt).getTime() - now) / 1000)
        );

        if (remainingSeconds <= 0) return undefined;

        return `${remainingSeconds}s`;
    }

    return (
        <ScreenContainer>
            <FlatList
                data={routines}
                keyExtractor={(item) => item.id}
                contentContainerStyle={styles.listContent}
                showsVerticalScrollIndicator={false}
                ListHeaderComponent={
                    <>
                        <Text style={sharedStyles.screenTitle}>{t("routines")}</Text>

                        {activeSession ? (
                            <ActiveWorkoutBanner
                                routineName={getActiveRoutineName(activeSession) ?? t("workout")}
                                elapsedText={getElapsedText(activeSession.started_at)}
                                restRemainingText={getRestRemainingText(
                                    activeSession.id === localSessionId
                                        ? localRestTimerEndAt
                                        : activeSession.rest_timer_end_at
                                )}
                                onPress={() =>
                                    navigation.navigate("WorkoutSession", {
                                        sessionId: activeSession.id,
                                        routineId: activeSession.routine_id,
                                        routineName:
                                            getActiveRoutineName(activeSession) ?? t("workout"),
                                    })
                                }
                            />
                        ) : null}

                        <AppButton
                            style={styles.startButton}
                            title={t("createRoutine")}
                            variant="primary"
                            onPress={() => {
                                setName("");
                                setCover("fullBody");
                                setShowCreate(true);
                            }}
                        />
                    </>
                }
                ListEmptyComponent={
                    <EmptyStateCard title={t("noRoutines")} message={t("createFirstRoutine")} />
                }
                renderItem={({ item }) => (
                    <RoutineCard
                        title={item.name}
                        cover={item.cover}
                        onEdit={() =>
                            navigation.navigate("RoutineDetail", {
                                routineId: item.id,
                                routineName: item.name,
                            })
                        }
                        startDisabled={Boolean(startingRoutineId)}
                        onStart={() => startWorkout(item)}
                    />
                )}
                ListFooterComponent={
                    activeWorkout ? (
                        <ActiveWorkoutModal
                            visible={activeWorkoutModalVisible}
                            routineName={getActiveRoutineName(activeWorkout) ?? t("workout")}
                            onResume={resumeActiveWorkout}
                            onDiscardAndStart={discardAndStartWorkout}
                            onCancel={() => setActiveWorkoutModalVisible(false)}
                            isStarting={Boolean(startingRoutineId)}
                        />
                    ) : null
                }
            />
            <RoutineCoverPicker
                visible={showCreate}
                cover={cover}
                onSelect={setCover}
                onClose={() => {
                    if (!creating) setShowCreate(false);
                }}
                title={t("createRoutine")}
                footer={
                    <AppButton
                        title={t("createRoutine")}
                        disabled={creating || !name.trim()}
                        onPress={createRoutine}
                    />
                }
            >
                <AppInput
                    value={name}
                    onChangeText={setName}
                    placeholder={t("routineName")}
                    accessibilityLabel={t("routineName")}
                    autoCapitalize="sentences"
                    maxLength={100}
                    editable={!creating}
                />
            </RoutineCoverPicker>
        </ScreenContainer>
    );
}

const styles = StyleSheet.create({
    listContent: {
        gap: spacing.md,
    },
    startButton: {
        marginBottom: spacing.sm,
    },
});
