import { RouteProp, useRoute } from "@react-navigation/native";
import { Image as ExerciseImage } from "expo-image";
import { useCallback, useEffect, useState } from "react";
import { Text, View } from "react-native";

import Card from "../components/common/Card";
import EmptyStateCard from "../components/common/EmptyStateCard";
import LoadingCard from "../components/common/LoadingCard";
import ScreenContainer from "../components/common/ScreenContainer";
import { getExerciseMediaAssets } from "../components/exercise/exerciseMediaAssets";
import { useBodyProfile } from "../context/BodyProfileContext";
import { localizedExerciseText, localizedCatalogLabel } from "../i18n/exerciseText";
import { useLanguage } from "../i18n/LanguageProvider";
import { getExerciseDetail } from "../services/exerciseService";
import { componentStyles, spacing, typography, useAppTheme, createThemedStyles } from "../theme";

type RouteParams = {
    ExerciseDetail: {
        exerciseId: string;
    };
};

export default function ExerciseDetailScreen() {
    const { modelGender } = useBodyProfile();
    const { language, t } = useLanguage();
    const { colors, sharedStyles } = useAppTheme();
    const styles = getStyles(colors);
    const route = useRoute<RouteProp<RouteParams, "ExerciseDetail">>();
    const { exerciseId } = route.params;

    const [exercise, setExercise] = useState<Awaited<ReturnType<typeof getExerciseDetail>>>(null);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState<string | null>(null);

    const fetchExerciseDetail = useCallback(async () => {
        setLoading(true);
        setLoadError(null);

        try {
            const data = await getExerciseDetail(exerciseId);
            setExercise(data);
        } catch (error: unknown) {
            setExercise(null);

            const message = error instanceof Error ? error.message : t("exerciseDetailLoadError");

            setLoadError(message);
        } finally {
            setLoading(false);
        }
    }, [exerciseId, t]);

    useEffect(() => {
        fetchExerciseDetail();
    }, [exerciseId, fetchExerciseDetail]);

    if (loading) {
        return (
            <ScreenContainer>
                <LoadingCard />
            </ScreenContainer>
        );
    }

    if (!exercise) {
        return (
            <ScreenContainer>
                <EmptyStateCard
                    title={t("exerciseUnavailable")}
                    message={loadError ?? t("exerciseMissing")}
                />
            </ScreenContainer>
        );
    }

    const muscles =
        exercise.exercise_muscles
            ?.map((item) => localizedCatalogLabel(item.muscles?.name ?? null, language))
            .filter(Boolean)
            .join(", ") || t("noMusclesListed");

    const { images, animation } = getExerciseMediaAssets(exercise, modelGender);
    const name = localizedExerciseText(exercise, "name", language);
    const description = localizedExerciseText(exercise, "description", language);
    const instructions = localizedExerciseText(exercise, "instructions", language);
    const tips = localizedExerciseText(exercise, "tips", language);

    return (
        <ScreenContainer scroll>
            <Card style={[styles.infoCard, styles.header]}>
                {images[0] ? (
                    <ExerciseImage source={images[0]} style={styles.thumbnail} contentFit="contain" />
                ) : (
                    <View style={[styles.thumbnail, styles.imagePlaceholder]}>
                        <Text style={styles.placeholderText}>{t("noExerciseImage")}</Text>
                    </View>
                )}
                <View style={styles.headerText}>
                    <Text style={styles.title}>{name}</Text>
                    <Text style={styles.meta}>
                        {localizedCatalogLabel(exercise.difficulty, language) ?? t("noDifficulty")}
                    </Text>
                    <Text style={styles.meta}>
                        {localizedCatalogLabel(exercise.equipment, language) ?? t("noEquipment")}
                    </Text>
                </View>
            </Card>

            {animation || instructions ? (
                <Card style={styles.infoCard}>
                    <Text style={sharedStyles.screenTitle}>{t("execution")}</Text>
                    {animation ? (
                        <ExerciseImage source={animation} style={styles.animation} contentFit="contain" />
                    ) : null}
                    {instructions ? (
                        <Text style={[styles.text, styles.instructions]}>{instructions}</Text>
                    ) : null}
                </Card>
            ) : null}

            <Card style={styles.infoCard}>
                <Text style={sharedStyles.screenTitle}>{t("muscles")}</Text>
                <Text style={styles.text}>{muscles}</Text>
            </Card>

            {description ? (
                <Card style={styles.infoCard}>
                    <Text style={sharedStyles.screenTitle}>{t("description")}</Text>
                    <Text style={styles.text}>{description}</Text>
                </Card>
            ) : null}

            {tips ? (
                <Card style={styles.infoCard}>
                    <Text style={sharedStyles.screenTitle}>{t("tips")}</Text>
                    <Text style={styles.text}>{tips}</Text>
                </Card>
            ) : null}
        </ScreenContainer>
    );
}

const getStyles = createThemedStyles((colors) => ({
    header: {
        flexDirection: "row",
        alignItems: "center",
        gap: spacing.md,
    },
    headerText: {
        flex: 1,
        minWidth: 0,
    },
    thumbnail: {
        width: 96,
        height: 96,
        borderRadius: componentStyles.cardRadius,
        backgroundColor: colors.card,
    },
    imagePlaceholder: {
        alignItems: "center",
        justifyContent: "center",
        padding: spacing.xs,
    },
    placeholderText: {
        textAlign: "center",
        color: colors.textSecondary,
    },
    title: {
        color: colors.text,
        fontSize: typography.title,
        fontWeight: typography.weightExtraBold,
    },
    meta: {
        color: colors.textSecondary,
        marginTop: spacing.xs,
    },
    infoCard: {
        marginBottom: spacing.md,
    },
    text: {
        color: colors.textSecondary,
        lineHeight: 22,
    },
    instructions: {
        marginTop: spacing.sm,
    },
    animation: {
        width: "100%",
        aspectRatio: 1,
        borderRadius: componentStyles.cardRadius,
        marginTop: spacing.sm,
        backgroundColor: colors.card,
    },
}));
