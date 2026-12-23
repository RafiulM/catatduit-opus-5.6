// Lets TypeScript accept the stylesheet import in src/app/_layout.tsx;
// NativeWind compiles it.
declare module "*.css";

// Metro turns a font file into an asset id for useFonts().
declare module "*.ttf" {
  const asset: number;
  export default asset;
}
