import { type ReactNode } from "react";
import { Column, Row } from "@expo/ui";
import { accessibilityElement } from "@expo/ui/swift-ui/modifiers";

import { ReadableColumn } from "@/components/ui/readable-column";
import { useColors } from "@/hooks/use-theme";
import { accessibilityLabel, grow } from "@/lib/modifiers";

function Block({ width, height }: { width: number | "100%"; height: number }) {
  const colors = useColors();
  return (
    <Column style={{ width, height, borderRadius: height / 2, backgroundColor: colors.muted }} />
  );
}

const Skeleton = ({
  label,
  spacing,
  children,
}: {
  label: string;
  spacing: number;
  children: ReactNode;
}) => (
  <ReadableColumn
    spacing={spacing}
    style={{ padding: 24 }}
    modifiers={[accessibilityElement("ignore"), accessibilityLabel(label)]}
  >
    {children}
  </ReadableColumn>
);

const Field = () => (
  <Column spacing={12} style={{ width: "100%" }}>
    <Block width={64} height={14} />
    <Block width="100%" height={44} />
  </Column>
);

export const SkeletonProfile = () => (
  <Skeleton label="Loading profile" spacing={20}>
    <Row alignment="center" spacing={16}>
      <Block width={72} height={72} />
      <Column spacing={8}>
        <Block width={132} height={17} />
        <Block width={116} height={14} />
      </Column>
    </Row>
    <Field />
    <Field />
    <Field />
  </Skeleton>
);

function SkeletonSessionRow() {
  const colors = useColors();
  return (
    <Row
      alignment="center"
      style={{ width: "100%", padding: 16, borderRadius: 20, backgroundColor: colors.muted }}
    >
      <Column spacing={12} modifiers={[grow]}>
        <Column
          style={{ width: 112, height: 16, borderRadius: 8, backgroundColor: colors.border }}
        />
        <Column
          style={{ width: 184, height: 14, borderRadius: 7, backgroundColor: colors.border }}
        />
      </Column>
    </Row>
  );
}

export const SkeletonSessions = () => (
  <Skeleton label="Loading sessions" spacing={12}>
    <SkeletonSessionRow />
    <SkeletonSessionRow />
    <SkeletonSessionRow />
  </Skeleton>
);
