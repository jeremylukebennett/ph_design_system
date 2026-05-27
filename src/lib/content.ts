import payload from "../generated/content.json";

export type DocumentRecord = {
  id: string;
  path: string;
  folder: string;
  fileName: string;
  title: string;
  headings: string[];
  content: string;
};

export type LogoAsset = {
  id: string;         // "primary/logo-primary"
  group: string;      // "primary" | "secondary"
  base: string;       // "logo-primary"
  svgFileName: string | null;
  pngFileName: string | null;
  svgUrl: string | null;   // served by Vite from public/logos/
  pngUrl: string | null;
  svgSource: string | null; // raw SVG text for copy-to-clipboard
};

export type ContentPayload = {
  generatedAt: string;
  sourceRoot: string;
  documents: DocumentRecord[];
  logoAssets?: LogoAsset[];
};

const data = payload as ContentPayload;

export const documents: DocumentRecord[] = data.documents;
export const generatedAt: string = data.generatedAt;

export function publicAssetUrl(url: string | null): string | null {
  if (!url) return null;
  if (/^(https?:|data:|blob:)/.test(url)) return url;

  const base = import.meta.env.BASE_URL.endsWith("/")
    ? import.meta.env.BASE_URL
    : `${import.meta.env.BASE_URL}/`;
  const path = url.startsWith("/") ? url.slice(1) : url;
  return `${base}${path}`;
}

export const logoAssets: LogoAsset[] = (data.logoAssets ?? []).map((asset) => ({
  ...asset,
  svgUrl: publicAssetUrl(asset.svgUrl),
  pngUrl: publicAssetUrl(asset.pngUrl),
}));

const byPath = new Map<string, DocumentRecord>(
  documents.map((doc) => [doc.path, doc])
);

export function getDoc(path: string): DocumentRecord | undefined {
  return byPath.get(path);
}

export function hasDoc(path: string): boolean {
  return byPath.has(path);
}

export function getLogoAsset(id: string): LogoAsset | undefined {
  return logoAssets.find((asset) => asset.id === id);
}
