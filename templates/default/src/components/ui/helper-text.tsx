import { type ComponentProps } from "react";

import { Text } from "@/components/ui/text";
import { useColors } from "@/hooks/use-theme";

export function HelperText(props: Omit<ComponentProps<typeof Text>, "size"> & { size?: number }) {
  const colors = useColors();
  return <Text size={13} color={colors.mutedForeground} {...props} />;
}
