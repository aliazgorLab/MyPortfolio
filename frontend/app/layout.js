import localFont from "next/font/local";
import "./globals.css";

const instrument = localFont({
  src: "./fonts/instrument-sans.woff2",
  variable: "--font-instrument-sans",
  weight: "400 700",
  display: "swap",
});

const jetbrains = localFont({
  src: "./fonts/jetbrains-mono.woff2",
  variable: "--font-jetbrains-mono",
  weight: "100 800",
  display: "swap",
});

const caveat = localFont({
  src: "./fonts/caveat.woff2",
  variable: "--font-caveat",
  weight: "400 700",
  display: "swap",
});

export const metadata = {
  title: { default: "The Submission | Ali Azgor", template: "%s | Ali Azgor" },
  description: "The Submission, a portfolio by Ali Azgor.",
};

export const viewport = { themeColor: "#0B0B0C" };

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${instrument.variable} ${jetbrains.variable} ${caveat.variable}`}>
      {/* Browser extensions can annotate the two document elements before hydration. */}
      <body suppressHydrationWarning className="min-h-screen font-sans antialiased">{children}</body>
    </html>
  );
}
