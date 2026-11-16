import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import { useCallback, useState } from "react";
import { Text, Pressable, View } from "react-native";

import AppButton from "../components/common/AppButton";
import Card from "../components/common/Card";
import ScreenContainer from "../components/common/ScreenContainer";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { useLanguage } from "../i18n/LanguageProvider";
import { getProfile } from "../services/profileService";
import { spacing, typography, useAppTheme, createThemedStyles } from "../theme";

export default function ProfileScreen({ navigation }: any) {
    const { t } = useLanguage();
    const { colors, sharedStyles } = useAppTheme();
    const styles = getStyles(colors);
    const { showToast } = useToast();
    const { session, signOut, user } = useAuth();
    const userId = user.id;
    const [profile, setProfile] = useState<{ userId: string; name: string }>();
    const metadataName: unknown = session?.user.user_metadata?.full_name;
    const displayName =
        (profile?.userId === userId && profile.name) ||
        (typeof metadataName === "string" && metadataName.trim()) ||
        session?.user.email;

    useFocusEffect(
        useCallback(() => {
            if (!session) return;

            let active = true;
            void getProfile(userId)
                .then((data) => {
                    if (active) setProfile({ userId, name: data?.full_name?.trim() ?? "" });
                })
                .catch(() => {
                    // Keep showing the session identity when the profile is unavailable.
                });
            return () => {
                active = false;
            };
        }, [session, userId])
    );

    function renderLink(screen: string, title: string, subtitle?: string) {
        return (
            <Pressable
                accessibilityRole="button"
                style={styles.menuItem}
                onPress={() => navigation.navigate(screen)}
            >
                <Card style={styles.menuContent}>
                    <View style={styles.menuText}>
                        <Text style={styles.menuTitle}>{title}</Text>
                        {subtitle && <Text style={styles.menuSubtitle}>{subtitle}</Text>}
                    </View>
                    <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
                </Card>
            </Pressable>
        );
    }

    return (
        <ScreenContainer scroll>
            <Text style={styles.title}>{t("profile")}</Text>

            <Card style={styles.profileCard}>
                <Text style={sharedStyles.screenSubtitle}>
                    {session ? displayName || t("account") : t("guestMode")}
                </Text>
                {session ? (
                    session.user.email &&
                    session.user.email !== displayName && (
                        <Text style={styles.profileSubtitle}>{session.user.email}</Text>
                    )
                ) : (
                    <>
                        <Text style={styles.profileSubtitle}>{t("guestDescription")}</Text>
                        <AppButton
                            title={t("login")}
                            onPress={() => navigation.navigate("Login")}
                            style={styles.loginButton}
                        />
                    </>
                )}
            </Card>

            <Text style={sharedStyles.screenTitle}>{t("personalInformation")}</Text>
            {renderLink("PersonalInformation", t("accountDetails"), t("manageAccount"))}
            {renderLink("BodyProfile", t("bodyProfile"), t("bodyProfileSummary"))}

            <Text style={sharedStyles.screenTitle}>{t("profileActivity")}</Text>
            {renderLink("History", t("history"), t("completedWorkouts"))}

            <Text style={sharedStyles.screenTitle}>{t("profilePreferences")}</Text>
            {renderLink("Settings", t("settings"), t("appPreferences"))}

            {session && (
                <AppButton
                    title={t("logout")}
                    variant="danger"
                    onPress={() =>
                        signOut().catch(() =>
                            showToast({ type: "error", message: t("logoutError") })
                        )
                    }
                    style={styles.logoutButton}
                />
            )}
        </ScreenContainer>
    );
}

const getStyles = createThemedStyles((colors) => ({
    title: {
        color: colors.text,
        fontSize: typography.title,
        fontWeight: "800",
        marginBottom: spacing.xl,
    },
    profileCard: {
        marginBottom: spacing.lg,
    },
    profileSubtitle: {
        color: colors.textSecondary,
        marginTop: spacing.xs,
    },
    menuItem: {
        marginBottom: spacing.md,
    },
    menuContent: {
        flexDirection: "row",
        alignItems: "center",
        gap: spacing.sm,
    },
    menuText: { flex: 1 },
    menuTitle: {
        color: colors.text,
        fontSize: typography.body,
        fontWeight: typography.weightBold,
    },
    menuSubtitle: {
        color: colors.textSecondary,
        marginTop: spacing.xs,
    },
    loginButton: { marginTop: spacing.md },
    logoutButton: {
        marginTop: spacing.lg,
    },
}));
