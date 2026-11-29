import { A, V, P } from "./helpers";

export const linked = [
A({
 slug: "reverse-linked-list", title: "Reverse Linked List", category: "Linked Lists", level: "Core",
 summary: "Re-point each node's next pointer using prev / curr / next in a single pass.",
 cx: ["O(n)", "O(n)", "O(n)", "O(1)"],
 overview: "Reversing a singly linked list means flipping every next pointer so the old tail becomes the head. The iterative version walks the list once while carrying three references; the recursive version reverses the tail first and then fixes the head.",
 why: "Pointer rewiring is the base skill behind palindrome checks, reorder-list, k-group reversal, and adding numbers stored in reverse order.",
 realWorld: "Undo stacks, reversing a playlist or history in place, and splicing segments inside memory-pool allocators.",
 intuition: "Walk down a one-way street and turn every sign around as you pass it. Just remember where the next sign is BEFORE you turn the current one.",
 invariant: "prev is the head of the already-reversed prefix; curr is the head of the untouched remainder.",
 brute: ["Copy values into an array/stack and rewrite the list, or build a new list.", "O(n) time, O(n) space"],
 opt: ["Iteratively save next, point curr.next to prev, then advance prev and curr.", "O(n) time, O(1) space", "Each node is rewired exactly once and no node is lost because next is saved first."],
 patterns: ["Reverse a whole list or a sub-range", "Reverse the second half (palindrome / reorder)", "Reverse in groups", "Digit-by-digit arithmetic on lists"],
 variants: [
  V("Iterative full reversal", "Three-pointer loop with prev = null at the start.", "Default approach with O(1) space.", "O(n) time, O(1) space", [P("Reverse Linked List", "Easy", "The base case.")]),
  V("Recursive reversal", "Reverse the rest, then make head.next.next = head and head.next = null.", "Practice thinking recursively on lists.", "O(n) time, O(n) stack", [P("Reverse Linked List", "Easy", "Solve it again recursively."), P("Palindrome Linked List", "Easy", "Reverse the second half and compare.")]),
  V("Reverse a sub-range [left, right]", "Walk to the node before left, then perform right-left head-insertions.", "Reverse only part of the list.", "O(n) time, O(1) space", [P("Reverse Linked List II", "Medium", "Head-insertion inside a range.")]),
  V("Reverse + merge (reorder)", "Find the middle, reverse the second half, interleave the halves.", "L0, Ln, L1, Ln-1 ordering.", "O(n) time, O(1) space", [P("Reorder List", "Medium", "Middle + reverse + merge combined.")]),
  V("Arithmetic on reversed lists", "Reverse (or use a stack) to align digits when the most significant digit comes first.", "Add numbers stored as lists.", "O(n)", [P("Add Two Numbers II", "Medium", "Reverse or use stacks."), P("Add Two Numbers", "Medium", "Digits already least-significant first.")]),
  V("Swap in pairs", "Reverse every group of size 2 by relinking with a dummy head.", "Pairwise swaps without changing values.", "O(n) time, O(1) space", [P("Swap Nodes in Pairs", "Medium", "The k = 2 special case.")]),
 ],
 mistakes: ["Overwriting curr.next before saving it.", "Forgetting to null the old head's next (creates a cycle).", "Returning head instead of prev."],
 revision: ["Save next, flip, advance.", "Return prev.", "Dummy node simplifies head edge cases.", "Palindrome list: middle, reverse half, compare."],
 java: `ListNode reverseList(ListNode head) {
    ListNode prev = null, curr = head;
    while (curr != null) {
        ListNode next = curr.next;   // save before overwriting
        curr.next = prev;
        prev = curr;
        curr = next;
    }
    return prev;
}`,
 python: `def reverse_list(head):
    prev, curr = None, head
    while curr:
        nxt = curr.next          # save before overwriting
        curr.next = prev
        prev, curr = curr, nxt
    return prev`,
}),
A({
 slug: "cycle-detection", title: "Cycle Detection (Floyd)", category: "Linked Lists", level: "Core",
 summary: "A slow and a fast pointer meet inside a cycle; resetting one finds the entry node.",
 cx: ["O(n)", "O(n)", "O(n)", "O(1)"],
 overview: "Floyd's tortoise-and-hare moves one pointer one step and the other two steps. If the structure has a cycle they must meet; if not, the fast pointer reaches the end. A second phase finds where the cycle begins. The same idea works on any function f(x) that maps values to values.",
 why: "A visited-set solution needs O(n) memory. Floyd uses O(1) memory and also gives the cycle length and entry.",
 realWorld: "Detecting infinite loops in state machines, repeated values in pseudo-random generators, and corrupted linked structures in memory.",
 intuition: "On a circular track the faster runner laps the slower one, so they must meet. After they meet, the distance from the head to the cycle entry equals the distance from the meeting point to the entry (going around).",
 invariant: "The gap between fast and slow shrinks by one each step once both are inside the cycle.",
 brute: ["Store visited nodes in a hash set and stop on repetition.", "O(n) time, O(n) space"],
 opt: ["Advance slow by 1, fast by 2; if they meet there is a cycle; then move one pointer to head and step both by 1 until they meet at the entry.", "O(n) time, O(1) space", "If the head is a steps from the entry and the meeting point is b steps past the entry, then a ≡ (cycle length − b) (mod cycle length), so both pointers reach the entry together."],
 patterns: ["Does a cycle exist", "Find where the cycle starts", "Find the duplicate number in [1..n]", "Detect an eventually repeating sequence"],
 variants: [
  V("Detect a cycle", "Fast/slow meeting means a cycle exists.", "Boolean check.", "O(n) time, O(1) space", [P("Linked List Cycle", "Easy", "The base detection.")]),
  V("Find the cycle entry", "After the meeting, restart one pointer at head and move both one step at a time.", "Return the node where the loop begins.", "O(n) time, O(1) space", [P("Linked List Cycle II", "Medium", "Phase two finds the entry.")]),
  V("Cycle on an implicit graph (f(x))", "Treat array values as next pointers; a duplicate means two indices point to the same next.", "Duplicate number without modifying the array.", "O(n) time, O(1) space", [P("Find the Duplicate Number", "Medium", "Array as a functional graph.")]),
  V("Cycle length / eventual repetition", "After the meeting, count steps to return to the same node; or detect values that loop forever.", "Happy numbers, repeating sequences.", "O(n)", [P("Happy Number", "Easy", "Detect a loop in digit-square sums."), P("Circular Array Loop", "Medium", "Cycle detection with direction constraints.")]),
  V("Middle / nth node with speed ratios", "A 2x pointer lands at the middle when the other reaches the end; a lead of n gives the nth from the end.", "Find the middle or nth from the end in one pass.", "O(n) time, O(1) space", [P("Middle of the Linked List", "Easy", "Fast/slow gives the middle."), P("Remove Nth Node From End of List", "Medium", "Lead pointer with gap n.")]),
  V("Intersection of two lists", "Switch heads at the end so both pointers travel equal total distance and meet at the intersection.", "First shared node of two lists.", "O(n + m) time, O(1) space", [P("Intersection of Two Linked Lists", "Easy", "Equalize path lengths by switching heads.")]),
 ],
 mistakes: ["Dereferencing fast.next.next without null checks.", "Starting both pointers differently and breaking the entry proof.", "Moving the head pointer in phase two instead of a fresh copy."],
 revision: ["slow +1, fast +2, check fast and fast.next.", "Meet => cycle; reset one to head to find entry.", "Arrays can be functional graphs.", "Switch heads to find intersections."],
 java: `ListNode detectCycle(ListNode head) {
    ListNode slow = head, fast = head;
    while (fast != null && fast.next != null) {
        slow = slow.next;
        fast = fast.next.next;
        if (slow == fast) {
            ListNode p = head;
            while (p != slow) { p = p.next; slow = slow.next; }
            return p;               // cycle entry
        }
    }
    return null;
}`,
 python: `def detect_cycle(head):
    slow = fast = head
    while fast and fast.next:
        slow, fast = slow.next, fast.next.next
        if slow is fast:
            p = head
            while p is not slow:
                p, slow = p.next, slow.next
            return p                # cycle entry
    return None`,
}),
A({
 slug: "merge-linked-lists", title: "Merge Linked Lists", category: "Linked Lists", level: "Core",
 summary: "Merge sorted lists with a dummy head, and extend to k lists with a heap or divide and conquer.",
 cx: ["O(n)", "O(n)", "O(n log k)", "O(1)"],
 overview: "Merging two sorted lists repeatedly picks the smaller head and appends it to the output, using a dummy node to avoid special-casing the first element. For k lists you either use a min-heap of heads or merge pairs in rounds (divide and conquer). The same merge step powers merge sort on a list.",
 why: "Merging is the key primitive of merge sort and of combining sorted streams without loading everything into memory.",
 realWorld: "Combining sorted shards from a distributed database, external sorting, and merging timelines in a feed.",
 intuition: "Two sorted stacks of cards: always take the smaller top card. With k stacks, a small tournament (heap) tells you which top is smallest.",
 invariant: "Everything already attached to the output tail is final and sorted; the remaining heads are the only candidates.",
 brute: ["Dump all values into an array, sort, rebuild a list.", "O(N log N) time, O(N) space"],
 opt: ["Two lists: pointer merge. k lists: heap of k heads (O(N log k)) or pairwise merge rounds.", "O(N) for two lists, O(N log k) for k", "Each output node requires one comparison among at most k heads, and a heap yields the smallest in O(log k)."],
 patterns: ["Merge two sorted sequences", "Merge k sorted streams", "Sort a linked list (merge sort)", "Partition a list around a value"],
 variants: [
  V("Merge two sorted lists", "Dummy head and tail pointer; append the smaller node.", "Base merge step.", "O(n + m) time, O(1) space", [P("Merge Two Sorted Lists", "Easy", "The foundational merge.")]),
  V("Merge k sorted lists (heap)", "Push each list head into a min-heap; pop the smallest and push its next.", "Streams of unknown count.", "O(N log k)", [P("Merge k Sorted Lists", "Hard", "Heap or divide and conquer.")]),
  V("Divide-and-conquer merge", "Merge lists in pairs each round until one remains.", "Avoid heap overhead; same complexity.", "O(N log k)", [P("Merge k Sorted Lists", "Hard", "Implement pairwise rounds."), P("Sort List", "Medium", "Merge sort on a list: split at middle then merge.")]),
  V("Merge sort on a linked list", "Split with slow/fast, sort halves, merge. O(1) extra space with the bottom-up version.", "Sort a list in O(n log n).", "O(n log n) time", [P("Sort List", "Medium", "Top-down or bottom-up merge sort.")]),
  V("Partition / interleave lists", "Build two dummy chains by a predicate and stitch them together.", "Stable partition or odd/even split.", "O(n) time, O(1) space", [P("Partition List", "Medium", "Two dummy lists then join."), P("Odd Even Linked List", "Medium", "Interleave by position.")]),
  V("Insertion into a sorted list", "Walk with a dummy head to find the insertion point for each node.", "Insertion sort on a list.", "O(n²) time", [P("Insertion Sort List", "Medium", "Find the position then splice.")]),
  V("Remove duplicates in sorted list", "Compare neighbors and relink; use a dummy head when the head itself may be removed.", "Dedup while merging or standalone.", "O(n) time, O(1) space", [P("Remove Duplicates from Sorted List II", "Medium", "Drop every duplicated value entirely.")]),
 ],
 mistakes: ["Forgetting to append the leftover non-empty list.", "No dummy head, causing bugs on the first node.", "Heap compare function on ListNode missing in Java."],
 revision: ["Dummy head + tail pointer.", "Attach the leftover list at the end.", "k lists: heap or pairwise merge.", "Sort List = split, sort, merge."],
 java: `ListNode mergeTwoLists(ListNode a, ListNode b) {
    ListNode dummy = new ListNode(0), tail = dummy;
    while (a != null && b != null) {
        if (a.val <= b.val) { tail.next = a; a = a.next; }
        else                { tail.next = b; b = b.next; }
        tail = tail.next;
    }
    tail.next = (a != null) ? a : b;   // leftover
    return dummy.next;
}`,
 python: `def merge_two_lists(a, b):
    dummy = tail = ListNode(0)
    while a and b:
        if a.val <= b.val:
            tail.next, a = a, a.next
        else:
            tail.next, b = b, b.next
        tail = tail.next
    tail.next = a or b           # leftover
    return dummy.next`,
}),
A({
 slug: "reverse-k-group", title: "Reverse Nodes in K-Group", category: "Linked Lists", level: "Advanced",
 summary: "Reverse every block of k nodes in place, leaving a short final block untouched.",
 cx: ["O(n)", "O(n)", "O(n)", "O(1)"],
 overview: "Group reversal splits the list into consecutive blocks of k nodes, reverses each block, and reconnects it to the previous block's tail and the next block's head. If fewer than k nodes remain, the tail stays as is. It combines three skills: counting ahead, reversing a segment, and splicing it back.",
 why: "It is the standard stress test for pointer discipline and appears constantly in senior interviews. It also generalizes to 'reverse alternating blocks' and 'rotate'.",
 realWorld: "Block-wise reordering of packet buffers and chunked data transformations.",
 intuition: "Check there are k nodes ahead; if so, reverse exactly those k nodes, then plug the reversed chunk between the previous chunk's tail and the remainder.",
 invariant: "groupPrev always points at the last node of the processed, correctly linked prefix.",
 brute: ["Copy values into an array, reverse chunks, rewrite values.", "O(n) time, O(n) space (and values may be immutable)"],
 opt: ["For each block: find the k-th node, reverse k nodes with the standard loop, reconnect with groupPrev, advance groupPrev to the old group head.", "O(n) time, O(1) space", "Every node is touched a constant number of times: once to count, once to reverse."],
 patterns: ["Block-wise reversal", "Rotate / reorder by chunks", "Swap in pairs (k=2)", "Reverse alternate groups"],
 variants: [
  V("Reverse every k nodes, keep the tail short", "Skip reversal if fewer than k nodes remain.", "Standard problem.", "O(n) time, O(1) space", [P("Reverse Nodes in k-Group", "Hard", "The canonical problem.")]),
  V("Pairwise swap (k = 2)", "Special case with a simpler loop.", "Warm-up.", "O(n) time", [P("Swap Nodes in Pairs", "Medium", "k = 2 specialization.")]),
  V("Reverse tail too (reverse short final group)", "Skip the count check so the last short block is also reversed.", "Variants asked as follow-ups.", "O(n)", [P("Reverse Linked List II", "Medium", "Reverse a range with the same splice logic.")]),
  V("Rotate / rearrange by position", "Find the length, locate the new tail, and relink rather than reverse.", "Rotation of the list.", "O(n) time, O(1) space", [P("Rotate List", "Medium", "Make it circular, then cut at the new tail.")]),
  V("Alternate-group transformations", "Reverse some groups and just pass over others.", "Interview follow-up variants.", "O(n)", [P("Reverse Nodes in Even Length Groups", "Medium", "Group sizes grow 1, 2, 3, ... and only even groups reverse.", "reverse-nodes-in-even-length-groups")]),
 ],
 mistakes: ["Reversing a short final group.", "Losing the connection between consecutive groups.", "Not saving the next group's head before reversing."],
 revision: ["Count k ahead first.", "Reverse k nodes, then reconnect both ends.", "groupPrev = old group head after reversing.", "Use a dummy head."],
 java: `ListNode reverseKGroup(ListNode head, int k) {
    ListNode dummy = new ListNode(0, head), groupPrev = dummy;
    while (true) {
        ListNode kth = groupPrev;
        for (int i = 0; i < k && kth != null; i++) kth = kth.next;
        if (kth == null) break;                   // fewer than k left
        ListNode groupNext = kth.next;
        ListNode prev = groupNext, curr = groupPrev.next;
        while (curr != groupNext) {               // reverse the block
            ListNode nxt = curr.next;
            curr.next = prev; prev = curr; curr = nxt;
        }
        ListNode oldHead = groupPrev.next;
        groupPrev.next = kth;
        groupPrev = oldHead;
    }
    return dummy.next;
}`,
 python: `def reverse_k_group(head, k):
    dummy = ListNode(0, head)
    group_prev = dummy
    while True:
        kth = group_prev
        for _ in range(k):
            kth = kth.next if kth else None
        if not kth:
            break                              # fewer than k left
        group_next = kth.next
        prev, curr = group_next, group_prev.next
        while curr is not group_next:          # reverse the block
            curr.next, prev, curr = prev, curr, curr.next
        old_head = group_prev.next
        group_prev.next = kth
        group_prev = old_head
    return dummy.next`,
}),
];
