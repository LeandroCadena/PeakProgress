import { Text } from "react-native";

import { useBodyProfile } from "../../context/BodyProfileContext";
import { useToast } from "../../context/ToastContext";
import { useLanguage } from "../../i18n/LanguageProvider";
import { spacing, useAppTheme } from "../../theme";
import AppButton from "../common/AppButton";
import Card from "../common/Card";

const choices = ["male", "female", "system"] as const;

export default function ExerciseModelSettings() {
    const { t } = useLanguage();
    const { sharedStyles } = useAppTheme();
    const { showToast } = useToast();
    const { preference, setPreference, ready } = useBodyProfile();
    return (
        <Card style={{ gap: spacing.sm, marginBottom: spacing.md }}>
            <Text style={sharedStyles.cardTitle}>{t("exerciseModel")}</Text>
            <Text style={sharedStyles.mutedText}>{t("exerciseModelSystem")}</Text>
            {choices.map((choice) => (
                <AppButton
                    key={choice}
                    title={t(choice)}
                    variant={preference === choice ? "primary" : "secondary"}
                    disabled={!ready}
                    onPress={() =>
                        void setPreference(choice).catch(() =>
                            showToast({ type: "error", message: t("bodyProfileSaveError") })
                        )
                    }
                />
            ))}
        </Card>
    );
}
