import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MarkdownView } from "@/components/markdown-view";
import { siteConfig } from "@/config/site";
import { getAllBlogPosts, getBlogPostBySlug } from "@/lib/blog/posts";
import { getAppUrl } from "@/lib/utils";

export function generateStaticParams() {
  return getAllBlogPosts().map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = getBlogPostBySlug(slug);
  if (!post) return { title: "Post not found" };

  return {
    title: post.title,
    description: post.description,
    alternates: { canonical: `/blog/${post.slug}` },
    openGraph: {
      title: post.title,
      description: post.description,
      type: "article",
      publishedTime: post.date,
    },
  };
}

export default async function BlogPostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = getBlogPostBySlug(slug);
  if (!post) notFound();

  const appUrl = getAppUrl();
  const articleJsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.title,
    description: post.description,
    datePublished: post.date,
    author: { "@type": "Person", name: post.author },
    publisher: { "@type": "Organization", name: siteConfig.brand.name },
    url: `${appUrl}/blog/${post.slug}`,
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6">
      <script
        type="application/ld+json"
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd) }}
      />

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        <article className="lg:col-span-8">
          <div className="pb-8 border-b border-[var(--border-hairline)] space-y-3">
            <Link
              href="/blog"
              className="text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              ← Back to Blog
            </Link>
            <h1 className="text-3xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-4xl">
              {post.title}
            </h1>
            <p className="text-base leading-relaxed text-[var(--text-secondary)]">
              {post.description}
            </p>
            <div className="flex flex-wrap items-center gap-3 text-xs font-mono text-[var(--text-secondary)]">
              <span>{post.author}</span>
              <span>·</span>
              <time dateTime={post.date}>{post.date}</time>
              <span>·</span>
              <span>{post.readingMinutes} min read</span>
            </div>
          </div>

          <div className="pt-8">
            <MarkdownView content={post.content} />
          </div>
        </article>

        {post.headings.length > 0 && (
          <aside className="hidden lg:block lg:col-span-4">
            <div className="sticky top-24 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                On this page
              </p>
              <ul className="mt-3 space-y-2 text-sm text-[var(--text-secondary)]">
                {post.headings.map((h) => (
                  <li key={h.id} className={h.level === 3 ? "pl-3" : ""}>
                    <a
                      href={`#${h.id}`}
                      className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors duration-150"
                    >
                      {h.text}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
