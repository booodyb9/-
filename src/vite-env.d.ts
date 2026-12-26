/// <reference types="vite/client" />

// vite-imagetools query imports (build-time resized local photos).
// TS allows one wildcard per pattern, so match on the trailing query part.
declare module '*&quality=68' {
  const src: string;
  export default src;
}
declare module '*&as=srcset' {
  const src: string;
  export default src;
}
