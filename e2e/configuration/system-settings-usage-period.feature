Feature: System settings usage period

  The real browser, HTTP and retained store journey for recent calendar days.

  @new-york-time
  Scenario: 30 to 7 to 1 local days selects the dated tasks and keeps earlier history in the median
    Given the page clock reads "2026-11-15T18:00:00.000Z"
    And nine earlier tasks ended on consecutive October days from the 22nd
    And these tasks ended with missing worker evidence:
      | task       | ended                    | uncached input |
      | today      | 2026-11-15T12:00:00.000Z | 1000           |
      | six-days   | 2026-11-09T12:00:00.000Z | 1000           |
      | seven-days | 2026-11-08T12:00:00.000Z | 1000           |
      | boundary   | 2026-11-09T05:00:00.000Z | 2000           |
      | before     | 2026-11-09T04:59:59.999Z | 3000           |
    And task "tenth" ended at "2026-11-15T13:00:00.000Z"
    And unpriced fast-tier task "unpriced" ended at "2026-11-09T13:00:00.000Z"
    When the developer opens Usage in System settings
    Then Usage covers the last 30 days
    And the Usage cohort reads "16 tasks · 5 partial · 1 unpriced · Last 30 days"
    And the Usage median reads "1,950"
    When the developer selects the Usage point "Nov 8 · Codex · 1,950 · Partial"
    And the developer chooses the last 7 days of Usage
    Then the Usage points read:
      | Nov 9 · Codex · 2,950 · Partial  |
      | Nov 9 · Codex · 1,950 · Partial  |
      | Nov 15 · Codex · 1,950 · Partial |
      | Nov 15 · Codex · 1,950           |
    And the Usage cohort reads "5 tasks · 3 partial · 1 unpriced · Last 7 days"
    And Usage shows no point detail
    And the Usage median reads "1,950"
    When the developer chooses the last 1 days of Usage
    Then the Usage cohort reads "2 tasks · 1 partial · Last 1 day"
    And the Usage points read:
      | Nov 15 · Codex · 1,950 · Partial |
      | Nov 15 · Codex · 1,950           |
    And the Usage median reads "1,950"
    When the developer chooses the last 30 days of Usage
    Then the Usage median reads "1,950"
