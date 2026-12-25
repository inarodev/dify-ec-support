import { Container } from "@/components/layout/container";
import { SelvedgeLine } from "@/components/layout/selvedge-line";

export default function LoginLayout({ children }: LayoutProps<"/admin/login">) {
  return (
    <>
      <SelvedgeLine className="h-1" />
      <main id="main" className="py-16">
        <Container className="max-w-md">{children}</Container>
      </main>
    </>
  );
}
