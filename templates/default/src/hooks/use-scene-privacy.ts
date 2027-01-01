import { useAppState } from "react-native";
import { redacted } from "@expo/ui/swift-ui/modifiers";

export function useScenePrivacy() {
  return useAppState() === "active" ? [] : [redacted("privacy")];
}
