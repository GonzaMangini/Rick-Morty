import "./globals.css";
import type { Metadata } from "next";
import React from "react";

export const metadata: Metadata = {
  title: "Rick & Morty | Ejercicio",
  description: "Listado de personajes en tarjetas",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es">
      <body className="min-h-screen bg-background text-foreground" suppressHydrationWarning>
        <main className="container mx-auto p-6">{children}</main>
      </body>
    </html>
  );
}

