import * as React from "react";
import { Link, Section, Text } from "@react-email/components";
import { theme } from "../theme";

interface EmailFooterProps {
  unsubscribeUrl?: string;
}

export function EmailFooter({ unsubscribeUrl }: EmailFooterProps) {
  return (
    <Section style={styles.footer}>
      <Text style={styles.text}>
        Voe Certo ·{" "}
        <Link href="mailto:contato@voecerto.com.br" style={styles.link}>
          contato@voecerto.com.br
        </Link>
      </Text>
      {unsubscribeUrl ? (
        <Text style={styles.text}>
          <Link href={unsubscribeUrl} style={styles.link}>
            Descadastrar
          </Link>
        </Text>
      ) : null}
    </Section>
  );
}

const styles = {
  footer: {
    borderTop: `1px solid ${theme.border}`,
    padding: "16px 32px 24px",
  },
  text: {
    color: theme.mutedForeground,
    fontSize: "12px",
    lineHeight: "18px",
    margin: "0 0 8px",
  },
  link: {
    color: theme.primary,
    textDecoration: "underline",
  },
};
