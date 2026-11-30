import * as React from "react";
import { Heading, Text } from "@react-email/components";
import { ButtonCTA } from "./components/ButtonCTA";
import { Layout } from "./components/Layout";
import { theme } from "./theme";

interface PromotionalEmailProps {
  titulo?: string;
  corpo?: string;
  textoBotao?: string;
  linkBotao?: string;
  unsubscribeUrl?: string;
}

export const subject = "{{titulo}}";

export default function PromotionalEmail({
  titulo = "{{titulo}}",
  corpo = "{{corpo}}",
  textoBotao = "{{textoBotao}}",
  linkBotao = "{{linkBotao}}",
  unsubscribeUrl = "{{unsubscribeUrl}}",
}: PromotionalEmailProps) {
  return (
    <Layout preview={titulo} unsubscribeUrl={unsubscribeUrl}>
      <Heading as="h2" style={styles.heading}>
        {titulo}
      </Heading>
      <Text style={styles.text}>{corpo}</Text>
      <ButtonCTA href={linkBotao}>{textoBotao}</ButtonCTA>
    </Layout>
  );
}

const styles = {
  heading: {
    color: theme.primary,
    fontSize: "24px",
    lineHeight: "32px",
    margin: "0 0 20px",
  },
  text: {
    color: theme.foreground,
    fontSize: "16px",
    lineHeight: "26px",
    margin: "0 0 20px",
  },
};
