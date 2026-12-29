// Only known documentation locations may bypass application validation.
// In particular, instructions, CI, formal models and source assets are not documentation.
const rootDocs = new Set(['README.md', 'README.en.md', 'CHANGELOG.md']);

export function isDocumentationPath(path: string): boolean {
  if (/(?:^|\/)(?:AGENTS|CLAUDE|GEMINI|SKILL)\.md$/i.test(path)) return false;
  if (path === 'docs/FORMAL_VERIFICATION.md') return false;
  return (
    rootDocs.has(path) ||
    /^(?:docs\/.+\.md|packages\/[^/]+\/README\.md|public\/fonts\/README\.md|patches\/README\.md)$/.test(
      path,
    )
  );
}

export function requiresApplicationValidation(paths: string[]): boolean {
  return paths.length === 0 || paths.some((path) => !isDocumentationPath(path));
}

export function requiresProductionDeployment(paths: string[]): boolean {
  return (
    paths.length === 0 ||
    paths.some(
      (path) =>
        !rootDocs.has(path) &&
        !(path.startsWith('docs/') && isDocumentationPath(path)) &&
        !/^docs\/screenshots\/[^/]+\.(?:png|jpe?g|webp)$/.test(path),
    )
  );
}
