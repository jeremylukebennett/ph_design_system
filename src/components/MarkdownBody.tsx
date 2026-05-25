import React from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { slugify } from "../lib/headings";
import { hasDoc } from "../lib/content";
import { buildHref } from "../lib/router";
import CssCodeBlock from "./CssCodeBlock";

type MarkdownBodyProps = {
  markdown: string;
  basePath: string; // e.g. "04-microsite/content/colors.md"
  onNavigate: (path: string, section?: string) => void;
};

function normalizePosixPath(input: string): string {
  const segments: string[] = [];
  for (const part of input.split("/")) {
    if (!part || part === ".") continue;
    if (part === "..") {
      segments.pop();
      continue;
    }
    segments.push(part);
  }
  return segments.join("/");
}

function dirname(filePath: string): string {
  const index = filePath.lastIndexOf("/");
  return index === -1 ? "" : filePath.slice(0, index);
}

function resolveRepoPath(href: string, basePath: string): string | null {
  if (
    href.startsWith("http://") ||
    href.startsWith("https://") ||
    href.startsWith("mailto:") ||
    href.startsWith("tel:")
  ) {
    return null;
  }
  if (href.startsWith("#")) return null;

  const [rawPath] = href.split("#");
  if (!rawPath) return null;

  const cleaned = rawPath.replace(/^\/+/, "");
  const base = href.startsWith("/")
    ? cleaned
    : normalizePosixPath(`${dirname(basePath)}/${cleaned}`);

  const candidates = [base];
  if (!base.endsWith(".md")) {
    candidates.push(`${base}.md`);
    candidates.push(`${base}/README.md`);
  }
  if (base.endsWith("/")) {
    candidates.push(`${base}README.md`);
  }
  return candidates.find((candidate) => hasDoc(candidate)) ?? null;
}

/** Extract `{ text, language }` from a react-markdown `<pre>` whose
 *  single child is a `<code>`. Returns null if the child isn't a code
 *  element (unusual — fall back to default rendering in that case). */
function extractCodeBlock(children: React.ReactNode): {
  text: string;
  language: string;
} | null {
  const items = React.Children.toArray(children);
  for (const item of items) {
    if (!React.isValidElement(item)) continue;
    if ((item.type as unknown) !== "code") continue;
    const props = item.props as {
      className?: string;
      children?: React.ReactNode;
    };
    const match = /language-([\w-]+)/.exec(props.className ?? "");
    const language = match ? match[1].toLowerCase() : "";
    const text = String(props.children ?? "").replace(/\n$/, "");
    return { text, language };
  }
  return null;
}

export default function MarkdownBody({
  markdown,
  basePath,
  onNavigate,
}: MarkdownBodyProps) {
  return (
    <div className="prose">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ children }) => {
            const text = String(children);
            return <h1 id={slugify(text)}>{children}</h1>;
          },
          h2: ({ children }) => {
            const text = String(children);
            return <h2 id={slugify(text)}>{children}</h2>;
          },
          h3: ({ children }) => {
            const text = String(children);
            return <h3 id={slugify(text)}>{children}</h3>;
          },
          h4: ({ children }) => {
            const text = String(children);
            return <h4 id={slugify(text)}>{children}</h4>;
          },
          // Any fenced code block renders on the universal dark code
          // surface. CSS gets full syntax highlighting via CssCodeBlock;
          // other languages get the same surface with plain mono text.
          pre: ({ children }) => {
            const block = extractCodeBlock(children);
            if (!block) {
              return <pre className="code-block">{children}</pre>;
            }
            if (block.language === "css") {
              return <CssCodeBlock code={block.text} />;
            }
            return (
              <pre className="code-block">
                <code>{block.text}</code>
              </pre>
            );
          },
          a: ({ href, children, ...props }) => {
            // Pure in-page anchor (e.g. "#brand-colors"): scroll the
            // target into view without clobbering the hash route.
            if (
              href &&
              href.startsWith("#") &&
              !href.startsWith("#/")
            ) {
              return (
                <a
                  href={href}
                  {...props}
                  onClick={(event) => {
                    event.preventDefault();
                    const slug = href.slice(1);
                    onNavigate(basePath, slug);
                  }}
                >
                  {children}
                </a>
              );
            }
            const target = href ? resolveRepoPath(href, basePath) : null;
            if (target) {
              return (
                <a
                  href={buildHref(target)}
                  {...props}
                  onClick={(event) => {
                    event.preventDefault();
                    onNavigate(target);
                  }}
                >
                  {children}
                </a>
              );
            }
            if (
              href &&
              (href.startsWith("http://") || href.startsWith("https://"))
            ) {
              return (
                <a href={href} {...props} target="_blank" rel="noreferrer">
                  {children}
                </a>
              );
            }
            return (
              <a href={href} {...props}>
                {children}
              </a>
            );
          },
        }}
      >
        {markdown}
      </ReactMarkdown>
    </div>
  );
}
