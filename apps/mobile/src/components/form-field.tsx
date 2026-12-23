import { useId, useState, type ReactNode } from "react";
import { View, type TextInputProps } from "react-native";
import { CircleAlert, Eye, EyeOff } from "lucide-react-native";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Text } from "@/components/ui/text";
import { cn } from "@/lib/utils";

export function FieldError({ children }: { children: ReactNode }) {
  return (
    <Text role="alert" className="text-sm text-destructive">
      {children}
    </Text>
  );
}

// A failure that concerns the whole form.
export function FormError({ children }: { children: ReactNode }) {
  return (
    <View
      role="alert"
      className="flex-row gap-2 rounded-control bg-destructive-soft px-4 py-3"
    >
      <Icon as={CircleAlert} size={16} className="mt-0.5 text-destructive" />
      <Text className="flex-1 font-body-medium text-sm text-destructive">
        {children}
      </Text>
    </View>
  );
}

type FormFieldProps = TextInputProps & {
  label: string;
  hint?: string;
  error?: string;
  trailing?: ReactNode;
};

export function FormField({
  label,
  hint,
  error,
  trailing,
  className,
  ...props
}: FormFieldProps) {
  const id = useId();
  return (
    <View className="gap-1.5">
      <Label nativeID={id}>{label}</Label>
      <View className="justify-center">
        <Input
          // iOS ignores aria-labelledby, so VoiceOver needs the text itself.
          aria-label={label}
          aria-labelledby={id}
          className={cn(
            error && "border-destructive",
            trailing ? "pr-12" : undefined,
            className,
          )}
          {...props}
        />
        {trailing ? (
          <View className="absolute right-0.5">{trailing}</View>
        ) : null}
      </View>
      {error ? (
        <FieldError>{error}</FieldError>
      ) : hint ? (
        <Text className="text-sm text-muted-foreground">{hint}</Text>
      ) : null}
    </View>
  );
}

// pnpm test:e2e sets EXPO_PUBLIC_E2E. iOS answers a secure password field with
// strong-password and save-password sheets, system UI that Maestro cannot
// dismiss, so test runs use a plain field. Every other build is unchanged.
const e2e = process.env.EXPO_PUBLIC_E2E === "1";

export function PasswordField({
  isNew,
  ...props
}: Omit<FormFieldProps, "trailing"> & { isNew: boolean }) {
  const [visible, setVisible] = useState(false);
  return (
    <FormField
      autoCapitalize="none"
      autoCorrect={false}
      maxLength={128}
      {...(e2e
        ? { autoComplete: "off" as const }
        : {
            secureTextEntry: !visible,
            textContentType: isNew
              ? ("newPassword" as const)
              : ("password" as const),
            autoComplete: isNew
              ? ("new-password" as const)
              : ("current-password" as const),
          })}
      trailing={
        <Button
          variant="ghost"
          size="icon"
          aria-label={
            visible ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"
          }
          onPress={() => setVisible(!visible)}
        >
          <Icon as={visible ? EyeOff : Eye} size={18} />
        </Button>
      }
      {...props}
    />
  );
}

export function EmailField(
  props: Omit<FormFieldProps, "label"> & { label?: string },
) {
  return (
    <FormField
      label="Email"
      autoCapitalize="none"
      autoCorrect={false}
      autoComplete="email"
      keyboardType="email-address"
      textContentType="emailAddress"
      maxLength={254}
      {...props}
    />
  );
}
