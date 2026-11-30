import * as React from "react";
import type { ReactNode } from "react";
import {
  Body,
  Container,
  Head,
  Html,
  Preview,
  Section,
} from "@react-email/components";
import { EmailFooter } from "./EmailFooter";
import { EmailHeader } from "./EmailHeader";
import { theme } from "../theme";

interface LayoutProps {
  children: ReactNode;
  preview: string;
  unsubscribeUrl?: string;
}

export function Layout({ children, preview, unsubscribeUrl }: LayoutProps) {
  return (
    <Html lang="pt-BR">
      <Head />
      <Preview>{preview}</Preview>
      <Body style={styles.body}>
        <Container style={styles.container}>
          <EmailHeader />
          <Section style={styles.content}>{children}</Section>
          <EmailFooter unsubscribeUrl={unsubscribeUrl} />
        </Container>
      </Body>
    </Html>
  );
}

const styles = {
  body: {
    backgroundColor: theme.background,
    color: theme.foreground,
    fontFamily: "Arial, sans-serif",
    margin: "0 auto",
    padding: "32px 16px",
  },
  container: {
    backgroundColor: theme.cardBackground,
    border: `1px solid ${theme.border}`,
    borderRadius: "12px",
    margin: "0 auto",
    maxWidth: "600px",
    overflow: "hidden" as const,
  },
  content: {
    padding: "8px 32px 32px",
  },
};
