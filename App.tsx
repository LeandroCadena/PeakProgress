import { useEffect } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";

import { AuthProvider } from "./src/context/AuthContext";
import { BodyProfileProvider } from "./src/context/BodyProfileContext";
import { ToastProvider } from "./src/context/ToastContext";
import { DatabaseProvider } from "./src/database/DatabaseProvider";
import { LanguageProvider } from "./src/i18n/LanguageProvider";
import AppNavigator from "./src/navigation/AppNavigator";
import SyncCoordinator from "./src/sync/SyncCoordinator";
import { ThemeProvider } from "./src/theme";
import { initializeSounds } from "./src/utils/sounds";

export default function App() {
    useEffect(() => {
        initializeSounds();
    }, []);

    return (
        <GestureHandlerRootView style={{ flex: 1 }}>
            <LanguageProvider>
                <ThemeProvider>
                    <DatabaseProvider>
                        <AuthProvider>
                            <BodyProfileProvider>
                                <ToastProvider>
                                    <SyncCoordinator />
                                    <AppNavigator />
                                </ToastProvider>
                            </BodyProfileProvider>
                        </AuthProvider>
                    </DatabaseProvider>
                </ThemeProvider>
            </LanguageProvider>
        </GestureHandlerRootView>
    );
}
