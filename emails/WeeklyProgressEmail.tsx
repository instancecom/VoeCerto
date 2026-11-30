import * as React from "react";
import { Heading, Text } from "@react-email/components";
import { ButtonCTA } from "./components/ButtonCTA";
import { Layout } from "./components/Layout";
import { MikeAvatar } from "./components/MikeAvatar";
import { theme } from "./theme";

interface WeeklyProgressEmailProps {
  nome?: string;
  totalSimulados?: number | string;
  percentualAcerto?: number | string;
  areaFraca?: string;
  comentarioMike?: string;
  linkTreino?: string;
}

export const subject = "Seu resumo da semana no Voe Certo";

export default function WeeklyProgressEmail({
  nome = "{{nome}}",
  totalSimulados = "{{totalSimulados}}",
  percentualAcerto = "{{percentualAcerto}}",
  areaFraca = "{{areaFraca}}",
  comentarioMike = "{{comentarioMike}}",
  linkTreino = "{{linkTreino}}",
}: WeeklyProgressEmailProps) {
  return (
    <Layout preview={subject}>
      <MikeAvatar />
      <Heading as="h2" style={styles.heading}>
        {nome}, aqui vai o raio-x da sua semana:
      </Heading>
      <Text style={styles.stats}>
        Simulados feitos: {totalSimulados}
        <br />
        Taxa de acerto: {percentualAcerto}%
        <br />
        Ponto que mais precisa de atenção: {areaFraca}
      </Text>
      <Text style={styles.text}>
        {percentualAcerto}% é {comentarioMike} — e {areaFraca} é onde eu focaria
        essa semana que vem.
      </Text>
      <ButtonCTA href={linkTreino}>Treinar {areaFraca} agora</ButtonCTA>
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
  stats: {
    backgroundColor: theme.background,
    border: `1px solid ${theme.border}`,
    borderRadius: "6px",
    color: theme.foreground,
    fontSize: "15px",
    lineHeight: "26px",
    margin: "0 0 20px",
    padding: "16px",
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
