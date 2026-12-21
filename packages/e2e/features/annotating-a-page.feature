Feature: Annotating a page
  A site author gives adorn a list of keywords, each with an id.
  adorn wraps each match on the page in an element that the author names,
  and puts the keyword's id on that element, so that the author can style it or attach behaviour to it.

  Rule: A case-insensitive keyword matches in every case

    Scenario: Each case of a case-insensitive keyword is annotated
      Given the author annotates these keywords:
        | id | keyword  | case |
        | 1  | quamquam | any  |
      And the page has the paragraph "Quamquam, quamquam et QUAMQUAM."
      When a reader opens the page
      Then the page has exactly these annotations:
        | text     | id |
        | Quamquam | 1  |
        | quamquam | 1  |
        | QUAMQUAM | 1  |

  Rule: A case-sensitive keyword matches only in its own case

    Scenario: Only the exact case of a case-sensitive keyword is annotated
      Given the author annotates these keywords:
        | id | keyword  | case  |
        | 8  | Platonis | exact |
      And the page has the paragraph "Platonis, sed non platonis."
      When a reader opens the page
      Then the page has exactly these annotations:
        | text     | id |
        | Platonis | 8  |

  Rule: adorn matches whole words and phrases

    Scenario: A keyword inside a longer word is not annotated
      Given the author annotates these keywords:
        | id | keyword  | case |
        | 1  | quamquam | any  |
      And the page has the paragraph "Quamquambambam non est quamquam."
      When a reader opens the page
      Then the page has exactly these annotations:
        | text     | id |
        | quamquam | 1  |

    Scenario: A phrase is annotated as one element
      Given the author annotates these keywords:
        | id | keyword              | case |
        | 1  | quonam, inquit, modo | any  |
      And the page has the paragraph "Quonam, inquit, modo?"
      When a reader opens the page
      Then the page has exactly these annotations:
        | text                 | id |
        | Quonam, inquit, modo | 1  |

    Scenario: The longest keyword wins
      Given the author annotates these keywords:
        | id | keyword            | case |
        | 2  | ut pulsi           | any  |
        | 3  | ut pulsi recurrant | any  |
      And the page has the paragraph "Ut pulsi recurrant."
      When a reader opens the page
      Then the page has exactly these annotations:
        | text               | id |
        | Ut pulsi recurrant | 3  |

  Rule: Annotation changes no text and no control

    Scenario: The text reads the same after annotation
      Given the author annotates these keywords:
        | id | keyword            | case  |
        | 1  | quamquam           | any   |
        | 3  | ut pulsi recurrant | any   |
        | 8  | Platonis           | exact |
      And the page has the paragraph "Quamquam ut pulsi recurrant, Platonis etiam."
      When a reader opens the page
      Then the page has exactly these annotations:
        | text               | id |
        | Quamquam           | 1  |
        | ut pulsi recurrant | 3  |
        | Platonis           | 8  |
      And the page reads "Quamquam ut pulsi recurrant, Platonis etiam."

    Scenario: The text of a button is not annotated
      Given the author annotates these keywords:
        | id | keyword  | case |
        | 1  | quamquam | any  |
      And the page has the button "Quamquam"
      When a reader opens the page
      Then the page has no annotations

  Rule: adorn annotates text that the reader sees later

    Scenario: Text that the page adds after it opens is annotated
      Given the author annotates these keywords:
        | id | keyword  | case |
        | 1  | quamquam | any  |
      And the page has the paragraph "Nihil hic."
      When a reader opens the page
      And the page adds the paragraph "Quamquam sero venit."
      Then the page has exactly these annotations:
        | text     | id |
        | Quamquam | 1  |

    Scenario: Text below the first screen is annotated when the reader scrolls to it
      Given the author annotates these keywords:
        | id | keyword  | case |
        | 1  | quamquam | any  |
      And the page has the paragraph "Quamquam in capite."
      And the page has the paragraph "Quamquam in pede." below the first screen
      When a reader opens the page
      Then the page has exactly these annotations:
        | text     | id |
        | Quamquam | 1  |
      When the reader scrolls to "Quamquam in pede."
      Then the page has exactly these annotations:
        | text     | id |
        | Quamquam | 1  |
        | Quamquam | 1  |
