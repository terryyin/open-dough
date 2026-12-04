Feature: Story URL history

  Git cannot reach the published origin for the first story read. The built
  dashboard owns Retry, reload and the history entries for the story and
  ordinary Board.

  @wide-board
  Scenario: Retry, reload and Back restore a story URL while Forward keeps the ordinary project choice
    Given Doughnut and Open Dough publish their work
    Then the two published Boards have distinct Git routes
    Given Git cannot reach Doughnut's published work for now
    When the developer opens Doughnut's story URL
    Then the destination reports a failed read
    Given Doughnut's published work is available again
    When the developer retries the destination
    Then Doughnut's story takes focus and cues its arrival
    And the Board names Doughnut's published revision
    And Doughnut's work was read without asking GitHub for membership
    When the developer reloads
    Then Doughnut's story is still the destination
    When the developer chooses Open Dough
    Then the developer sees Open Dough's Board at an ordinary project URL
    And the Board names Open Dough's published revision
    And Open Dough's work was read without asking GitHub for membership
    When the developer goes Back
    Then Doughnut's story takes focus and cues its return
    When the developer goes Forward
    Then Open Dough's ordinary Board returns
