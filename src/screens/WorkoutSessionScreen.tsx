import { Ionicons } from "@expo/vector-icons";
import { RouteProp, useRoute } from "@react-navigation/native";
import { useState } from "react";
import { Text, View } from "react-native";
import DraggableFlatList, { RenderItemParams } from "react-native-draggable-flatlist";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import ActionMenu from "../components/common/ActionMenu";
import AppButton from "../components/common/AppButton";
import AppDialog from "../components/common/AppDialog";
import EmptyStateCard from "../components/common/EmptyStateCard";
import LoadingCard from "../components/common/LoadingCard";
import ScreenContainer from "../components/common/ScreenContainer";
import RoutineOverview from "../components/routine/RoutineOverview";
import RestTimeEditor from "../components/workout/RestTimeEditor";
import RestTimerCard from "../components/workout/RestTimerCard";
import WorkoutExerciseCard from "../components/workout/WorkoutExerciseCard";
import { useResetPersonalRecord } from "../hooks/useResetPersonalRecord";
import { useWorkoutSession } from "../hooks/useWorkoutSession";
import { useLanguage } from "../i18n/LanguageProvider";
import { spacing, useAppTheme, createThemedStyles } from "../theme";
import { WorkoutSessionExercise, WorkoutSessionRouteParams } from "../types/workout";

type WorkoutDialogState =
    | { type: "deleteExercise"; exerciseId: string }
    | { type: "finishWorkout" }
    | null;

export default function WorkoutSessionScreen({ navigation }: any) {
    const { t } = useLanguage();
    const { requestReset, resetDialog } = useResetPersonalRecord();
    const { colors, sharedStyles } = useAppTheme();
    const styles = getStyles(colors);
    const route = useRoute<RouteProp<WorkoutSessionRouteParams, "WorkoutSession">>();
    const { sessionId, routineId, routineName } = route.params;
    const [openExerciseMenuId, setOpenExerciseMenuId] = useState<string | null>(null);

    const [dialog, setDialog] = useState<WorkoutDialogState>(null);
    const [dialogError, setDialogError] = useState<string | null>(null);

    const insets = useSafeAreaInsets();

    const {
        sessionExercises,
        savedSets,
        timer,
        lastTimerDuration,
        restEndAt,
        restartLastTimer,
        useGlobalTimers,
        globalSetRestSeconds,
        globalExerciseRestSeconds,
        addEmptySet,
        updateSetValue,
        toggleSetCompleted,
        deleteSet,
        finishWorkout,
        getSetInputValue,
        updateLocalSetValue,
        deleteSessionExercise,
        currentExerciseRecordLabel,
        updateWorkoutSetRest,
        updateWorkoutExerciseRest,
        isInitializingSession,
        retryInitializeSession,
        isFinishingWorkout,
        reorderSessionExercises,
        initializationError,
        isRoutineMenuOpen,
        setIsRoutineMenuOpen,
    } = useWorkoutSession({
        sessionId,
        routineId,
        routineName,
        onFinish: ({ updateRoutineAfterWorkout }) =>
            navigation.navigate("WorkoutSummary", {
                sessionId,
                routineId,
                routineName,
                updateRoutineAfterWorkout,
            }),
    });

    function handleDeleteExercise(exerciseId: string) {
        setOpenExerciseMenuId(null);
        setDialog({ type: "deleteExercise", exerciseId });
    }

    function handleFinishWorkout() {
        if (isFinishingWorkout || isInitializingSession || initializationError) return;

        setDialogError(null);
        setDialog({ type: "finishWorkout" });
    }

    async function confirmDialog() {
        if (!dialog) return;

        if (dialog.type === "deleteExercise") {
            await deleteSessionExercise(dialog.exerciseId);
            setDialog(null);
            return;
        }

        if (dialog.type === "finishWorkout") {
            setDialogError(null);

            try {
                await finishWorkout();
                setDialog(null);
            } catch (error: unknown) {
                setDialogError(error instanceof Error ? error.message : t("finishWorkoutError"));
            }
        }
    }

    return (
        <ScreenContainer contentStyle={styles.screenContent}>
            <View
                style={[
                    styles.headerContainer,
                    {
                        paddingTop: insets.top + spacing.md,
                    },
                ]}
            >
                <View style={styles.leftHeaderContainer}>
                    <ActionMenu
                        open={isRoutineMenuOpen}
                        onOpenChange={setIsRoutineMenuOpen}
                        items={[
                            {
                                key: "Settings",
                                label: t("settings"),
                                icon: "settings-outline",
                                onPress: () => {
                                    setIsRoutineMenuOpen(false);
                                    navigation.navigate("Settings");
                                },
                            },
                        ]}
                        trigger={
                            <Ionicons
                                name="ellipsis-vertical"
                                size={22}
                                color={colors.textSecondary}
                            />
                        }
                    />

                    <Text numberOfLines={1} style={sharedStyles.cardTitle}>
                        {routineName}
                    </Text>
                </View>

                <AppButton
                    title={isFinishingWorkout ? t("finishing") : t("finish")}
                    variant="primary"
                    disabled={isFinishingWorkout || isInitializingSession || !!initializationError}
                    onPress={handleFinishWorkout}
                    style={styles.rightHeaderContainer}
                    showChevron
                />
            </View>

            <DraggableFlatList
                data={sessionExercises}
                keyExtractor={(item) => item.id}
                keyboardShouldPersistTaps="always"
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.list}
                activationDistance={24}
                onDragEnd={({ data }) => {
                    reorderSessionExercises(data);
                }}
                onScrollBeginDrag={() => {
                    setOpenExerciseMenuId(null);
                }}
                onDragBegin={() => {
                    setOpenExerciseMenuId(null);
                }}
                ListHeaderComponent={
                    !isInitializingSession && !initializationError ? (
                        <RoutineOverview
                            routineId={routineId}
                            exerciseIds={sessionExercises.map((exercise) => exercise.exercise_id)}
                            useSavedCover
                        />
                    ) : null
                }
                ListEmptyComponent={
                    isInitializingSession ? (
                        <LoadingCard />
                    ) : initializationError ? (
                        <View style={styles.initializationErrorContainer}>
                            <EmptyStateCard
                                title={t("workoutLoadError")}
                                message={initializationError}
                            />

                            <AppButton
                                title={t("retry")}
                                variant="primary"
                                onPress={retryInitializeSession}
                            />
                        </View>
                    ) : (
                        <EmptyStateCard
                            title={t("noWorkoutExercises")}
                            message={t("addFirstWorkoutExercise")}
                        />
                    )
                }
                renderItem={({
                    item,
                    drag,
                    isActive,
                    getIndex,
                }: RenderItemParams<WorkoutSessionExercise>) => {
                    const index = getIndex() ?? 0;

                    const effectiveSetRestSeconds = useGlobalTimers
                        ? globalSetRestSeconds
                        : (item.rest_seconds ?? 90);

                    const effectiveExerciseRestSeconds = useGlobalTimers
                        ? globalExerciseRestSeconds
                        : (item.exercise_rest_seconds ?? 120);

                    return (
                        <View style={[styles.exerciseItem, isActive && styles.activeExerciseItem]}>
                            <WorkoutExerciseCard
                                exercise={item}
                                savedSets={savedSets[item.id] ?? []}
                                getSetInputValue={getSetInputValue}
                                updateLocalSetValue={updateLocalSetValue}
                                updateSetValue={updateSetValue}
                                toggleSetCompleted={toggleSetCompleted}
                                deleteSet={deleteSet}
                                addEmptySet={addEmptySet}
                                onDeleteExercise={() => handleDeleteExercise(item.id)}
                                onResetRecord={
                                    item.exercise_id
                                        ? () => {
                                              setOpenExerciseMenuId(null);
                                              requestReset(item.exercise_id);
                                          }
                                        : undefined
                                }
                                onMoreInfo={
                                    item.exercise_id
                                        ? () => {
                                              setOpenExerciseMenuId(null);
                                              navigation.navigate("ExerciseDetail", {
                                                  exerciseId: item.exercise_id,
                                              });
                                          }
                                        : undefined
                                }
                                onDrag={drag}
                                isDragging={isActive}
                                isActionsMenuOpen={openExerciseMenuId === item.id}
                                onActionsMenuOpenChange={(open) => {
                                    setOpenExerciseMenuId(open ? item.id : null);
                                }}
                                useGlobalTimers={useGlobalTimers}
                                effectiveSetRestSeconds={effectiveSetRestSeconds}
                                updateWorkoutSetRest={updateWorkoutSetRest}
                                currentExerciseRecord={currentExerciseRecordLabel(item.exercise_id)}
                            />

                            {index < sessionExercises.length - 1 ? (
                                <RestTimeEditor
                                    label={t("restBeforeExercise")}
                                    value={effectiveExerciseRestSeconds}
                                    editable={!useGlobalTimers}
                                    onChange={(value) => updateWorkoutExerciseRest(item.id, value)}
                                />
                            ) : null}
                        </View>
                    );
                }}
                ListFooterComponent={
                    <AppButton
                        title={t("addExercise")}
                        variant="success"
                        disabled={
                            isInitializingSession || !!initializationError || isFinishingWorkout
                        }
                        onPress={() =>
                            navigation.navigate("ExercisePicker", {
                                mode: "session",
                                sessionId,
                                currentCount:
                                    sessionExercises.length > 0
                                        ? Math.max(
                                              ...sessionExercises.map((item) => item.position ?? 0)
                                          ) + 1
                                        : 0,
                                currentExerciseIds: sessionExercises.map(
                                    (item) => item.exercise_id
                                ),
                            })
                        }
                    />
                }
            />

            {!isInitializingSession ? (
                <View
                    style={[
                        styles.footerContainer,
                        { paddingBottom: Math.max(insets.bottom, spacing.xs) },
                    ]}
                >
                    <RestTimerCard
                        timer={timer}
                        lastTimerDuration={lastTimerDuration}
                        restEndAt={restEndAt}
                        onRestart={restartLastTimer}
                    />
                </View>
            ) : null}

            <AppDialog
                visible={dialog !== null}
                title={
                    dialog?.type === "finishWorkout"
                        ? t("finishWorkoutQuestion")
                        : t("deleteExerciseQuestion")
                }
                message={
                    dialog?.type === "finishWorkout"
                        ? t("finishWorkoutConfirm")
                        : t("removeWorkoutExercise")
                }
                errorMessage={dialogError}
                confirmLabel={dialog?.type === "finishWorkout" ? t("finish") : t("delete")}
                cancelLabel={t("cancel")}
                variant={dialog?.type === "finishWorkout" ? "primary" : "danger"}
                onConfirm={confirmDialog}
                onCancel={() => {
                    setDialog(null);
                    setDialogError(null);
                }}
            />
            <AppDialog {...resetDialog} />
        </ScreenContainer>
    );
}

const getStyles = createThemedStyles((colors) => ({
    screenContent: {
        flex: 1,
        paddingBottom: 0,
    },
    headerContainer: {
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,

        zIndex: 20,
        elevation: 20,

        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",

        paddingHorizontal: spacing.lg,
        paddingTop: spacing.lg,
        paddingBottom: spacing.sm,

        backgroundColor: colors.background,

        borderBottomWidth: 1,
        borderBottomColor: colors.cardBorder,
    },
    leftHeaderContainer: {
        flexDirection: "row",
        flex: 6,
        justifyContent: "flex-start",
        alignItems: "center",
    },
    rightHeaderContainer: {
        flex: 5,
        paddingVertical: spacing.xs,
    },
    list: {
        gap: spacing.xs,
        paddingTop: 100,
        paddingBottom: 120,
    },
    footerContainer: {
        position: "absolute",
        left: 0,
        right: 0,
        bottom: 0,

        backgroundColor: colors.background,

        paddingHorizontal: spacing.lg,
        paddingTop: spacing.xs,

        borderTopWidth: 1,
        borderTopColor: colors.cardBorder,

        zIndex: 10,
        elevation: 10,
    },
    exerciseItem: {
        marginBottom: spacing.md,
    },
    activeExerciseItem: {
        opacity: 0.96,
        elevation: 6,
    },
    initializationErrorContainer: {
        gap: spacing.md,
    },
}));
