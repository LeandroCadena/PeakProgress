import { useRef } from "react";
import { StyleSheet, TextInput, type TextInputProps, View } from "react-native";
import { Pressable } from "react-native-gesture-handler";

import AppInput from "./AppInput";

type Props = TextInputProps & { disabled?: boolean };

export default function SetInput({ style, disabled, ...props }: Props) {
    const input = useRef<TextInput>(null);

    return (
        <View style={[styles.container, style]}>
            <View pointerEvents="none" style={styles.container}>
                <AppInput {...props} ref={input} disabled={disabled} style={styles.input} />
            </View>
            {!disabled && (
                <Pressable
                    style={StyleSheet.absoluteFill}
                    accessible={false}
                    focusable={false}
                    onPress={() => input.current?.focus()}
                />
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: { justifyContent: "center", flex: 1 },
    input: { flex: 1, paddingVertical: 0 },
});
