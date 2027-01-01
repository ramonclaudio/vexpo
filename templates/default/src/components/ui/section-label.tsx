import { HelperText } from "@/components/ui/helper-text";

export const SectionLabel = ({ children }: { children: string }) => (
  <HelperText header weight="semibold" style={{ paddingHorizontal: 8, paddingTop: 4 }}>
    {children}
  </HelperText>
);
