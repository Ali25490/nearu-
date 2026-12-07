import type { Config } from "tailwindcss";
const config: Config = {content:["./src/**/*.{js,ts,jsx,tsx,mdx}"],theme:{extend:{colors:{ink:"#142c2b",teal:"#087f70",mint:"#e8f4ef",sand:"#f7f8f5",line:"#e8ece8"},boxShadow:{soft:"0 12px 40px rgba(18,48,42,.06)"},borderRadius:{'2xl':'1.25rem'}}},plugins:[]};
export default config;