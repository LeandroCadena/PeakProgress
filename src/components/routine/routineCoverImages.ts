import type { ImageSourcePropType } from "react-native";

import type { RoutineCover } from "../../types/routineCover";

export const defaultRoutineCover: ImageSourcePropType = require("../../../assets/routine-covers/full-body/cover.webp");

export const routineCoverImages: Record<RoutineCover, ImageSourcePropType> = {
    chest: require("../../../assets/routine-covers/chest/cover.webp"),
    back: require("../../../assets/routine-covers/back/cover.webp"),
    legs: require("../../../assets/routine-covers/legs/cover.webp"),
    shoulders: require("../../../assets/routine-covers/shoulders/cover.webp"),
    arms: require("../../../assets/routine-covers/arms/cover.webp"),
    core: require("../../../assets/routine-covers/core/cover.webp"),
    fullBody: defaultRoutineCover,
    chestTriceps: require("../../../assets/routine-covers/chest-triceps/cover.webp"),
    backTriceps: require("../../../assets/routine-covers/back-triceps/cover.webp"),
};
