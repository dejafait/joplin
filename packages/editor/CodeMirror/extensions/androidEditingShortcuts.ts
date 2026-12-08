import { EditorState } from '@codemirror/state';
import { syntaxTree } from '@codemirror/language';
import { EditorView } from '@codemirror/view';

export const normalizeQuickLinkTrigger = EditorState.transactionFilter.of(transaction => {
	if (!transaction.isUserEvent('input.type') || transaction.startState.readOnly) return transaction;
	const changes: { from: number; to: number }[] = [];
	transaction.changes.iterChanges((_from, _to, _newFrom, to, inserted) => {
		if (inserted.toString() === '@@ ' && transaction.newSelection.main.head === to) {
			changes.push({ from: to - 1, to });
		}
	});
	return changes.length ? [transaction, { changes, sequential: true }] : transaction;
});

const bulletPrefix = /^([ \t]*)[-+*][ \t]+(?:\[[ xX]\][ \t]+)?/;

export const mergeBulletBackward = (view: EditorView) => {
	const { doc, selection, readOnly } = view.state;
	const { from, empty } = selection.main;
	if (readOnly || !empty || selection.ranges.length !== 1) return false;

	const line = doc.lineAt(from);
	if (line.number === 1) return false;
	const previous = doc.line(line.number - 1);
	const prefix = bulletPrefix.exec(line.text);
	const previousPrefix = bulletPrefix.exec(previous.text);
	if (!prefix || !previousPrefix || prefix[1] !== previousPrefix[1] || from !== line.from + prefix[0].length) return false;

	// Require actual sibling Markdown list items, so literal examples in code are untouched.
	const itemAt = (position: number) => {
		let node = syntaxTree(view.state).resolveInner(position, 1);
		while (node && node.name !== 'ListItem') node = node.parent;
		return node;
	};
	const item = itemAt(line.from + prefix[1].length);
	const previousItem = itemAt(previous.from + previousPrefix[1].length);
	if (!item?.parent || !previousItem || item.prevSibling?.from !== previousItem.from) return false;

	const currentText = line.text.slice(prefix[0].length);
	const separator = currentText && !/\s$/.test(previous.text) && !/^\s/.test(currentText) ? ' ' : '';
	view.dispatch({
		changes: { from: previous.to, to: from, insert: separator },
		selection: { anchor: previous.to + separator.length },
		userEvent: 'delete.backward',
	});
	return true;
};
