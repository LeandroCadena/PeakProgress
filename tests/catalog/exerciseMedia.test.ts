import { getExerciseMedia } from "../../src/utils/exerciseMedia";

it("keeps the original cover and animation available while female media is missing", () => {
    expect(getExerciseMedia({ image_url: "old.webp", animation_url: "old.gif" }, "female")).toEqual(
        { images: ["old.webp"], animation: "old.gif" }
    );
});

it("selects the two requested poses and matching animation", () => {
    const exercise = {
        image_url: "male.webp",
        male_alternate_image_url: "male-side.webp",
        animation_url: "male.gif",
        female_image_url: "female.webp",
        female_alternate_image_url: "female-side.webp",
        female_animation_url: "female.gif",
    };
    expect(getExerciseMedia(exercise, "male")).toEqual({
        images: ["male.webp", "male-side.webp"],
        animation: "male.gif",
    });
    expect(getExerciseMedia(exercise, "female")).toEqual({
        images: ["female.webp", "female-side.webp"],
        animation: "female.gif",
    });
});
