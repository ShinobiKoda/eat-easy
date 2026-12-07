import { safeJsonLd } from "@/lib/seo";

/** Renders schema.org structured data safely inside a `<script type="application/ld+json">` tag. */
export function JsonLd({ data }: { data: unknown }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: safeJsonLd(data) }}
    />
  );
}

