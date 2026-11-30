import selectorParser from 'postcss-selector-parser';
import stylelint from 'stylelint';

const ruleName = 'local/where-only';

const messages = stylelint.utils.ruleMessages(ruleName, {
  outsideLayer: (layers) => `Put every rule in @layer ${layers}, so app CSS without a layer wins over it.`,
  outsideWhere: (part, selector) =>
    `"${part}" in "${selector}" adds specificity. Wrap it in :where(), so any app selector wins over the theme.`,
});

const meta = {
  url: 'https://github.com/stefanmilutinovicrs/react-datakit/blob/main/CONTRIBUTING.md#adding-a-component',
};

const oneLine = (text) => text.trim().replace(/\s+/g, ' ');

const isPseudoElement = (node) => node.type === 'pseudo' && node.value.startsWith('::');
const isWhere = (node) => node.type === 'pseudo' && node.value.toLowerCase() === ':where';

function inLayer(rule, layers) {
  for (let parent = rule.parent; parent; parent = parent.parent) {
    if (parent.type === 'atrule' && parent.name.toLowerCase() === 'layer' && layers.includes(parent.params.trim())) {
      return true;
    }
  }
  return false;
}

function inKeyframes(rule) {
  return rule.parent?.type === 'atrule' && /keyframes$/i.test(rule.parent.name);
}

/** Keeps the theme at zero specificity: every rule in one of `layers`, every selector inside :where(). */
const rule = (primary, { layers = [] } = {}) => {
  return (root, result) => {
    const valid = stylelint.utils.validateOptions(result, ruleName, {
      actual: primary,
      possible: [true],
    });
    if (!valid) return;

    root.walkRules((node) => {
      if (inKeyframes(node)) return;

      if (!inLayer(node, layers)) {
        stylelint.utils.report({
          ruleName,
          result,
          node,
          message: messages.outsideLayer(layers.join(' or ')),
        });
      }

      selectorParser((selectors) => {
        selectors.each((selector) => {
          // Only the top level of each selector: what :where() holds adds nothing, and a
          // pseudo-element is allowed after it (`:where(…)::before`) as it can't be wrapped.
          for (const part of selector.nodes) {
            if (part.type === 'combinator' || part.type === 'comment' || isWhere(part) || isPseudoElement(part)) {
              continue;
            }
            stylelint.utils.report({
              ruleName,
              result,
              node,
              message: messages.outsideWhere(oneLine(part.toString()), oneLine(selector.toString())),
              word: part.toString().trim(),
            });
          }
        });
      }).processSync(node.selector);
    });
  };
};

rule.ruleName = ruleName;
rule.messages = messages;
rule.meta = meta;

export default stylelint.createPlugin(ruleName, rule);
