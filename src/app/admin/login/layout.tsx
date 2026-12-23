import { Container } from "@/components/layout/container";
import { SelvedgeLine } from "@/components/layout/selvedge-line";

export default function LoginLayout({ children }: LayoutProps<"/admin/login">) {
  return (
    <>
      <SelvedgeLine />
      <main id="main">
        <Container className="flex max-w-96 flex-col gap-6 py-14">
          {children}
        </Container>
      </main>
    </>
  );
}
