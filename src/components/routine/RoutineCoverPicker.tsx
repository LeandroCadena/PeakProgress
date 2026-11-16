import { Image, type ImageContentPosition } from "expo-image";
import type { ReactNode } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { useBodyProfile } from "../../context/BodyProfileContext";
import { useLanguage } from "../../i18n/LanguageProvider";
import { createThemedStyles, spacing, useAppTheme } from "../../theme";
import { routineCovers, type RoutineCover } from "../../types/routineCover";
import AppButton from "../common/AppButton";
import Card from "../common/Card";

import { getRoutineCoverImage } from "./routineCoverImages";

const coverFocus: Record<RoutineCover, ImageContentPosition> = {
    chest: { top: "23%" },
    back: { top: "26%" },
    legs: { top: "82%" },
    shoulders: { top: "14%" },
    arms: { top: "16%" },
    core: { top: "44%" },
    fullBody: "center",
    chestTriceps: { top: "27%" },
    backTriceps: { top: "28%" },
    chestBiceps: { top: "15%" },
    legsShoulders: "center",
};

type Props = {
    visible: boolean;
    cover: RoutineCover;
    onSelect: (cover: RoutineCover) => void;
    onClose: () => void;
    children?: ReactNode;
    footer?: ReactNode;
    title?: string;
};

export default function RoutineCoverPicker({
    visible,
    cover,
    onSelect,
    onClose,
    children,
    footer,
    title,
}: Props) {
    const { t } = useLanguage();
    const { modelGender } = useBodyProfile();
    const { colors, sharedStyles } = useAppTheme();
    const styles = getStyles(colors);

    return (
        <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
            <View style={styles.backdrop}>
                <Card style={styles.panel}>
                    <Text style={sharedStyles.screenTitle}>{title ?? t("changeRoutineCover")}</Text>
                    {children}
                    <ScrollView
                        keyboardShouldPersistTaps="handled"
                        contentContainerStyle={styles.grid}
                    >
                        {routineCovers.map((option) => (
                            <Pressable
                                key={option}
                                accessibilityRole="button"
                                accessibilityState={{ selected: cover === option }}
                                onPress={() => onSelect(option)}
                                style={[styles.option, cover === option && styles.selected]}
                            >
                                <Image
                                    source={getRoutineCoverImage(option, modelGender)}
                                    contentFit={
                                        option === "fullBody" || option === "legsShoulders"
                                            ? "contain"
                                            : "cover"
                                    }
                                    contentPosition={coverFocus[option]}
                                    style={styles.image}
                                />
                                <Text style={styles.label}>{t(`cover_${option}`)}</Text>
                            </Pressable>
                        ))}
                    </ScrollView>
                    {footer}
                    <AppButton title={t("cancel")} onPress={onClose} variant="secondary" />
                </Card>
            </View>
        </Modal>
    );
}

const getStyles = createThemedStyles((colors) => ({
    backdrop: {
        ...StyleSheet.absoluteFill,
        backgroundColor: "#0009",
        justifyContent: "center",
        padding: spacing.lg,
    },
    panel: { maxHeight: "85%", gap: spacing.md },
    grid: {
        flexDirection: "row",
        flexWrap: "wrap",
        justifyContent: "space-between",
        rowGap: spacing.sm,
    },
    option: {
        width: "48%",
        borderWidth: 2,
        borderColor: colors.cardBorder,
        borderRadius: 12,
        overflow: "hidden",
    },
    selected: { borderColor: colors.primary },
    image: { width: "100%", aspectRatio: 1.5, backgroundColor: colors.inputBackground },
    label: { color: colors.text, padding: spacing.xs, textAlign: "center" },
}));
