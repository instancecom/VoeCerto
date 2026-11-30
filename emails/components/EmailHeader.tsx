import * as React from "react";
import { Heading, Section } from "@react-email/components";
import { theme } from "../theme";

export function EmailHeader() {
  return (
    <Section style={styles.header}>
      <Heading as="h1" style={styles.wordmark}>
        Voe Certo
      </Heading>
    </Section>
  );
}

const styles = {
  header: {
    borderBottom: `1px solid ${theme.border}`,
    padding: "24px 32px 16px",
  },
  wordmark: {
    color: theme.primary,
    fontSize: "20px",
    fontWeight: "700",
    lineHeight: "28px",
    margin: "0",
  },
};
