export function JsonLd({
  data,
}: {
  data: Record<string, unknown> | Array<Record<string, unknown> | null | undefined> | null | undefined;
}) {
  if (!data) return null;
  const payload = Array.isArray(data) ? data.filter(Boolean) : [data];
  if (payload.length === 0) return null;

  // Escape "<" so embedded strings can never terminate the <script> tag prematurely.
  const serialized = JSON.stringify(payload.length === 1 ? payload[0] : payload).replace(/</g, "\\u003c");

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serialized }}
    />
  );
}
