import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import { AppState, View, Text, Pressable } from "react-native";
import Animated, {
    cancelAnimation,
    Easing,
    useAnimatedStyle,
    useSharedValue,
    withTiming,
} from "react-native-reanimated";

import { useLanguage } from "../../i18n/LanguageProvider";
import { spacing, typography, useAppTheme, createThemedStyles } from "../../theme";

type Props = {
    timer: number;
    lastTimerDuration: number;
    restEndAt: number | null;
    onRestart: () => void;
};

export default function RestTimerCard({ timer, lastTimerDuration, restEndAt, onRestart }: Props) {
    const { t } = useLanguage();
    const { colors } = useAppTheme();
    const styles = getStyles(colors);
    const progress =
        lastTimerDuration > 0 ? Math.min(1, Math.max(0, timer / lastTimerDuration)) : 0;

    const remaining = useSharedValue(0);
    const [foregroundRevision, setForegroundRevision] = useState(0);

    useEffect(() => {
        const subscription = AppState.addEventListener("change", (state) => {
            if (state === "active") setForegroundRevision((revision) => revision + 1);
        });
        return () => subscription.remove();
    }, []);

    useEffect(() => {
        const milliseconds = restEndAt ? Math.max(0, restEndAt - Date.now()) : 0;
        const fraction =
            lastTimerDuration > 0 ? Math.min(1, milliseconds / (lastTimerDuration * 1000)) : 0;
        remaining.set(fraction);
        if (milliseconds > 0 && fraction > 0) {
            remaining.set(withTiming(0, { duration: milliseconds, easing: Easing.linear }));
        }
        return () => cancelAnimation(remaining);
    }, [lastTimerDuration, restEndAt, remaining, foregroundRevision]);

    const fillStyle = useAnimatedStyle(() => ({ width: `${remaining.get() * 100}%` }));

    return (
        <View style={styles.header}>
            <Text style={styles.timer}>{timer}s</Text>
            <View
                style={styles.track}
                accessible
                accessibilityRole="progressbar"
                accessibilityLabel={t("restTimerProgress")}
                accessibilityValue={{ min: 0, max: 100, now: Math.round(progress * 100) }}
            >
                <Animated.View style={[styles.fill, fillStyle]} />
            </View>
            <Pressable
                style={[styles.restartButton, lastTimerDuration <= 0 && styles.disabled]}
                onPress={onRestart}
                disabled={lastTimerDuration <= 0}
                accessibilityRole="button"
                accessibilityLabel={t("restartRestTimer")}
            >
                <Ionicons name="reload-outline" size={20} color={colors.text} />
            </Pressable>
        </View>
    );
}

const getStyles = createThemedStyles((colors) => ({
    header: { flexDirection: "row", alignItems: "center", gap: spacing.md },
    timer: {
        color: colors.text,
        fontSize: 24,
        fontWeight: typography.weightExtraBold,
        fontVariant: ["tabular-nums"],
    },
    track: {
        flex: 1,
        height: 5,
        borderRadius: 3,
        backgroundColor: colors.cardBorder,
        overflow: "hidden",
    },
    fill: { height: "100%", backgroundColor: "#F97316" },
    restartButton: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: colors.card,
        alignItems: "center",
        justifyContent: "center",
        borderWidth: 1,
        borderColor: colors.cardBorder,
    },
    disabled: { opacity: 0.45 },
}));
