import { useEffect, useState, useMemo } from "react";
import { Editor } from "@tiptap/react";
import { LinkItem, EditorMeta } from "@/components/editor/types";
import { findProvisionalEditorialMarkers } from "@/lib/editorial/provisional-markers";

export type GuardianIssue = {
  id: string;
  level: "critical" | "warn" | "ok";
  message: string;
  hint?: string;
};

export type GuardianMetrics = {
  wordCount: number;
  internalLinksCount: number;
  externalLinksCount: number;
  amazonLinksWithoutSponsored: number;
  imagesCount: number;
  imagesWithoutAltCount: number;
  entitiesDetected: string[];
};

export function useContentGuardian(
  editor: Editor | null,
  meta: EditorMeta,
  links: LinkItem[]
) {
  const [issues, setIssues] = useState<GuardianIssue[]>([]);
  const [metrics, setMetrics] = useState<GuardianMetrics>({
    wordCount: 0,
    internalLinksCount: 0,
    externalLinksCount: 0,
    amazonLinksWithoutSponsored: 0,
    imagesCount: 0,
    imagesWithoutAltCount: 0,
    entitiesDetected: [],
  });

  useEffect(() => {
    if (!editor) return;

    const handler = setTimeout(() => {
      runAudit();
    }, 500);

    function runAudit() {
      if (!editor) return;

      const doc = editor.state.doc;
      const text = editor.getText(); // Plain text
      const wordCount = text.trim().split(/\s+/).filter(Boolean).length;
      // Review semantic usefulness and technical accessibility; do not impose keyword placement,
      // density, fixed section counts, or link-position quotas as ranking rules.
      const internalLinks = links.filter((l) => ["internal", "mention", "about"].includes(l.type));
      const externalLinks = links.filter((l) => l.type === "external" || l.type === "affiliate");

      // Amazon links without sponsored
      let amazonLinksWithoutSponsored = 0;
      externalLinks.forEach((l) => {
        if (l.href.includes("amazon") || l.href.includes("amzn")) {
          const rel = (l.rel || "").toLowerCase();
          if (!rel.includes("sponsored")) {
            amazonLinksWithoutSponsored++;
          }
        }
      });

      // 5. Images Analysis
      let imagesCount = 0;
      let imagesWithoutAltCount = 0;
      doc.descendants((node) => {
        if (node.type.name === "image") {
          imagesCount++;
          if (!node.attrs.alt) {
            imagesWithoutAltCount++;
          }
        }
        return true;
      });

      // Issues are contextual editorial/technical findings, not a Google ranking score.
      const newIssues: GuardianIssue[] = [];

      const provisionalMarkers = findProvisionalEditorialMarkers(text);
      if (provisionalMarkers.length) {
        const details = provisionalMarkers.map((marker) => `${marker.label} (${marker.count})`).join(", ");
        newIssues.push({
          id: "provisional-prompts",
          level: "warn",
          message: `Revise marcadores editoriais provisórios antes de publicar: ${details}.`,
        });
      }

      // Rule: Amazon Sponsored
      if (amazonLinksWithoutSponsored > 0) {
        newIssues.push({ id: "amazon-sponsored", level: "critical", message: "Links da Amazon sem rel='sponsored'." });
      }

      // Rule: Image Alt
      if (imagesWithoutAltCount > 0) {
        newIssues.push({ id: "img-alt", level: "warn", message: `${imagesWithoutAltCount} imagens sem texto alternativo.` });
      }

      setIssues(newIssues);
      setMetrics({
        wordCount,
        internalLinksCount: internalLinks.length,
        externalLinksCount: externalLinks.length,
        amazonLinksWithoutSponsored,
        imagesCount,
        imagesWithoutAltCount,
        entitiesDetected: meta.entities || [],
      });
    }

    return () => clearTimeout(handler);
  }, [editor, meta, links]);

  return { issues, metrics };
}
