// Upserts one item of the one-line footer in a PR description. Items are kept in a hidden JSON
// comment so every workflow updates only its own item.
const START = '<!-- pr-footer:start -->';
const END = '<!-- pr-footer:end -->';
const BLOCK = /\s*<!-- pr-footer:start -->[\s\S]*?<!-- pr-footer:end -->/;
const STATE = /<!-- pr-footer-state (.*?) -->/;
// Footer item keys in display order; unknown keys go last.
const ORDER = ['preview', 'component-tests-report'];
const rank = (key) => (ORDER.includes(key) ? ORDER.indexOf(key) : ORDER.length);

function render(body, key, message) {
    let state = {};
    try {
        state = JSON.parse(body.match(BLOCK)?.[0].match(STATE)?.[1] ?? '{}');
    } catch {}
    state[key] = message;
    const footer = [
        START,
        `<!-- pr-footer-state ${JSON.stringify(state)} -->`,
        '',
        '---',
        '',
        Object.keys(state)
            .sort((a, b) => rank(a) - rank(b))
            .map((k) => state[k])
            .join(' · '),
        END,
    ].join('\n');
    const rest = body.replace(BLOCK, '').trimEnd();
    return rest ? `${rest}\n\n${footer}` : footer;
}

module.exports = async ({github, context, core}, {number, key, message, delay = 3000}) => {
    const pr = {
        owner: context.repo.owner,
        repo: context.repo.repo,
        pull_number: Number(number),
    };
    // shortcut: read-modify-write without locking, verified and retried in case two workflows finish at once
    for (let attempt = 0; attempt < 3; attempt++) {
        const body = (await github.rest.pulls.get(pr)).data.body ?? '';
        const next = render(body, key, message);
        if (next !== body) {
            await github.rest.pulls.update({...pr, body: next});
            await new Promise((resolve) => setTimeout(resolve, delay));
        }
        const saved = (await github.rest.pulls.get(pr)).data.body ?? '';
        if (render(saved, key, message) === saved) return;
    }
    core.setFailed('PR footer was overwritten concurrently, rerun the workflow');
};

module.exports.render = render;
