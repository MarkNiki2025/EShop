import { useTranslations } from "next-intl";
import { AuthCard } from "@/features/auth/components/AuthCard/AuthCard";
import { GuestOnly } from "@/features/auth/components/GuestOnly/GuestOnly";
import { RegisterForm } from "@/features/auth/components/RegisterForm/RegisterForm";

export function RegisterScreen({ returnPath }: { returnPath: string }) {
  const t = useTranslations("auth");

  return (
    <GuestOnly returnPath={returnPath}>
      <AuthCard
        title={t("register.title")}
        question={t("register.question")}
        link={{ pathname: "/login", label: t("login.submit"), returnPath }}
      >
        <RegisterForm />
      </AuthCard>
    </GuestOnly>
  );
}
