Feature: Published Board

  Scenario: An empty published backlog reads as successfully empty
    Given a published backlog that records no stories and no direction
    When the Board reads the published revision
    Then the Taken and Backlog groups say no entries are recorded
    And the Board shows no story cards
    When the developer opens the near-future direction
    Then it says no near-future direction is recorded
    And the Board names Open Dough's published revision
    And the Board shows no alert
