import type { Config } from 'tailwindcss';
const config: Config = { content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'], theme: { extend: { colors: { ink: '#302823', muted: '#786d64', paper: '#fbf8f4', sand: '#eee5dc', rose: '#c58f89', olive: '#77765d' }, fontFamily: { serif: ['Georgia', 'serif'] } } }, plugins: [] };
export default config;
