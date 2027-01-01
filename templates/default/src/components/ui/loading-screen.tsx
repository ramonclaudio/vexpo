import { Column, Spacer } from "@expo/ui";

import BrandIcon from "@/components/ui/brand-icon";
import { Screen } from "@/components/ui/page";
import { Spinner } from "@/components/ui/progress";

export function LoadingScreen() {
  return (
    <Screen useViewportSizeMeasurement>
      <Column alignment="center" spacing={20} style={{ width: "100%" }}>
        <Spacer flexible />
        <BrandIcon size={80} />
        <Spinner label="Loading" />
        <Spacer flexible />
      </Column>
    </Screen>
  );
}
