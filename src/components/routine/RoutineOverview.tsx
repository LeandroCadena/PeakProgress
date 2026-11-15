import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import { useCallback, useEffect, useState } from "react";
import { Image, Pressable, Text, View } from "react-native";

import { useAuth } from "../../context/AuthContext";
import { useBodyProfile } from "../../context/BodyProfileContext";
import { getLocalRoutine } from "../../database/repositories/routineRepository";
import { localizedCatalogLabel } from "../../i18n/exerciseText";
import { useLanguage } from "../../i18n/LanguageProvider";
import { getExerciseDetail } from "../../services/exerciseService";
import { getLastRoutineWorkout } from "../../services/historyService";
import { createThemedStyles, spacing, useAppTheme } from "../../theme";
import type { RoutineCover } from "../../types/routineCover";
import Card from "../common/Card";

import { getRoutineCoverImage } from "./routineCoverImages";

type Props = {
    routineId: string;
    exerciseIds: string[];
    cover?: RoutineCover;
    useSavedCover?: boolean;
};

export default function RoutineOverview({ routineId, exerciseIds, cover, useSavedCover }: Props) {
    const { user } = useAuth();
    const userId = user?.id;
    const { t, language, locale } = useLanguage();
    const { modelGender } = useBodyProfile();
    const { colors, sharedStyles } = useAppTheme();
    const styles = getStyles(colors);
    const [collapsed, setCollapsed] = useState(false);
    const [savedCover, setSavedCover] = useState<RoutineCover>();
    const [lastWorkout, setLastWorkout] = useState<string | null>();
    const [muscles, setMuscles] = useState<string[]>([]);
    const exerciseKey = [...new Set(exerciseIds.filter(Boolean))].sort().join(",");

    useFocusEffect(
        useCallback(() => {
            if (!userId) return;
            let active = true;
            void getLastRoutineWorkout(userId, routineId)
                .then((value) => {
                    if (active) setLastWorkout(value);
                })
                .catch(() => {
                    if (active) setLastWorkout(undefined);
                });
            if (useSavedCover) {
                void getLocalRoutine({ userId, routineId })
                    .then((routine) => {
                        if (active) setSavedCover(routine?.cover);
                    })
                    .catch(() => {
                        if (active) setSavedCover(undefined);
                    });
            }
            return () => {
                active = false;
            };
        }, [routineId, userId, useSavedCover])
    );

    useEffect(() => {
        let active = true;
        const ids = exerciseKey ? exerciseKey.split(",") : [];
        void Promise.allSettled(ids.map(getExerciseDetail)).then((results) => {
            if (!active) return;
            const names = results.flatMap((result) =>
                result.status === "fulfilled"
                    ? (result.value?.exercise_muscles?.map((entry) => entry.muscles?.name) ?? [])
                    : []
            );
            setMuscles([...new Set(names.filter((name): name is string => Boolean(name)))]);
        });
        return () => {
            active = false;
        };
    }, [exerciseKey]);

    const dateText = lastWorkout
        ? new Date(lastWorkout).toLocaleDateString(locale, {
              year: "numeric",
              month: "short",
              day: "numeric",
          })
        : t(lastWorkout === null ? "routineNeverTrained" : "routineHistoryUnavailable");
    const muscleText = [...new Set(muscles.map((name) => localizedCatalogLabel(name, language)))]
        .sort((a, b) => (a ?? "").localeCompare(b ?? "", locale))
        .join(", ");

    return (
        <Card style={styles.card}>
            <Pressable
                style={styles.heading}
                accessibilityRole="button"
                accessibilityState={{ expanded: !collapsed }}
                onPress={() => setCollapsed(!collapsed)}
            >
                <Text style={sharedStyles.cardTitle}>{t("routineOverview")}</Text>
                <Ionicons
                    name={collapsed ? "chevron-down" : "chevron-up"}
                    size={20}
                    color={colors.text}
                />
            </Pressable>
            {!collapsed && (
                <View style={styles.details}>
                    <Image
                        source={getRoutineCoverImage(
                            useSavedCover ? savedCover : cover,
                            modelGender
                        )}
                        style={styles.cover}
                    />
                    <View style={styles.metadata}>
                        <Text style={sharedStyles.cardTitle}>{t("routineLastTrained")}</Text>
                        <Text style={styles.secondary}>{dateText}</Text>
                        <Text style={sharedStyles.cardTitle}>{t("muscles")}</Text>
                        <Text style={styles.secondary}>{muscleText || t("routineNoMuscles")}</Text>
                    </View>
                </View>
            )}
        </Card>
    );
}

const getStyles = createThemedStyles((colors) => ({
    card: { marginBottom: spacing.md, gap: spacing.sm },
    heading: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        minHeight: 36,
    },
    details: { flexDirection: "row", alignItems: "flex-start", gap: spacing.md },
    cover: { width: 92, height: 92, borderRadius: 12 },
    metadata: { flex: 1, minWidth: 0 },
    secondary: { color: colors.textSecondary, marginBottom: spacing.sm },
}));
