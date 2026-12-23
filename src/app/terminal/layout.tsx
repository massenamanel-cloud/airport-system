import { TerminalShell } from "@/components/terminal/TerminalShell";

export default function TerminalLayout({ children }: LayoutProps<"/terminal">) {
  return <TerminalShell>{children}</TerminalShell>;
}
