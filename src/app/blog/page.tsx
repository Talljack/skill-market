import type { Metadata } from "next";
import Link from "next/link";
import { siteConfig } from "@/config/site";
import { getAllBlogPosts } from "@/lib/blog/posts";

export const metadata: Metadata = {
  title: "Blog",
  description: `Engineering guides, AI SaaS architecture notes, and release playbooks from ${siteConfig.brand.name}.`,
};

export default function BlogIndexPage() {
  const posts = getAllBlogPosts();

  return (
    <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6">
      <div className="space-y-2 pb-10 border-b border-[var(--border-hairline)]">
        <h1 className="text-3xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-4xl">
          Blog
        </h1>
        <p className="text-base text-[var(--text-secondary)]">
          Practical engineering guides on AI streaming, Supabase security, and global SaaS billing.
        </p>
      </div>

      {posts.length === 0 ? (
        <p className="py-12 text-sm text-[var(--text-secondary)]">
          Add Markdown files under <code>content/blog/</code> to publish articles automatically.
        </p>
      ) : (
        <div className="divide-y divide-[var(--border-hairline)]">
          {posts.map((post) => (
            <article key={post.slug} className="py-8">
              <Link href={`/blog/${post.slug}`} className="group block space-y-2.5">
                <div className="flex flex-wrap items-center gap-3 text-xs font-mono text-[var(--text-secondary)]">
                  <time dateTime={post.date}>{post.date}</time>
                  <span>·</span>
                  <span>{post.readingMinutes} min read</span>
                </div>
                <h2 className="text-xl font-bold tracking-tight text-[var(--text-primary)] group-hover:underline sm:text-2xl">
                  {post.title}
                </h2>
                <p className="text-base leading-relaxed text-[var(--text-secondary)]">
                  {post.description}
                </p>
                {post.tags.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {post.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-0.5 text-xs text-[var(--text-secondary)]"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </Link>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
