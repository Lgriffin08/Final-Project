# Gherkin reference (acceptance criteria)

Source: https://cucumber.io/docs/gherkin/reference/ (read 2026-12-16)

- Each non-blank line starts with a keyword: `Feature`, `Rule` (Gherkin 6+), `Example`/`Scenario`, `Given`, `When`, `Then`, `And`, `But`, `Background`, `Scenario Outline`/`Scenario Template`, `Examples`/`Scenarios`. Free-form descriptions can follow `Feature`, `Rule`, `Scenario`, `Background` and `Scenario Outline`.
- A scenario follows the pattern: **Given** an initial context → **When** an event → **Then** an expected outcome.
- `Given` puts the system in a known state (preconditions). **Avoid user interaction in Givens.**
- `When` is the event or action. Usually one per scenario.
- `Then` is an observable outcome, something the user or an external system can see. Not internal state.
- `And`/`But` continue the previous step type.
- `Rule` groups scenarios that illustrate one business rule.
- `Background` holds Givens shared by every scenario in a feature or rule. Keep it short.
- `Scenario Outline` + `Examples` table: run one scenario with several data rows using `<placeholders>`.
- Step text is matched to step definitions, so the same text in Given and Then is the same step. Keep wording distinct.
