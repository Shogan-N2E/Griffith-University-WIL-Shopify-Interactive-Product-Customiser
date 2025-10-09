/**
 * fonts-loader.js
 * ----------------------------------------------------------------------------
 * PURPOSE
 *  Centralised, one-time registration of font faces used by the text styling
 *  UI. Each @fontsource import injects the corresponding @font-face CSS so the
 *  family can be referenced by name (e.g., via `font-family: "Inter"`).
 *
 * HOW TO USE
 *  - Import this file *once* near app start (the TextStyleSidebar does this).
 *  - After these side-effect imports run, subcomponents can safely set
 *    `font-family` using the listed family names without adding extra imports.
 *
 * NOTES
 *  - Bundle Size: Every import adds CSS + font files to your bundle. Remove
 *    families you don't offer to end users to keep payloads lean.
 *  - Weights/Styles: These bare imports bring the default subset. If you need
 *    specific weights or styles, @fontsource supports paths like:
 *      `@fontsource/inter/700.css` or `@fontsource/inter/400-italic.css`
 *    Keep those out of this file unless you need them globally.
 *  - Caching: Fonts are static assets and should be long-cached by the CDN.
 *  - SSR: Safe for SSR; these modules just emit CSS. Ensure your build
 *    pipeline handles CSS from node modules.
 */

// Sans / Humanist / Neo-grotesque
import "@fontsource/roboto";
import "@fontsource/open-sans";
import "@fontsource/inter";
import "@fontsource/poppins";
import "@fontsource/montserrat";
import "@fontsource/lato";
import "@fontsource/nunito";
import "@fontsource/source-sans-pro";
import "@fontsource/oswald";
import "@fontsource/raleway";
import "@fontsource/ubuntu";
import "@fontsource/fira-sans";
import "@fontsource/pt-sans";
import "@fontsource/work-sans";
import "@fontsource/dosis";
import "@fontsource/oxygen";
import "@fontsource/karla";
import "@fontsource/archivo";
import "@fontsource/cabin";
import "@fontsource/quicksand";
import "@fontsource/rubik";
import "@fontsource/hind";

// Serif / Oldstyle / Transitional
import "@fontsource/merriweather";
import "@fontsource/crimson-text";
import "@fontsource/libre-baskerville";
import "@fontsource/eb-garamond";

// Display / Decorative / Script
import "@fontsource/comic-neue";
import "@fontsource/playfair-display";
import "@fontsource/abril-fatface";
import "@fontsource/dancing-script";
import "@fontsource/pacifico";
import "@fontsource/lobster";
import "@fontsource/righteous";

