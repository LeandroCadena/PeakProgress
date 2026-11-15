import { useEffect, useState } from "react";

import { getBundledExerciseCoverUri } from "../components/exercise/exerciseMediaAssets";
import { useBodyProfile } from "../context/BodyProfileContext";
import { getExerciseDetail } from "../services/exerciseService";

export function useExerciseCover(exerciseId: string | null | undefined, fallback?: string | null) {
    const { modelGender } = useBodyProfile();
    const [cover, setCover] = useState<{ exerciseId: string; uri: string }>();

    useEffect(() => {
        if (!exerciseId || modelGender !== "female") return;
        let active = true;
        void getExerciseDetail(exerciseId)
            .then((exercise) => {
                const uri =
                    exercise && (exercise.female_image_url || exercise.female_alternate_image_url);
                if (active && uri) setCover({ exerciseId, uri });
            })
            .catch(() => {});
        return () => {
            active = false;
        };
    }, [exerciseId, modelGender]);

    const baseCover = getBundledExerciseCoverUri(exerciseId, modelGender) ?? fallback;
    return modelGender === "female" && cover?.exerciseId === exerciseId
        ? cover?.uri || baseCover
        : baseCover;
}
