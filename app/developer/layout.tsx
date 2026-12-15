import type { Metadata } from "next";
export const metadata: Metadata = {
  title: "Developer access | QX Profit",
  robots: { index: false, follow: false },
};

export default function DeveloperLayout({ children }: { children: React.ReactNode }) {
  return children;
}
