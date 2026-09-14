/** Small build-date footer, shared by the practice-app shell and the docs/blog shell. */
export function BuildInfo() {
  return (
    <footer className="build-info">
      Build {__BUILD_DATE__}
    </footer>
  );
}
