import { useEffect, useState } from "react";
import { View } from "react-native";
import { FormField } from "@/components/form-field";
import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import { CODE_LENGTH } from "../messages";

const RESEND_SECONDS = 30;

export function CodeField({
  value,
  onChange,
  error,
  onResend,
}: {
  value: string;
  onChange: (value: string) => void;
  error?: string;
  onResend: () => void;
}) {
  const [wait, setWait] = useState(RESEND_SECONDS);
  useEffect(() => {
    if (wait <= 0) return;
    const timer = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  return (
    <View className="gap-1">
      <FormField
        label="Kode 6 angka"
        testID="kode"
        className="h-16 font-display text-title leading-10 tracking-[8px]"
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        autoComplete="one-time-code"
        placeholder="000000"
        maxLength={CODE_LENGTH}
        value={value}
        onChangeText={(text) => onChange(text.replace(/\D/g, ""))}
        error={error}
      />
      {wait > 0 ? (
        <Text className="min-h-11 py-3 text-sm text-muted-foreground">
          Kirim ulang dalam {wait} detik
        </Text>
      ) : (
        <Button
          variant="ghost"
          size="sm"
          className="-ml-3 self-start"
          onPress={() => {
            setWait(RESEND_SECONDS);
            onResend();
          }}
        >
          <Text>Kirim ulang kode</Text>
        </Button>
      )}
      {__DEV__ ? (
        <Text className="text-xs text-muted-foreground">
          Mode pengembangan: tanpa layanan email, kodenya ada di
          apps/api/.dev-mail/terakhir.txt
        </Text>
      ) : null}
    </View>
  );
}
