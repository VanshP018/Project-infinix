export const questionPool = [
  {
    id: "q1",
    title: "Sum of Two Numbers",
    description: "Write a function that takes two integers and returns their sum.",
    inputFormat: "Two integers A and B separated by space",
    outputFormat: "A single integer representing the sum of A and B",
    constraints: "1 <= A, B <= 10^9",
    examples: [
      {
        input: "2 3",
        output: "5"
      },
      {
        input: "100 200",
        output: "300"
      }
    ]
  },
  {
    id: "q2",
    title: "Palindrome Check",
    description: "Check whether a given string is a palindrome.",
    inputFormat: "A single string S",
    outputFormat: "Print 'YES' if palindrome else 'NO'",
    constraints: "1 <= |S| <= 1000",
    examples: [
      {
        input: "racecar",
        output: "YES"
      },
      {
        input: "hello",
        output: "NO"
      }
    ]
  },
  {
    id: "q3",
    title: "Fibonacci Number",
    description: "Return the Nth Fibonacci number.",
    inputFormat: "An integer N",
    outputFormat: "The Nth Fibonacci number",
    constraints: "0 <= N <= 50",
    examples: [
      {
        input: "5",
        output: "5"
      },
      {
        input: "10",
        output: "55"
      }
    ]
  }
];
