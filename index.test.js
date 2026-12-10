const assert = require('node:assert');
const test = require('node:test');
const run = require('./index.js');

const {render} = run;

test('adds footer to description and keeps the rest', () => {
    assert.strictEqual(
        render('Fixes Menu.', 'preview', 'S'),
        [
            'Fixes Menu.',
            '',
            '<!-- pr-footer:start -->',
            '<!-- pr-footer-state {"preview":"S"} -->',
            '',
            '---',
            '',
            'S',
            '<!-- pr-footer:end -->',
        ].join('\n'),
    );
});

test('keeps fixed order and updates items in place', () => {
    let body = render('', 'component-tests-report', 'P ❌');
    body = render(body, 'custom', 'C');
    body = render(body, 'preview', 'S');
    body = render(body, 'component-tests-report', 'P ✅');
    assert.match(body, /^S · P ✅ · C$/m);
    assert.strictEqual(body.match(/pr-footer:start/g).length, 1);
    assert.strictEqual(render(body, 'preview', 'S'), body);
});

test('survives a broken state comment', () => {
    const body =
        '<!-- pr-footer:start -->\n<!-- pr-footer-state {oops} -->\n<!-- pr-footer:end -->';
    assert.match(render(body, 'preview', 'S'), /^S$/m);
});

test('retries when a concurrent edit drops the item', async () => {
    let stored = 'Hi';
    let overwrites = 1;
    const github = {
        rest: {
            pulls: {
                get: async () => ({data: {body: stored}}),
                update: async ({body}) => {
                    stored = overwrites-- > 0 ? 'Hi' : body;
                },
            },
        },
    };
    const context = {repo: {owner: 'o', repo: 'r'}};
    const core = {setFailed: assert.fail};
    await run({github, context, core}, {number: '1', key: 'preview', message: 'S', delay: 0});
    assert.match(stored, /^S$/m);
});

test('re-renders a footer from v1.0 without <sub>', () => {
    const old = [
        'Desc',
        '',
        '<!-- pr-footer:start -->',
        '<!-- pr-footer-state {"preview":"S"} -->',
        '',
        '---',
        '',
        '<sub>S</sub>',
        '<!-- pr-footer:end -->',
    ].join('\n');
    assert.strictEqual(
        render(old, 'component-tests-report', 'P'),
        render(render('Desc', 'preview', 'S'), 'component-tests-report', 'P'),
    );
});
