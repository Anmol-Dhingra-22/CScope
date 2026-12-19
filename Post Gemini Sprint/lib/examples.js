// Guided examples and practice questions.
(() => {
  "use strict";

  const examples = [
    { id: "pointers", title: "Follow the pointer", file: "pointers.c", topic: "Pointers", level: "Start here", minutes: 3, description: "One address. Two ways to change a value. Watch what happens when a pointer finds a new home.", goal: "See why *p changes the value at an address, while p = &y changes the address itself.", code: `#include <stdio.h>

int main() {
    int x = 10;
    int y = 20;
    int *p = &x;

    *p = 15;
    p = &y;
    *p = *p + 5;

    printf("x = %d, y = %d\\n", x, y);
    return 0;
}` },
    { id: "double", title: "A pointer to a pointer", file: "double_pointer.c", topic: "Pointers", level: "Next step", minutes: 4, description: "Follow two levels of indirection and see how **r reaches an ordinary integer.", goal: "Trace r → p → x. Assigning *r changes p, not r.", code: `#include <stdio.h>

int main() {
    int x = 8;
    int y = 18;
    int *p = &x;
    int *q = &y;
    int **r = &p;

    *r = q;
    **r = 25;
    printf("x = %d, y = %d\\n", x, y);
    return 0;
}` },
    { id: "strings", title: "Strings are memory, too", file: "strings.c", topic: "Strings", level: "Foundation", minutes: 3, description: "Meet the invisible character that tells C where a string ends.", goal: "Inspect each character and the null terminator. A char takes one byte.", code: `#include <stdio.h>

int main() {
    char word[] = "Goa";
    char *p = word;

    word[0] = 'G';
    p++;
    *p = 'O';

    printf("%s\\n", word);
    return 0;
}` },
    { id: "arrays", title: "Walk through an array", file: "arrays.c", topic: "Arrays", level: "Foundation", minutes: 4, description: "Move a pointer one element at a time and connect indexing to addresses.", goal: "An int pointer moves four bytes when incremented in our memory model.", code: `#include <stdio.h>

int main() {
    int marks[3] = {8, 12, 16};
    int *p = marks;
    int total = 0;

    for (int i = 0; i < 3; i++) {
        total += *p;
        p++;
    }

    printf("Total = %d\\n", total);
    return 0;
}` },
    { id: "structures", title: "Inside a structure", file: "structures.c", topic: "Structures", level: "Next step", minutes: 4, description: "Group values in a struct, then access its members through a pointer.", goal: "Compare student.score with ptr->score. Both refer to the same member.", code: `#include <stdio.h>

struct Student {
    int id;
    int score;
};

int main() {
    struct Student student = {101, 8};
    struct Student *ptr = &student;

    ptr->score = 10;
    printf("Score = %d\\n", student.score);
    return 0;
}` },
    { id: "heap", title: "Make room on the heap", file: "heap.c", topic: "Heap", level: "Next step", minutes: 4, description: "Allocate memory, put a value inside it, and free it when you are done.", goal: "The pointer lives on the stack. Its target lives on the heap. free() does not reset the pointer.", code: `#include <stdio.h>
#include <stdlib.h>

int main() {
    int *p = malloc(sizeof(int));
    *p = 42;

    printf("Value = %d\\n", *p);
    free(p);
    p = NULL;

    return 0;
}` },
    { id: "functions", title: "Step into a function", file: "functions.c", topic: "Functions", level: "Next step", minutes: 4, description: "Compare a copied argument with a pointer to the caller’s variable.", goal: "Watch a new frame appear. Changing a parameter changes its copy; dereferencing a pointer changes the caller’s object.", code: `#include <stdio.h>

int add(int a, int b) {
    int result = a + b;
    return result;
}

void increment(int *value) {
    *value = *value + 1;
}

int main(void) {
    int x = 10;
    int total = add(x, 5);
    increment(&x);
    printf("x = %d, total = %d\\n", x, total);
    return 0;
}` },
    { id: "recursion", title: "Follow recursive calls", file: "factorial.c", topic: "Functions", level: "Go deeper", minutes: 5, description: "See each factorial call get its own parameter and stack frame.", goal: "Follow the calls down to the base case, then watch return values travel back up the stack.", code: `#include <stdio.h>

int factorial(int n) {
    if (n <= 1) {
        return 1;
    }
    return n * factorial(n - 1);
}

int main(void) {
    int result = factorial(4);
    printf("Factorial = %d\\n", result);
    return 0;
}` }
  ];
  const questions = [
    {
      title: "A change of address",
      topic: "Pointers",
      code: "int x = 10, y = 20;\nint *p = &x;\np = &y;\n*p = 30;",
      question: "What are x and y after these statements?",
      options: ["x = 30, y = 20", "x = 10, y = 30", "x = 30, y = 30"],
      answer: 1,
      explanation: "p = &y redirects p to y. *p = 30 then writes to y. x is untouched.",
      example: "pointers"
    },
    {
      title: "The invisible character",
      topic: "Strings",
      code: 'char word[] = "Goa";',
      question: "How many bytes does this array occupy?",
      options: ["3 bytes", "4 bytes", "8 bytes"],
      answer: 1,
      explanation: "G, o, a and the null terminator \\0 each occupy one byte.",
      example: "strings"
    },
    {
      title: "One step, how many bytes?",
      topic: "Arrays",
      code: "int a[3] = {8, 12, 16};\nint *p = a;\np++;",
      question: "With four-byte ints, how far did p move?",
      options: ["1 byte", "4 bytes", "8 bytes"],
      answer: 1,
      explanation: "Pointer arithmetic moves by the size of the pointed-to type. One int is four bytes in this model.",
      example: "arrays"
    },
    {
      title: "Freed, but not forgotten",
      topic: "Heap",
      code: "int *p = malloc(sizeof(int));\n*p = 42;\nfree(p);",
      question: "What does p contain immediately after free(p)?",
      options: ["NULL", "The old address (a dangling pointer)", "The integer 42"],
      answer: 1,
      explanation: "free releases the allocation. It does not change p. Set p = NULL before trying to use it again.",
      example: "heap"
    },
    {
      title: "Two levels deep",
      topic: "Pointers",
      code: "int x = 8, y = 18;\nint *p = &x, *q = &y;\nint **r = &p;\n*r = q;",
      question: "Which variable does p now point to?",
      options: ["x", "y", "r"],
      answer: 1,
      explanation: "*r refers to p. Assigning q to *r copies the address stored in q into p, so p now points to y.",
      example: "double"
    }
  ];

  Object.assign(CScope, { examples, questions });
})();
