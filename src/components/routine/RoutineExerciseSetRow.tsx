import { useEffect, useState } from "react";
import { Text, View } from "react-native";

import { useLanguage } from "../../i18n/LanguageProvider";
import { useAppTheme } from "../../theme";
import { RoutineExerciseSet } from "../../types/routine";
import {
    displayZeroAsEmpty,
    sanitizeIntegerInput,
    sanitizeWeightInput,
} from "../../utils/numberInput";
import SetInput from "../common/SetInput";
import { getSetRowStyles } from "../common/setRowStyles";
import SwipeableCard from "../common/SwipeableCard";

type Props = {
    set: RoutineExerciseSet;
    displaySetNumber: number;
    onDraftChange: (field: "weight" | "reps", value: string) => void;
    onUpdate: (field: "weight" | "reps", value: string) => void;
    onDelete: () => void;
    isTemporarySet?: boolean;
};

export default function RoutineExerciseSetRow({
    set,
    displaySetNumber,
    onDraftChange,
    onUpdate,
    onDelete,
    isTemporarySet,
}: Props) {
    const { t } = useLanguage();
    const { colors } = useAppTheme();
    const rowStyles = getSetRowStyles(colors);
    const [weightValue, setWeightValue] = useState(displayZeroAsEmpty(set.weight));

    const [repsValue, setRepsValue] = useState(displayZeroAsEmpty(set.reps));

    useEffect(() => {
        setWeightValue(displayZeroAsEmpty(set.weight));

        setRepsValue(displayZeroAsEmpty(set.reps));
    }, [set.id, set.weight, set.reps]);

    function handleWeightChange(value: string) {
        const sanitizedValue = sanitizeWeightInput(value);

        setWeightValue(sanitizedValue);

        onDraftChange("weight", sanitizedValue);
    }

    function handleRepsChange(value: string) {
        const sanitizedValue = sanitizeIntegerInput(value);

        setRepsValue(sanitizedValue);

        onDraftChange("reps", sanitizedValue);
    }

    return (
        <SwipeableCard compact enabled={!isTemporarySet} onActionPress={onDelete}>
            <View style={rowStyles.row}>
                <Text style={rowStyles.setNumber}>{displaySetNumber}</Text>

                <SetInput
                    style={rowStyles.setRow}
                    value={weightValue}
                    accessibilityLabel={t("weight")}
                    keyboardType="decimal-pad"
                    selectTextOnFocus
                    onChangeText={handleWeightChange}
                    onEndEditing={() => onUpdate("weight", weightValue)}
                />

                <SetInput
                    style={rowStyles.setRow}
                    value={repsValue}
                    accessibilityLabel={t("reps")}
                    keyboardType="number-pad"
                    selectTextOnFocus
                    onChangeText={handleRepsChange}
                    onEndEditing={() => onUpdate("reps", repsValue)}
                />
                <View style={rowStyles.completionSlot} />
            </View>
        </SwipeableCard>
    );
}
