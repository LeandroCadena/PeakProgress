import { useState } from "react";

import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { useLanguage } from "../i18n/LanguageProvider";
import { resetPersonalRecord } from "../services/progressService";
import { useWorkoutSessionStore } from "../store/workoutSessionStore";

export function useResetPersonalRecord() {
    const { user } = useAuth();
    const { t } = useLanguage();
    const { showToast } = useToast();
    const [exerciseId, setExerciseId] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);

    function requestReset(id: string) {
        setError(null);
        setExerciseId(id);
    }

    async function confirm() {
        if (!user?.id || !exerciseId) return;
        try {
            await resetPersonalRecord(user.id, exerciseId);
            const store = useWorkoutSessionStore.getState();
            store.removeExerciseRecord(exerciseId);
            const candidates = { ...store.exerciseRecordCandidatesById };
            delete candidates[exerciseId];
            store.setExerciseRecordCandidates(candidates);
            setExerciseId(null);
            showToast({ type: "success", message: t("personalRecordReset") });
        } catch {
            setError(t("resetPersonalRecordError"));
        }
    }

    return {
        requestReset,
        resetDialog: {
            visible: exerciseId !== null,
            title: t("resetPersonalRecord"),
            message: t("resetPersonalRecordConfirm"),
            confirmLabel: t("resetPersonalRecord"),
            cancelLabel: t("cancel"),
            errorMessage: error,
            onConfirm: confirm,
            onCancel: () => setExerciseId(null),
        },
    };
}
