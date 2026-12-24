import { useEffect, useState } from "react";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";

import type { GameVariant } from "../types/game";
import { Sheet } from "./Sheet";

interface RulesSheetProps {
  variant: GameVariant;
  onClose: () => void;
}

export function RulesSheet({ variant, onClose }: RulesSheetProps) {
  const [markdown, setMarkdown] = useState<string | null>(null);
  const [hasFailed, setHasFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    fetch(`/rules/${variant.toLowerCase()}-game-rules.md`, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) {
          throw new Error("Rules request failed.");
        }
        setMarkdown(await response.text());
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setHasFailed(true);
        }
      });
    return () => controller.abort();
  }, [variant]);

  return (
    <Sheet title="Rules" onClose={onClose}>
      {hasFailed ? (
        <p>The rules could not be loaded. Close this and try again.</p>
      ) : (
        <div className="rules-text">
          <Markdown remarkPlugins={[remarkGfm]}>{markdown ?? "Loading rules…"}</Markdown>
        </div>
      )}
    </Sheet>
  );
}
