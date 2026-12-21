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

    Scenario Outline: A keyword inside a longer word is not annotated
      Given the page is in <language>, which reads <direction>
      And the author annotates these keywords:
        | id | keyword   | case |
        | 1  | <keyword> | any  |
      And the page has the paragraph "<paragraph>"
      When a reader opens the page
      Then the page has exactly these annotations:
        | text        | id |
        | <annotated> | 1  |

      Examples:
        | language | direction     | keyword  | paragraph                         | annotated |
        | Latin    | left-to-right | quamquam | Quamquambambam non est quamquam.  | quamquam  |
        | Hebrew   | right-to-left | שלום     | אבשלום אינו שלום.                 | שלום      |
        | Russian  | left-to-right | мир      | Мировой порядок ещё не мир.       | мир       |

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

    Scenario: A keyword that begins a longer keyword is annotated on its own
      Given the author annotates these keywords:
        | id | keyword            | case |
        | 2  | ut pulsi           | any  |
        | 3  | ut pulsi recurrant | any  |
      And the page has the paragraph "Ut pulsi nunc manent."
      When a reader opens the page
      Then the page has exactly these annotations:
        | text     | id |
        | Ut pulsi | 2  |

  Rule: In a script written without spaces, a keyword matches inside running text

    Scenario: A Japanese keyword is annotated inside a sentence
      Given the page is in Japanese, which reads left-to-right
      And the author annotates these keywords:
        | id | keyword | case |
        | 1  | 東京    | any  |
      And the page has the paragraph "東京都に住んでいます。"
      When a reader opens the page
      Then the page has exactly these annotations:
        | text | id |
        | 東京 | 1  |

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
