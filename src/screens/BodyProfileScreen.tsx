import { useState } from "react";
import { Text } from "react-native";

import AppButton from "../components/common/AppButton";
import AppInput from "../components/common/AppInput";
import Card from "../components/common/Card";
import ScreenContainer from "../components/common/ScreenContainer";
import { useBodyProfile } from "../context/BodyProfileContext";
import { useToast } from "../context/ToastContext";
import { useLanguage } from "../i18n/LanguageProvider";
import { createThemedStyles, spacing, useAppTheme } from "../theme";

const genders = ["male", "female", "other"] as const;

export default function BodyProfileScreen() {
    const { ready } = useBodyProfile();
    const { t } = useLanguage();
    return (
        <ScreenContainer scroll>
            {ready ? <BodyProfileForm /> : <Text>{t("loading")}</Text>}
        </ScreenContainer>
    );
}

function BodyProfileForm() {
    const { body, saveBody } = useBodyProfile();
    const { showToast } = useToast();
    const { t } = useLanguage();
    const { colors, sharedStyles } = useAppTheme();
    const styles = getStyles(colors);
    const [age, setAge] = useState(body.age?.toString() ?? "");
    const [height, setHeight] = useState(body.heightCm?.toString() ?? "");
    const [weight, setWeight] = useState(body.weightKg?.toString() ?? "");
    const [gender, setGender] = useState(body.gender);
    const [saving, setSaving] = useState(false);

    async function save() {
        const [ageValue, heightCm, weightKg] = [age, height, weight].map((value) =>
            value.trim() ? Number(value.trim().replace(",", ".")) : undefined
        );
        if (
            [ageValue, heightCm, weightKg].some(
                (value) => value !== undefined && (!Number.isFinite(value) || value <= 0)
            ) ||
            (ageValue !== undefined && (!Number.isInteger(ageValue) || ageValue > 130))
        ) {
            showToast({ type: "error", message: t("invalidBodyProfile") });
            return;
        }
        setSaving(true);
        try {
            await saveBody({ age: ageValue, heightCm, weightKg, gender });
            showToast({ type: "success", message: t("bodyProfileSaved") });
        } catch {
            showToast({ type: "error", message: t("bodyProfileSaveError") });
        } finally {
            setSaving(false);
        }
    }

    return (
        <Card style={styles.card}>
            <Text style={sharedStyles.screenTitle}>{t("bodyProfile")}</Text>
            <Text style={{ color: colors.textSecondary }}>{t("bodyProfileOptional")}</Text>
            <AppInput
                accessibilityLabel={t("bodyHeight")}
                placeholder={t("bodyHeight")}
                value={height}
                onChangeText={setHeight}
                keyboardType="decimal-pad"
            />
            <AppInput
                accessibilityLabel={t("bodyWeight")}
                placeholder={t("bodyWeight")}
                value={weight}
                onChangeText={setWeight}
                keyboardType="decimal-pad"
            />
            <AppInput
                accessibilityLabel={t("bodyAge")}
                placeholder={t("bodyAge")}
                value={age}
                onChangeText={setAge}
                keyboardType="number-pad"
            />
            <Text style={sharedStyles.cardTitle}>{t("bodyGender")}</Text>
            {genders.map((option) => (
                <AppButton
                    key={option}
                    title={t(option)}
                    variant={gender === option ? "primary" : "secondary"}
                    onPress={() => setGender(gender === option ? undefined : option)}
                />
            ))}
            <AppButton title={t("save")} disabled={saving} onPress={save} />
        </Card>
    );
}

const getStyles = createThemedStyles(() => ({ card: { gap: spacing.md } }));
