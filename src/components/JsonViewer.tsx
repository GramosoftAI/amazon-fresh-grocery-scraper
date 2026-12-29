import { useMemo, type ReactNode } from "react";

interface JsonViewerProps {
  data: unknown;
}

export default function JsonViewer({ data }: JsonViewerProps) {
  const tokens = useMemo<ReactNode[]>(() => {
    const text = JSON.stringify(data, null, 2) ?? "null";
    const regex = /("(?:\\.|[^"\\])*")(\s*:)?|\b(true|false)\b|\b(null)\b|(-?\d+(?:\.\d+)?)/g;
    const nodes: ReactNode[] = [];
    let lastIndex = 0;
    let match: RegExpExecArray | null;
    let key = 0;

    while ((match = regex.exec(text)) !== null) {
      if (match.index > lastIndex) {
        nodes.push(
          <span key={key++} className="tok-punct">
            {text.slice(lastIndex, match.index)}
          </span>
        );
      }

      if (match[1] !== undefined) {
        if (match[2]) {
          nodes.push(
            <span key={key++} className="tok-key">
              {match[1]}
            </span>
          );
          nodes.push(
            <span key={key++} className="tok-punct">
              {match[2]}
            </span>
          );
        } else {
          nodes.push(
            <span key={key++} className="tok-str">
              {match[1]}
            </span>
          );
        }
      } else if (match[3] !== undefined) {
        nodes.push(
          <span key={key++} className="tok-bool">
            {match[3]}
          </span>
        );
      } else if (match[4] !== undefined) {
        nodes.push(
          <span key={key++} className="tok-null">
            {match[4]}
          </span>
        );
      } else if (match[5] !== undefined) {
        nodes.push(
          <span key={key++} className="tok-num">
            {match[5]}
          </span>
        );
      }

      lastIndex = regex.lastIndex;
    }

    if (lastIndex < text.length) {
      nodes.push(
        <span key={key++} className="tok-punct">
          {text.slice(lastIndex)}
        </span>
      );
    }

    return nodes;
  }, [data]);

  return (
    <pre className="code-block mono" tabIndex={0}>
      {tokens}
    </pre>
  );
}
