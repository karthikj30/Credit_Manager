interface ImportMetaEnv { readonly VITE_CLERK_PUBLISHABLE_KEY?: string }
declare module 'pdfjs-dist/legacy/build/pdf.min.mjs'
declare module '*.pdf?inline' { const url: string; export default url }
