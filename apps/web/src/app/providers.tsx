"use client";
import { ChakraProvider, extendTheme } from "@chakra-ui/react";
const theme = extendTheme({
  fonts: { heading: "Pretendard, sans-serif", body: "Pretendard, sans-serif" },
  colors: { brand: { 500: "#111111", 600: "#333333" } },
});
export function Providers({ children }: { children: React.ReactNode }) {
  return <ChakraProvider theme={theme}>{children}</ChakraProvider>;
}
