import type { ImageSourcePropType } from "react-native";

import type { ModelGender } from "../../context/BodyProfileContext";
import type { RoutineCover } from "../../types/routineCover";

const routineCoverImages: Record<ModelGender, Record<RoutineCover, ImageSourcePropType>> = {
    male: {
        chest: require("../../../assets/routine-covers/chest/cover.webp"),
        back: require("../../../assets/routine-covers/back/cover.webp"),
        legs: require("../../../assets/routine-covers/legs/cover.webp"),
        shoulders: require("../../../assets/routine-covers/shoulders/cover.webp"),
        arms: require("../../../assets/routine-covers/arms/cover.webp"),
        core: require("../../../assets/routine-covers/core/cover.webp"),
        fullBody: require("../../../assets/routine-covers/full-body/cover.webp"),
        chestTriceps: require("../../../assets/routine-covers/chest-triceps/cover.webp"),
        backTriceps: require("../../../assets/routine-covers/back-triceps/cover.webp"),
        chestBiceps: require("../../../assets/routine-covers/chest-biceps/cover.webp"),
        legsShoulders: require("../../../assets/routine-covers/legs-shoulders/cover.webp"),
    },
    female: {
        chest: require("../../../assets/routine-covers/chest/female/cover.webp"),
        back: require("../../../assets/routine-covers/back/female/cover.webp"),
        legs: require("../../../assets/routine-covers/legs/female/cover.webp"),
        shoulders: require("../../../assets/routine-covers/shoulders/female/cover.webp"),
        arms: require("../../../assets/routine-covers/arms/female/cover.webp"),
        core: require("../../../assets/routine-covers/core/female/cover.webp"),
        fullBody: require("../../../assets/routine-covers/full-body/female/cover.webp"),
        chestTriceps: require("../../../assets/routine-covers/chest-triceps/female/cover.webp"),
        backTriceps: require("../../../assets/routine-covers/back-triceps/female/cover.webp"),
        chestBiceps: require("../../../assets/routine-covers/chest-biceps/female/cover.webp"),
        legsShoulders: require("../../../assets/routine-covers/legs-shoulders/female/cover.webp"),
    },
};

export function getRoutineCoverImage(cover: RoutineCover | undefined, gender: ModelGender) {
    return routineCoverImages[gender][cover ?? "fullBody"];
}
