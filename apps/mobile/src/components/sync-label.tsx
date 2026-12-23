import { View } from "react-native";
import {
  CloudCheck,
  CloudOff,
  CloudUpload,
  Smartphone,
} from "lucide-react-native";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import {
  useAccount,
  usePendingCount,
  useSyncState,
} from "@/features/ledger/hooks";

// Where the entries are: only on this phone, on their way, or on the server.
export function SyncLabel() {
  const account = useAccount();
  const pending = usePendingCount();
  const { status } = useSyncState();
  const [icon, text] = !account
    ? [Smartphone, "Tersimpan di ponsel"]
    : status === "signed-out"
      ? [CloudOff, "Perlu masuk lagi"]
      : pending
        ? [CloudUpload, `${pending} menunggu terkirim`]
        : [CloudCheck, "Tersimpan di server"];
  return (
    <View role="status" className="flex-row items-center gap-1.5">
      <Icon as={icon} size={14} className="text-muted-foreground" />
      <Text className="font-body-medium text-xs text-muted-foreground">
        {text}
      </Text>
    </View>
  );
}
