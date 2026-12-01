export function ResearchLegend() {
  return (
    <div className="research-legend" role="note">
      <p className="small-text" style={{ margin: 0 }}>
        <strong>How to read results.</strong>{' '}
        <span className="legend-verified">Verified quotations</span> are checked character-for-character against the PDF.
        The short <span className="legend-synthesis">answer</span> is AI-generated text drawn only from those verified excerpts.
        <span className="legend-interpretation"> Interpretation</span> lines explain meaning and are not themselves quoted from the source.
        Statements that fail verification are removed and listed in details.
      </p>
    </div>
  );
}