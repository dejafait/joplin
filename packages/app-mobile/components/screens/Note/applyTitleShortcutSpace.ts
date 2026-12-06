// An Android IME may commit a personal-dictionary expansion without a separator.
const applyTitleShortcutSpace = (previous: string, next: string) => {
	if (previous.length !== next.length) return next;
	const index = Array.from({ length: next.length }, (_, i) => i).find(i => previous[i] !== next[i]);
	if (index === undefined || !/^[iI]$/.test(previous[index]) || next[index] !== '>') return next;
	if (index > 0 && !/\s/.test(previous[index - 1])) return next;
	if (previous.slice(index + 1) !== next.slice(index + 1)) return next;
	if (index + 1 < next.length && /\s/.test(next[index + 1])) return next;
	return `${next.slice(0, index + 1)} ${next.slice(index + 1)}`;
};

export default applyTitleShortcutSpace;
