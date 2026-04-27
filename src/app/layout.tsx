import type { Metadata } from "next";
import { Baloo_2, Space_Grotesk } from "next/font/google";
import Script from "next/script";
import "./globals.css";

const baloo = Baloo_2({
  variable: "--font-baloo",
  subsets: ["latin"],
});

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Human Match Live - Real-Time Connection Platform",
  description: "Turn strangers in the same room into meaningful connections through interactive games and smart matching",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${baloo.variable} ${spaceGrotesk.variable} h-full antialiased`}
    >
      <body suppressHydrationWarning className="min-h-full flex flex-col text-slate-900">
        <Script id="extension-noise-guard" strategy="beforeInteractive">
          {`
            (function () {
              if (typeof window === 'undefined') return;
              if (window.__HML_EXTENSION_GUARD__) return;
              window.__HML_EXTENSION_GUARD__ = true;

              var blockedPatterns = [
                'initCoreHelpers',
                'Cannot redefine property: grecaptcha',
                'Identifier \'initCoreHelpers\' has already been declared',
                'chrome-extension://'
              ];

              function toText(value) {
                try {
                  return String(value || '');
                } catch (_e) {
                  return '';
                }
              }

              function shouldBlock(message, filename, stack) {
                var joined = [toText(message), toText(filename), toText(stack)].join('\\n');
                for (var i = 0; i < blockedPatterns.length; i += 1) {
                  if (joined.indexOf(blockedPatterns[i]) !== -1) return true;
                }
                return false;
              }

              var nativeDefineProperty = Object.defineProperty.bind(Object);
              Object.defineProperty = function (obj, prop, descriptor) {
                if (prop === 'grecaptcha') {
                  try {
                    return nativeDefineProperty(obj, prop, descriptor);
                  } catch (_error) {
                    return obj;
                  }
                }
                return nativeDefineProperty(obj, prop, descriptor);
              };

              window.addEventListener('error', function (event) {
                var message = event && event.message;
                var filename = event && event.filename;
                var stack = event && event.error && event.error.stack;
                if (shouldBlock(message, filename, stack)) {
                  event.preventDefault();
                  event.stopImmediatePropagation();
                }
              }, true);

              window.addEventListener('unhandledrejection', function (event) {
                var reason = event && event.reason;
                var message = typeof reason === 'object' ? toText(reason && reason.message) : toText(reason);
                var stack = typeof reason === 'object' ? toText(reason && reason.stack) : '';
                if (shouldBlock(message, '', stack)) {
                  event.preventDefault();
                }
              }, true);
            })();
          `}
        </Script>
        {children}
      </body>
    </html>
  );
}
