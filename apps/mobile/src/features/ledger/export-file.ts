import { Directory, File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";

const folder = () => new Directory(Paths.cache, "ekspor");

// Exports hold someone's finances. The app that receives a file may still be
// reading it when the share sheet closes, so old ones go on the next export and
// when signing out, not right away.
export function clearExports() {
  const directory = folder();
  if (directory.exists) directory.delete();
}

export async function shareCsv(name: string, content: string) {
  clearExports();
  const directory = folder();
  directory.create({ intermediates: true });
  const file = new File(directory, name);
  file.create();
  file.write(content);
  await Sharing.shareAsync(file.uri, {
    mimeType: "text/csv",
    UTI: "public.comma-separated-values-text",
    dialogTitle: "Simpan atau bagikan catatanmu",
  });
}
