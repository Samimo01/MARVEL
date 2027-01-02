import type { FormEvent } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useTranslations } from "@/i18n";

type LoginFormProps = {
  email: string;
  password: string;
  rememberMe: boolean;
  pending: boolean;
  error: string;
  onEmailChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  onRememberMeChange: (value: boolean) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
};

export default function LoginForm({
  email,
  password,
  rememberMe,
  pending,
  error,
  onEmailChange,
  onPasswordChange,
  onRememberMeChange,
  onSubmit,
}: LoginFormProps) {
  const t = useTranslations("auth");
  return (
    <form className="space-y-5" onSubmit={onSubmit}>
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <div className="space-y-2">
        <Label htmlFor="login-email">{t("form.email")}</Label>
        <Input
          id="login-email"
          type="email"
          name="email"
          placeholder={t("form.emailPlaceholder")}
          autoComplete="username"
          value={email}
          onChange={(event) => onEmailChange(event.target.value)}
          required
          disabled={pending}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="login-password">{t("form.password")}</Label>
        <Input
          id="login-password"
          type="password"
          name="password"
          placeholder={t("form.passwordPlaceholder")}
          autoComplete="current-password"
          value={password}
          onChange={(event) => onPasswordChange(event.target.value)}
          required
          disabled={pending}
        />
      </div>

      <div className="flex items-center gap-2">
        <Checkbox
          id="remember-me"
          checked={rememberMe}
          onCheckedChange={(checked) => onRememberMeChange(checked === true)}
          disabled={pending}
        />
        <Label htmlFor="remember-me" className="cursor-pointer font-normal">
          {t("form.rememberMe")}
        </Label>
      </div>

      <Button type="submit" className="w-full" size="lg" disabled={pending}>
        {pending ? t("form.pending") : t("form.submit")}
      </Button>
    </form>
  );
}
