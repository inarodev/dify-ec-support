export function JsonLd({ data }: { data: Record<string, unknown> }) {
  // 値に</script>が入っていても、タグが途中で閉じないようにする
  const json = JSON.stringify(data).replaceAll("<", "\\u003c");
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: json }}
    />
  );
}
