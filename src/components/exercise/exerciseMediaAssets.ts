import { Image, type ImageSourcePropType } from "react-native";

import type { ModelGender } from "../../context/BodyProfileContext";
import type { Exercise } from "../../types/exercise";
import { getExerciseMedia } from "../../utils/exerciseMedia";

const squatId = "10a40be1-8868-50bd-87cc-da82b9630ee9";

type Media = { images: ImageSourcePropType[]; animation?: number | { uri: string } };
const squat: Record<ModelGender, Media> = {
    male: {
        images: [
            require("../../../assets/exercise-media/bodyweight-squat/male/start/cover.webp"),
            require("../../../assets/exercise-media/bodyweight-squat/male/bottom/cover.webp"),
        ],
        animation: require("../../../assets/exercise-media/bodyweight-squat/male/demo.gif"),
    },
    female: {
        images: [
            require("../../../assets/exercise-media/bodyweight-squat/female/start/cover.webp"),
            require("../../../assets/exercise-media/bodyweight-squat/female/bottom/cover.webp"),
        ],
        animation: require("../../../assets/exercise-media/bodyweight-squat/female/demo.gif"),
    },
};

export function getExerciseMediaAssets(exercise: Exercise, gender: ModelGender): Media {
    const { images, animation } = getExerciseMedia(exercise, gender);
    const remote = {
        images: images.map((uri) => ({ uri })),
        animation: animation ? { uri: animation } : undefined,
    };
    if (exercise.id !== squatId) return remote;

    const hasImages =
        gender === "female"
            ? Boolean(exercise.female_image_url || exercise.female_alternate_image_url)
            : Boolean(exercise.male_alternate_image_url);
    const hasAnimation =
        gender === "female" ? Boolean(exercise.female_animation_url) : Boolean(animation);
    return {
        images: hasImages ? remote.images : squat[gender].images,
        animation: hasAnimation ? remote.animation : squat[gender].animation,
    };
}

export function getBundledExerciseCoverUri(
    exerciseId: string | null | undefined,
    gender: ModelGender
) {
    return exerciseId === squatId
        ? Image.resolveAssetSource(squat[gender].images[0])?.uri
        : undefined;
}
