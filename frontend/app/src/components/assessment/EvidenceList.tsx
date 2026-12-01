import type { AIResult, Citation } from '../../lib/api';
import { KeyQuote, usePlace } from '../Results';

export function EvidenceList({ result }: { result: AIResult }) {
  const place = usePlace();
  const citations: { itemIndex: number; citation: Citation }[] = [];
  result.items.forEach((item, itemIndex) => {
    for (const citation of item.citations) citations.push({ itemIndex, citation });
  });
  if (!citations.length) return <p className="muted small-text">No citations in this result.</p>;
  return (
    <ul className="overview-list">
      {citations.map(({ itemIndex, citation }, i) => (
        <li key={`${citation.chunk_id}-${i}`}>
          <div className="overview-list-main">
            <span className="label">Finding {itemIndex + 1} · {place.long(citation)}</span>
            <KeyQuote citation={citation} label={itemIndex + 1} />
          </div>
        </li>
      ))}
    </ul>
  );
}