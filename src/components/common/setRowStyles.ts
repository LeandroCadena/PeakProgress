import { componentStyles, createThemedStyles, spacing, typography } from "../../theme";

export const getSetRowStyles = createThemedStyles((colors) => ({
    row: {
        flexDirection: "row",
        alignItems: "center",
        gap: spacing.xs,
        backgroundColor: colors.inputBackground,
        borderColor: colors.inputBorder,
        borderWidth: componentStyles.borderWidth,
        borderRadius: componentStyles.inputRadius,
    },
    setNumber: {
        marginLeft: spacing.sm,
        width: 22,
        color: colors.textSecondary,
        fontWeight: typography.weightBold,
    },
    setRow: {
        flex: 1,
        height: 36,
        minWidth: 0,
        marginRight: 30,
    },
    completionSlot: { width: 36, height: 36 },
}));
