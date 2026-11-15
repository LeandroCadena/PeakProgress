import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

import {
    getLocalPreference,
    updateLocalPreference,
} from "../database/repositories/localPreferencesRepository";

import { useAuth } from "./AuthContext";

export type ModelGender = "male" | "female";
export type ModelPreference = ModelGender | "system";
export type BodyProfile = {
    gender?: ModelGender | "other";
    heightCm?: number;
    weightKg?: number;
    age?: number;
};

type State = { userId: string; body: BodyProfile; preference: ModelPreference };
type BodyContext = {
    body: BodyProfile;
    ready: boolean;
    preference: ModelPreference;
    modelGender: ModelGender;
    saveBody: (body: BodyProfile) => Promise<void>;
    setPreference: (preference: ModelPreference) => Promise<void>;
};

const Context = createContext<BodyContext | null>(null);

export function BodyProfileProvider({ children }: { children: ReactNode }) {
    const { user } = useAuth();
    const userId = user?.id;
    const [state, setState] = useState<State>();
    const current = state?.userId === userId ? state : undefined;
    const body = current?.body ?? {};
    const preference = current?.preference ?? "system";

    useEffect(() => {
        if (!userId) return;
        let active = true;
        void Promise.all([
            getLocalPreference<BodyProfile>(userId, "bodyProfile"),
            getLocalPreference<{ value: ModelPreference }>(userId, "exerciseModel"),
        ])
            .then(([bodyProfile, model]) => {
                if (active)
                    setState({
                        userId,
                        body: bodyProfile ?? {},
                        preference: model?.value ?? "system",
                    });
            })
            .catch((error: unknown) => {
                console.warn("Unable to load body profile", error);
                if (active) setState({ userId, body: {}, preference: "system" });
            });
        return () => {
            active = false;
        };
    }, [userId]);

    async function saveBody(next: BodyProfile) {
        if (!current) return;
        await updateLocalPreference<BodyProfile>(current.userId, "bodyProfile", () => next);
        setState((previous) =>
            previous?.userId === current.userId ? { ...previous, body: next } : previous
        );
    }

    async function setPreference(next: ModelPreference) {
        if (!current) return;
        await updateLocalPreference<{ value: ModelPreference }>(
            current.userId,
            "exerciseModel",
            () => ({ value: next })
        );
        setState((previous) =>
            previous?.userId === current.userId ? { ...previous, preference: next } : previous
        );
    }

    const modelGender =
        preference === "system" ? (body.gender === "female" ? "female" : "male") : preference;
    return (
        <Context.Provider
            value={{
                body,
                ready: Boolean(current),
                preference,
                modelGender,
                saveBody,
                setPreference,
            }}
        >
            {children}
        </Context.Provider>
    );
}

export function useBodyProfile() {
    const context = useContext(Context);
    if (!context) throw new Error("BodyProfileProvider missing");
    return context;
}
