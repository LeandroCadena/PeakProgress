import type { ModelGender } from "../context/BodyProfileContext";
import type { Exercise } from "../types/exercise";

type ExerciseMedia = Pick<
    Exercise,
    | "image_url"
    | "animation_url"
    | "male_alternate_image_url"
    | "female_image_url"
    | "female_alternate_image_url"
    | "female_animation_url"
>;

export function getExerciseMedia(exercise: ExerciseMedia, gender: ModelGender) {
    const maleImages = [exercise.image_url, exercise.male_alternate_image_url].filter(
        Boolean
    ) as string[];
    const femaleImages = [exercise.female_image_url, exercise.female_alternate_image_url].filter(
        Boolean
    ) as string[];
    return {
        images: gender === "female" && femaleImages.length ? femaleImages : maleImages,
        animation:
            gender === "female"
                ? exercise.female_animation_url || exercise.animation_url
                : exercise.animation_url,
    };
}
