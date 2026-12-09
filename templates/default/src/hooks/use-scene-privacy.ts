import { useEffect, useState } from "react";
import { AppState } from "react-native";
import { redacted } from "@expo/ui/swift-ui/modifiers";

export function useScenePrivacy() {
  const [state, setState] = useState(AppState.currentState);
  useEffect(() => {
    const sub = AppState.addEventListener("change", setState);
    return () => sub.remove();
  }, []);
  return state === "active" ? [] : [redacted("privacy")];
}
