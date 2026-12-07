@ui @api @e2e @regression
Feature: Search and sort notes in the Notes view
  Notes can be filtered by a case-insensitive search query that matches title or content.
  Notes can be sorted by updated date (default), created date, or title.

  Background:
    Given the user is logged in
    And the Notes view is loaded

  @smoke
  Scenario: Default sort is Last updated (newest first)
    When the user opens the Sort by control
    Then Last updated is selected
    And the notes list is ordered by updated date descending

  @regression
  Scenario: Sort by Created date (newest first)
    When the user selects sort by Created date
    Then the notes list is ordered by created date descending

  @regression
  Scenario: Sort by Title (A-Z, case-insensitive)
    When the user selects sort by Title
    Then the notes list is ordered by title ascending case-insensitively

  @smoke
  Scenario: Search filters notes by matching title
    When the user types a search query that matches a note title
    Then only notes matching the search query are shown

  @smoke
  Scenario: Search filters notes by matching content
    When the user types a search query that matches a note content
    Then only notes matching the search query are shown

  @regression
  Scenario: Search is case-insensitive
    When the user types an upper-case search query that matches lower-case text
    Then only notes matching the search query are shown

  @regression
  Scenario: Clear search button resets filter without reload
    Given the user has filtered the notes list using search
    When the user clicks Clear
    Then all notes are shown
    And the page has not reloaded

  @regression
  Scenario: Esc in search box clears the search
    Given the user has filtered the notes list using search
    When the user presses Escape in the search box
    Then all notes are shown

  @regression
  Scenario: No matches message is shown when no notes match
    When the user types a search query that matches no notes
    Then a no matches message is shown
    And a Clear search action is available

  @regression
  Scenario: Sorting applies to filtered results
    Given the user has filtered the notes list using search
    When the user selects sort by Title
    Then the filtered notes are ordered by title ascending case-insensitively

  @api @regression
  Scenario: Notes API returns createdAt and updatedAt in ISO-8601 UTC
    When the client requests notes from GET /api/notes
    Then each note includes createdAt and updatedAt timestamps
    And each timestamp is ISO-8601 UTC
