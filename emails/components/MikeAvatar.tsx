import * as React from "react";
import { Section, Text } from "@react-email/components";
import { theme } from "../theme";

export function MikeAvatar() {
  return (
    <Section style={styles.wrapper}>
      <Text style={styles.avatar}>M</Text>
    </Section>
  );
}

const styles = {
  wrapper: {
    margin: "0 0 16px",
  },
  avatar: {
    backgroundColor: theme.primary,
    borderRadius: "24px",
    color: theme.cardBackground,
    fontSize: "18px",
    fontWeight: "700",
    height: "48px",
    lineHeight: "48px",
    margin: "0",
    textAlign: "center" as const,
    width: "48px",
  },
};
