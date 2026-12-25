import Link from "next/link";

type Props = {
  title: string;
  titleEn: string;
  link: { href: string; label: string };
};

export function PageMessage({ title, titleEn, link }: Props) {
  return (
    <div className="flex flex-col items-center gap-8 py-20 text-center">
      <hgroup className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold">{title}</h1>
        <p lang="en" className="text-sm text-muted-foreground uppercase">
          {titleEn}
        </p>
      </hgroup>
      <Link
        href={link.href}
        className="text-primary underline underline-offset-4"
      >
        {link.label}
      </Link>
    </div>
  );
}
