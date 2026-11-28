export default function ReaderLoading() {
  return (
    <main className="reader-page" aria-busy="true" aria-label="Loading chapter">
      <div className="reader-loading" role="status">
        <span className="reader-kicker">Opening the reading room</span>
        <div className="reader-loading-line reader-loading-short" />
        <div className="reader-loading-line" />
        <div className="reader-loading-line" />
        <div className="reader-loading-line reader-loading-medium" />
        <span className="sr-only">Loading chapter text</span>
      </div>
    </main>
  );
}
