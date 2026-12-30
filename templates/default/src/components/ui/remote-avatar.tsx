import { Image as ExpoImage, useImage } from "expo-image";
import { Icon, RNHostView } from "@expo/ui";

import { useColors } from "@/hooks/use-theme";
import { iconSource } from "@/lib/icon-source";
import { accessibilityHidden } from "@/lib/modifiers";

function Placeholder({ size }: { size: number }) {
  const colors = useColors();
  return (
    <Icon
      name={iconSource("person.crop.circle.fill")}
      size={size}
      color={colors.mutedForeground}
      style={{ width: size, height: size }}
      modifiers={[accessibilityHidden(true)]}
    />
  );
}

export function Avatar({ url, size }: { url: string | null; size: number }) {
  return url ? <RemoteAvatar url={url} size={size} /> : <Placeholder size={size} />;
}

function RemoteAvatar({ url, size }: { url: string; size: number }) {
  const image = useImage(url, { maxWidth: size * 4 });
  if (!image) return <Placeholder size={size} />;
  return (
    <RNHostView matchContents>
      <ExpoImage
        source={image}
        style={{ width: size, height: size, borderRadius: size / 2 }}
        contentFit="cover"
      />
    </RNHostView>
  );
}
