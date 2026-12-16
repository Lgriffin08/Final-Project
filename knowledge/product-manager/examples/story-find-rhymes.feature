Feature: Find rhymes that fit the line
  As a songwriter
  I want rhymes ranked by how well they fit
  So that I can finish a line without breaking its rhythm

  Rule: Results are ranked by Fit score

    Background:
      Given the word service returns perfect rhymes for "heart"

    Scenario: Perfect rhymes are ranked with labels
      Given the syllable target is 1
      When I search for "heart"
      Then "part" is listed above "impart"
      And "part" shows "91 Strong"
      And "impart" shows "70 Good"

    Scenario Outline: Fit labels follow the thresholds
      Given a candidate with a Fit score of <score>
      When the results are shown
      Then its label reads "<label>"

      Examples:
        | score | label   |
        | 80    | Strong  |
        | 79    | Good    |
        | 50    | Good    |
        | 49    | Stretch |

  Rule: The app explains failures

    Scenario: Word service is down
      Given the word service is unavailable
      When I search for "heart"
      Then I see "Couldn't reach the word service. Try again."
      And a Retry button is shown
