## Decisions

- A dimension is one encrypted record of type `dimension` that holds its name and its categories, each with an id and a name. Renaming a category changes only that record, so filings survive it.
- A holding record holds a map from dimension id to category id. A missing entry means not filed.
- A filing that points to a deleted category or dimension is read as not filed, so deleting never has to rewrite holdings. Dimension names and category names within a dimension are unique, compared without regard to case.
