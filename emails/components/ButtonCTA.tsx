import * as React from "react";
import type { ReactNode } from "react";
import { Button } from "@react-email/components";
import { theme } from "../theme";

interface ButtonCTAProps {
  href: string;
  children: ReactNode;
}

export function ButtonCTA({ href, children }: ButtonCTAProps) {
  return <Button href={href} style={styles.button}>{children}</Button>;
}

const styles = {
  button: {
    backgroundColor: theme.accentAmber,
    borderRadius: "6px",
    color: theme.primary,
    display: "inline-block",
    fontSize: "16px",
    fontWeight: "700",
    lineHeight: "24px",
    padding: "12px 20px",
    textAlign: "center" as const,
    textDecoration: "none",
  },
};
