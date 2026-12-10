import { dirname, relative, resolve, sep } from 'node:path';
import { fileURLToPath, URL } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const repoPath = (absolutePath) => relative(root, absolutePath).split(sep).join('/');
const operatorCommands = new Set(['scripts/announcements', 'scripts/feedback-review']);

export default {
  meta: {
    type: 'problem',
    schema: [],
    messages: {
      shared: 'Shared code must not depend on browser or Worker code.',
      runtime: 'Browser and Worker code must communicate through shared contracts.',
      app: 'Features must not import App. Compose features in the application entry point.',
      operator: 'Operator commands must not be imported into application code.',
    },
  },
  create(context) {
    const file = context.physicalFilename;
    const source = repoPath(file);
    const layer = source.split('/')[0];

    function check(specifier) {
      const name =
        specifier?.type === 'TemplateLiteral' && specifier.expressions.length === 0
          ? specifier.quasis[0].value.cooked
          : specifier?.value;
      if (typeof name !== 'string' || !/^\.{1,2}\//.test(name)) return;
      const target = repoPath(resolve(dirname(file), name.split(/[?#]/, 1)[0]));
      const targetLayer = target.split('/')[0];
      const module = target.replace(/\.[cm]?[jt]sx?$/, '');
      const report = (messageId) => context.report({ node: specifier, messageId });

      if (operatorCommands.has(module)) report('operator');
      if (layer === 'shared' && (targetLayer === 'server' || targetLayer === 'src'))
        report('shared');
      if (
        (layer === 'src' && targetLayer === 'server') ||
        (layer === 'server' && targetLayer === 'src')
      ) {
        report('runtime');
      }
      if (
        source.startsWith('src/features/') &&
        // HomeEntry is the composition root for the authenticated application.
        source !== 'src/features/auth/HomeEntry.tsx' &&
        module === 'src/app/App'
      ) {
        report('app');
      }
    }

    return {
      'ImportDeclaration, ExportNamedDeclaration, ExportAllDeclaration, ImportExpression, TSImportType'(
        node,
      ) {
        check(node.source);
      },
      TSExternalModuleReference(node) {
        check(node.expression);
      },
      'CallExpression[callee.name="require"]'(node) {
        check(node.arguments[0]);
      },
    };
  },
};
