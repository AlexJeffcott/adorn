Feature: Accessible annotations
  Annotation adds no barrier for a reader who uses assistive technology or a keyboard.
  An annotated page meets WCAG 2.2 AA in both directions.

  Scenario Outline: An annotated page has no WCAG 2.2 AA violations
    Given the page is in <language>, which reads <direction>
    And the author annotates these keywords:
      | id | keyword   | case |
      | 1  | <keyword> | any  |
    And the page has the paragraph "<paragraph>"
    When a reader opens the page
    Then the page has exactly these annotations:
      | text        | id |
      | <annotated> | 1  |
    And an automated check finds no WCAG 2.2 AA violations

    Examples:
      | language | direction     | keyword  | paragraph                             | annotated |
      | Latin    | left-to-right | quamquam | Quamquam ab iis philosophiam habemus. | Quamquam  |
      | Hebrew   | right-to-left | שלום     | שלום לכל הקוראים.                     | שלום      |

  Scenario: A keyboard user reaches a link that holds a keyword
    Given the author annotates these keywords:
      | id | keyword  | case |
      | 1  | quamquam | any  |
    And the page has the link "Quamquam"
    When a reader opens the page
    Then the link "Quamquam" holds the annotation "Quamquam" with id "1"
    When the reader presses Tab
    Then the link "Quamquam" has focus
