import * as React from "react";
import { Heading, Text } from "@react-email/components";
import { ButtonCTA } from "./components/ButtonCTA";
import { Layout } from "./components/Layout";
import { MikeAvatar } from "./components/MikeAvatar";
import { theme } from "./theme";

interface AchievementUnlockedEmailProps {
  nome?: string;
  nomeInsignia?: string;
  nivel?: string;
  descricaoConquista?: string;
  linkInsignias?: string;
}

export const subject = "Você desbloqueou a insígnia {{nomeInsignia}}";

export default function AchievementUnlockedEmail({
  nome = "{{nome}}",
  nomeInsignia = "{{nomeInsignia}}",
  nivel = "{{nivel}}",
  descricaoConquista = "{{descricaoConquista}}",
  linkInsignias = "{{linkInsignias}}",
}: AchievementUnlockedEmailProps) {
  return (
    <Layout preview={subject.replace("{{nomeInsignia}}", nomeInsignia)}>
      <MikeAvatar />
      <Heading as="h2" style={styles.heading}>
        {nome}, você acabou de conquistar a insígnia {nomeInsignia} ({nivel}).
      </Heading>
      <Text style={styles.text}>{descricaoConquista}</Text>
      <Text style={styles.text}>
        Isso não é só um enfeite no seu perfil — é a prova de que o esforço está
        virando resultado. Bora pro próximo nível?
      </Text>
      <ButtonCTA href={linkInsignias}>Ver minhas insígnias</ButtonCTA>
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
