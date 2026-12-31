import { isPad } from "@/constants/layout";

// Native tabs bug: on iPad, a screen with a hidden header slides under the tab bar when you come back to it.
export const EMPTY_HEADER = isPad
  ? { headerShown: true, headerTransparent: true, headerTitle: () => null }
  : {};
