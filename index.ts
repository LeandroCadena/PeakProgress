import { registerRootComponent } from "expo";
import { createElement, type ComponentType } from "react";

import StartupScreen from "./src/components/common/StartupScreen";
import { getDeviceLanguage } from "./src/i18n/deviceLanguage";

const hasSupabaseConfig = Boolean(
    process.env.EXPO_PUBLIC_SUPABASE_URL && process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY
);

function MissingConfiguration() {
    return createElement(StartupScreen, {
        loading: false,
        message:
            getDeviceLanguage() === "es"
                ? "Esta versión de Gym Time no tiene configurada la conexión al servidor."
                : "This version of Gym Time is missing its server configuration.",
    });
}

// Load the app only after checking the configuration its modules require.
// eslint-disable-next-line @typescript-eslint/no-require-imports -- Config must be checked before App loads.
const Root: ComponentType = hasSupabaseConfig ? require("./App").default : MissingConfiguration;

registerRootComponent(Root);
