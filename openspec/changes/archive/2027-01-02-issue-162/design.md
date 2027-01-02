## Decisions

- Each dimension record carries a `position`. On opening the vault, dimensions sort by position and then by name, so records without one stand alphabetically. A new dimension gets the highest position plus one; a move renumbers all dimensions from 0.
- Dimensions saved before this change have no position and so stand alphabetically; a unit test covers it.
- Categories keep the order of their list in the dimension record.
- Moving is by buttons only, which work by keyboard and on a phone.
