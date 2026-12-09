# Searching algorithms

> Objectives: write linear search and binary search, and know when to use which.

## Linear search

To find a value in an unsorted array, the only option is to look at the elements one by one. The function returns the index where the value is found, or -1.

```c
int linear_search(const int values[], int count, int target) {
    for (int i = 0; i < count; i++) {
        if (values[i] == target) return i;
    }
    return -1;
}
```

Worst case: the value is absent and we make n comparisons. The complexity is O(n).

## Binary search

If the array is **sorted**, we can do much better. Compare the target with the middle element:

- if they are equal, we are done;
- if the middle element is greater than the target, search the left half;
- otherwise, search the right half.

At each step, half of the candidates are discarded.

```c
int binary_search(const int values[], int count, int target) {
    int low = 0, high = count - 1;
    while (low <= high) {
        int mid = low + (high - low) / 2;   /* avoids int overflow */
        if (values[mid] == target)      return mid;
        else if (values[mid] < target)  low = mid + 1;
        else                            high = mid - 1;
    }
    return -1;
}
```

Computing `low + (high - low) / 2` instead of `(low + high) / 2` avoids an integer overflow on very large arrays.

### Why O(log n)

After one step n/2 candidates remain, after two n/4, and so on. We stop when one is left, so after about log₂(n) steps.

| Array size | Linear search (worst case) | Binary search (worst case) |
|---|---|---|
| 1,000 | 1,000 comparisons | about 10 |
| 1,000,000 | 1,000,000 comparisons | about 20 |
| 1,000,000,000 | 1,000,000,000 comparisons | about 30 |

This is why a sorted directory of a million names can be searched in at most 20 steps.

## The cost of sorting

Binary search requires a sorted array, and sorting usually costs O(n log n). If you search **only once**, linear search is cheaper. If you search **often** in the same data, sort once (see the next chapter) and then search fast every time.

Another limit: binary search needs direct access to the middle element, so it needs an array. On a linked list, reaching the middle costs O(n) and the advantage disappears.

## Practice: tracing a binary search

Work these out, type the answer and press **Check**.

```exercise
The sorted array is `{2, 5, 8, 12, 16, 23, 38, 56, 72, 91}` (indexes 0 to 9). Binary search looks for 23 with `mid = low + (high - low) / 2` (integer division). How many elements does it compare with 23 before finding it, counting 23 itself?
--- answer
3
--- explain
mid = 4 (value 16, too small), then mid = 7 (value 56, too big), then mid = 5 (value 23): three comparisons.
--- hint
Start with low = 0 and high = 9.
```

## Key takeaways: searching

- Unsorted: linear search, O(n).
- Sorted and stored in an array: binary search, O(log n).
- Sorting first only pays off if you search several times.

```quiz
Roughly how many comparisons does binary search need, at most, in a sorted array of 1,000,000 elements?
- [x] About 20
- [ ] About 1,000
- [ ] About 500,000
- [ ] 1,000,000
> log₂(1,000,000) ≈ 20: each comparison discards half of the elements.
```

```quiz
Which condition is required to use binary search?
- [ ] The array has no duplicates
- [x] The array is sorted
- [ ] The array has fewer than 1,000 elements
> Without order, comparing with the middle element does not let us discard a half.
```

```quiz
Binary search looks for 5 in `{2, 5, 8, 12, 16, 23}`. The middle element compared first is 8. What happens next?
- [ ] The search continues in the right half
- [x] The search continues in the left half
- [ ] The value is declared absent
- [ ] The whole array is scanned linearly
> 5 is smaller than 8, so the candidates can only be in the left half.
```

```quiz
You must search for a value only once in an unsorted array of 1,000,000 elements. What is the cheapest approach?
- [ ] Sort the array, then use binary search
- [x] Use linear search
- [ ] Use binary search directly
- [ ] Copy the array first
> Linear search costs O(n); sorting costs O(n log n), which is more than a single scan.
```

```flashcard
When can you use binary search, and what does it cost?
---
When the data is sorted and stored in an array. It costs O(log n): each comparison discards half of the remaining elements.
```

```flashcard
When does sorting first, in order to search faster, pay off?
---
Only if you search several times: the cost of sorting is paid once and shared by all the searches.
```
