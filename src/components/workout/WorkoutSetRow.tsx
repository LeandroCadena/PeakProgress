import { View, Pressable, Text } from "react-native";

import { useLanguage } from "../../i18n/LanguageProvider";
import { componentStyles, useAppTheme, createThemedStyles } from "../../theme";
import { WorkoutSessionSet } from "../../types/workout";
import { sanitizeIntegerInput, sanitizeWeightInput } from "../../utils/numberInput";
import SetInput from "../common/SetInput";
import { getSetRowStyles } from "../common/setRowStyles";
import SwipeableCard from "../common/SwipeableCard";

type WorkoutSetRowProps = {
    set: WorkoutSessionSet;
    isPersonalRecord?: boolean;
    displaySetNumber: number;
    weightValue: string;
    repsValue: string;
    isTemporarySet?: boolean;
    onWeightChange: (value: string) => void;
    onRepsChange: (value: string) => void;
    onWeightBlur: (value: string) => void;
    onRepsBlur: (value: string) => void;
    onToggleCompleted: () => void;
    onDelete: () => void;
};

export default function WorkoutSetRow({
    set,
    weightValue,
    repsValue,
    onWeightChange,
    onRepsChange,
    onWeightBlur,
    onRepsBlur,
    onToggleCompleted,
    onDelete,
    isPersonalRecord,
    displaySetNumber,
    isTemporarySet,
}: WorkoutSetRowProps) {
    const { t } = useLanguage();
    const { colors } = useAppTheme();
    const rowStyles = getSetRowStyles(colors);
    const styles = getStyles(colors);
    return (
        <SwipeableCard compact enabled={!isTemporarySet} onActionPress={onDelete}>
            <View style={rowStyles.row}>
                <Text style={rowStyles.setNumber}>{displaySetNumber}</Text>

                <SetInput
                    style={rowStyles.setRow}
                    accessibilityLabel={t("weight")}
                    keyboardType="decimal-pad"
                    selectTextOnFocus
                    value={weightValue}
                    disabled={set.is_completed}
                    onChangeText={(value) => onWeightChange(sanitizeWeightInput(value))}
                    onEndEditing={(event) =>
                        onWeightBlur(sanitizeWeightInput(event.nativeEvent.text))
                    }
                />

                <SetInput
                    style={rowStyles.setRow}
                    accessibilityLabel={t("reps")}
                    keyboardType="number-pad"
                    selectTextOnFocus
                    value={repsValue}
                    disabled={set.is_completed}
                    onChangeText={(value) => onRepsChange(sanitizeIntegerInput(value))}
                    onEndEditing={(event) =>
                        onRepsBlur(sanitizeIntegerInput(event.nativeEvent.text))
                    }
                />

                <Pressable
                    style={[
                        rowStyles.completionSlot,
                        styles.checkbox,
                        set.is_completed && styles.checkboxChecked,
                        isPersonalRecord && styles.personalRecordCheckbox,
                    ]}
                    onPress={onToggleCompleted}
                    disabled={isTemporarySet}
                >
                    <Text style={styles.checkboxText}>{set.is_completed ? "✓" : ""}</Text>
                </Pressable>
            </View>
        </SwipeableCard>
    );
}

const getStyles = createThemedStyles((colors) => ({
    checkbox: {
        borderRadius: 10,
        borderWidth: componentStyles.borderWidth,
        borderColor: colors.success,
        alignItems: "center",
        justifyContent: "center",
    },
    checkboxChecked: {
        backgroundColor: colors.success,
    },
    personalRecordCheckbox: {
        borderColor: colors.warning,
        backgroundColor: colors.warningDark,
    },
    checkboxText: {
        color: colors.text,
        fontWeight: "800",
    },
}));
