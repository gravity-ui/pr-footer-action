# pr-footer-action

A GitHub action that keeps a one-line footer with links (Storybook preview, test reports, etc.) at the
end of a pull request description. Every workflow adds or updates only its own item, the rest of the
description stays untouched.

```
🎨 Storybook · 🎭 Playwright report ✅
```

## Inputs

- `github-token` (required) - Token allowed to edit pull requests, usually a bot or GitHub App token.
- `number` (required) - Pull request number.
- `key` (required) - Item ID, unique per workflow. Re-running with the same key replaces the item.
- `message` (required) - Markdown shown for the item.

Items with the keys `preview` and `component-tests-report` always go first, in that order. Other
keys follow in the order they were first added.

## Example

```yaml
- uses: gravity-ui/pr-footer-action@v1
  with:
    github-token: ${{ secrets.YC_UI_BOT_GITHUB_TOKEN }}
    number: ${{ steps.pr.outputs.id }}
    key: preview
    message: '🎨 [Storybook](https://preview.gravity-ui.com/uikit/${{ steps.pr.outputs.id }}/)'
```

## How it works

The footer is placed between `<!-- pr-footer:start -->` and `<!-- pr-footer:end -->` markers. Items
are stored in a hidden `<!-- pr-footer-state {...} -->` comment and the footer line is rendered from
it on every update. Editing the description around the footer is safe.

GitHub has no locking for description edits, so after an update the action reads the description
back and retries if a concurrent edit (another workflow or a person saving the description) dropped
the item.

## Caveats

- Edits made with a GitHub App or personal token trigger `pull_request` workflows with the `edited`
  type. Workflows that listen to `edited` (e.g. PR title checks) run again after each footer update.
- Do not run it on untrusted input without validation: `number` should be checked to be numeric when
  it comes from a pull request artifact.

## Development

```sh
node --test
```
