import * as React from "react";
import { Heading, Text } from "@react-email/components";
import { ButtonCTA } from "./components/ButtonCTA";
import { Layout } from "./components/Layout";
import { MikeAvatar } from "./components/MikeAvatar";
import { theme } from "./theme";

interface InactivityReminderEmailProps {
  nome?: string;
  dias?: number | string;
  linkSimulado?: string;
}

export const subject = "{{nome}}, já faz {{dias}} dias sem treinar";

export default function InactivityReminderEmail({
  nome = "{{nome}}",
  dias = "{{dias}}",
  linkSimulado = "{{linkSimulado}}",
}: InactivityReminderEmailProps) {
  return (
    <Layout preview={subject.replace("{{nome}}", nome).replace("{{dias}}", String(dias))}>
      <MikeAvatar />
      <Heading as="h2" style={styles.heading}>
        Oi, {nome}. Aqui é o Mike de novo.
      </Heading>
      <Text style={styles.text}>
        Reparei que você não faz um simulado há {dias} dias. Sem julgamento —
        só não deixa o ritmo esfriar. Prova da ANAC cobra consistência, não
        sessões isoladas de estudo.
      </Text>
      <Text style={styles.text}>
        Que tal 10 minutos agora, só pra não perder o fio?
      </Text>
      <ButtonCTA href={linkSimulado}>Fazer um simulado rápido</ButtonCTA>
      <Text style={styles.signature}>— Mike</Text>
    </Layout>
  );
}

const styles = {
  heading: {
    color: theme.primary,
    fontSize: "22px",
    lineHeight: "30px",
    margin: "0 0 20px",
  },
  text: {
    color: theme.foreground,
    fontSize: "16px",
    lineHeight: "26px",
    margin: "0 0 16px",
  },
  signature: {
    color: theme.primary,
    fontSize: "16px",
    fontWeight: "700",
    lineHeight: "24px",
    margin: "20px 0 0",
  },
};
