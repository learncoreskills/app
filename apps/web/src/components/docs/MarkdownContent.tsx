import { Component, type ReactNode } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import { useTranslation } from "../../i18n/useTranslation.js";
import { strings } from "../../i18n/strings.js";
import type { Language } from "@learncoreskills/preferences";

interface MarkdownErrorBoundaryProps {
  children: ReactNode;
  /** A class component can't call `useTranslation()` (it's a hook) — the caller (a function
   *  component) resolves `lang` via the hook and passes it down as a plain prop instead. */
  lang: Language;
}

interface MarkdownErrorBoundaryState {
  hasError: boolean;
}

/** Catches a rendering failure in one document without taking down the rest of the page. */
export class MarkdownErrorBoundary extends Component<
  MarkdownErrorBoundaryProps,
  MarkdownErrorBoundaryState
> {
  state: MarkdownErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): MarkdownErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return <p role="alert">{strings[this.props.lang]["markdownContent.displayError"]}</p>;
    }
    return this.props.children;
  }
}

export interface MarkdownContentProps {
  content: string;
}

export function MarkdownContent({ content }: MarkdownContentProps) {
  const { lang } = useTranslation();
  return (
    <MarkdownErrorBoundary lang={lang}>
      <div className="docs-markdown">
        <ReactMarkdown remarkPlugins={[remarkGfm]}>{content}</ReactMarkdown>
      </div>
    </MarkdownErrorBoundary>
  );
}
