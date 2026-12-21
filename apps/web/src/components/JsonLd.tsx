/** Arama motorları ve yapay zekâ aramaları için yapılandırılmış veri (schema.org) */
export function JsonLd({ data }: { data: object }) {
  // "<" kaçırılır ki metin içinden <script> kapanamasın
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}
