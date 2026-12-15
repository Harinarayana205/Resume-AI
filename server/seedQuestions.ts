export interface TestCase {
  input: string;
  expectedOutput: string;
}

export interface Question {
  id: string;
  skillName: string;
  category: string;
  skillType: 'programming' | 'technical';
  difficulty: 'easy' | 'medium' | 'hard';
  title: string;
  questionText: string;
  description: string;
  options: string[];
  correctAnswer: string;
  inputFormat?: string;
  outputFormat?: string;
  sampleInput?: string;
  sampleOutput?: string;
  explanation?: string;
  hiddenTestCases: TestCase[];
  active: boolean;
}

interface RawQuestionSeed {
  id: string;
  skillName: string;
  category?: string;
  skillType: 'programming' | 'technical';
  difficulty: 'easy' | 'medium' | 'hard';
  title: string;
  description: string;
  options: string[];
  correctAnswer: string;
  inputFormat?: string;
  outputFormat?: string;
  sampleInput?: string;
  sampleOutput?: string;
  explanation?: string;
  hiddenTestCases: TestCase[];
}

const RAW_QUESTIONS: RawQuestionSeed[] = [
  // ===================== CORE PROGRAMMING & ALGORITHMS (Q1 - Q36) =====================
  {
    id: 'Q1',
    skillName: 'Python',
    category: 'Programming & Algorithms',
    skillType: 'programming',
    difficulty: 'easy',
    title: 'Sum of Even Numbers in a List',
    description: 'Read a space-separated list of integers from standard input. Compute and print the sum of all even integers. If there are no even numbers, print 0.',
    options: ['12', '9', '21', '0'],
    correctAnswer: '12',
    inputFormat: 'A single line containing integers separated by space (e.g. "1 2 3 4 5 6")',
    outputFormat: 'Print the integer sum to stdout',
    sampleInput: '1 2 3 4 5 6',
    sampleOutput: '12',
    explanation: 'The even numbers are 2, 4, 6. Sum = 12.',
    hiddenTestCases: [
      { input: '1 2 3 4 5 6', expectedOutput: '12' },
      { input: '1 3 5 7 9', expectedOutput: '0' },
      { input: '2 4 8 10 -2', expectedOutput: '22' },
      { input: '0 100 200', expectedOutput: '300' }
    ]
  },
  {
    id: 'Q2',
    skillName: 'Python',
    category: 'Programming & Algorithms',
    skillType: 'programming',
    difficulty: 'easy',
    title: 'Reverse Words in a Sentence',
    description: 'Given a sentence from standard input, print the words in reverse order separated by a single space.',
    options: ['python from world hello', 'olleh dlrow morf nohtyp', 'hello world python from', 'from python hello world'],
    correctAnswer: 'python from world hello',
    inputFormat: 'A single line containing words separated by space',
    outputFormat: 'The sentence with words in reversed order',
    sampleInput: 'hello world from python',
    sampleOutput: 'python from world hello',
    explanation: 'Reverse word list ["hello", "world", "from", "python"] -> ["python", "from", "world", "hello"]',
    hiddenTestCases: [
      { input: 'hello world from python', expectedOutput: 'python from world hello' },
      { input: 'code quality matters', expectedOutput: 'matters quality code' },
      { input: 'singleword', expectedOutput: 'singleword' },
      { input: 'AI builds trust in hiring', expectedOutput: 'hiring in trust builds AI' }
    ]
  },
  {
    id: 'Q3',
    skillName: 'Python',
    category: 'Programming & Algorithms',
    skillType: 'programming',
    difficulty: 'easy',
    title: 'Count Vowel Frequencies',
    description: 'Read a string from standard input. Count the total number of vowels (a, e, i, o, u - case insensitive) and print the integer count.',
    options: ['10', '8', '12', '6'],
    correctAnswer: '10',
    inputFormat: 'A string on a single line',
    outputFormat: 'Total vowel count as an integer',
    sampleInput: 'Resume Verification AI',
    sampleOutput: '10',
    explanation: 'Count all occurrences of a, e, i, o, u ignoring case.',
    hiddenTestCases: [
      { input: 'Resume Verification AI', expectedOutput: '10' },
      { input: 'rhythm crypt fly', expectedOutput: '0' },
      { input: 'AEIOU aeiou', expectedOutput: '10' },
      { input: 'Automated Skill Check', expectedOutput: '8' }
    ]
  },
  {
    id: 'Q4',
    skillName: 'Python',
    category: 'Programming & Algorithms',
    skillType: 'programming',
    difficulty: 'easy',
    title: 'Find Second Largest Distinct Number',
    description: 'Read a line of space-separated integers from standard input. Find and print the second largest distinct integer. If no second largest exists, print -1.',
    options: ['15', '20', '10', '-1'],
    correctAnswer: '15',
    inputFormat: 'Space-separated integers on a single line',
    outputFormat: 'Second largest distinct integer or -1',
    sampleInput: '10 20 15 20 5',
    sampleOutput: '15',
    explanation: 'Distinct sorted values are 5, 10, 15, 20. The second largest is 15.',
    hiddenTestCases: [
      { input: '10 20 15 20 5', expectedOutput: '15' },
      { input: '7 7 7', expectedOutput: '-1' },
      { input: '1 2', expectedOutput: '1' },
      { input: '-10 -5 -20 -5', expectedOutput: '-10' }
    ]
  },
  {
    id: 'Q5',
    skillName: 'Python',
    category: 'Programming & Algorithms',
    skillType: 'programming',
    difficulty: 'easy',
    title: 'Factorial of a Non-Negative Integer',
    description: 'Read a single non-negative integer N (0 <= N <= 12) from standard input and print N! (N factorial).',
    options: ['120', '24', '720', '60'],
    correctAnswer: '120',
    inputFormat: 'Single integer N',
    outputFormat: 'Factorial of N',
    sampleInput: '5',
    sampleOutput: '120',
    explanation: '5! = 5 * 4 * 3 * 2 * 1 = 120.',
    hiddenTestCases: [
      { input: '5', expectedOutput: '120' },
      { input: '0', expectedOutput: '1' },
      { input: '1', expectedOutput: '1' },
      { input: '6', expectedOutput: '720' }
    ]
  },
  {
    id: 'Q6',
    skillName: 'Python',
    category: 'Programming & Algorithms',
    skillType: 'programming',
    difficulty: 'medium',
    title: 'Two Sum Target Indices',
    description: 'Read two lines from standard input. Line 1: space-separated integers. Line 2: target integer. Find two numbers in the list that add up to target and print their 0-based indices separated by space in ascending order.',
    options: ['0 1', '1 2', '0 3', '1 3'],
    correctAnswer: '0 1',
    inputFormat: 'Line 1: space-separated integers. Line 2: target integer.',
    outputFormat: 'Two 0-based indices separated by space',
    sampleInput: '2 7 11 15\n9',
    sampleOutput: '0 1',
    explanation: 'nums[0] + nums[1] = 2 + 7 = 9.',
    hiddenTestCases: [
      { input: '2 7 11 15\n9', expectedOutput: '0 1' },
      { input: '3 2 4\n6', expectedOutput: '1 2' },
      { input: '3 3\n6', expectedOutput: '0 1' },
      { input: '10 20 30 40 50\n70', expectedOutput: '1 4' }
    ]
  },
  {
    id: 'Q7',
    skillName: 'Python',
    category: 'Programming & Algorithms',
    skillType: 'programming',
    difficulty: 'medium',
    title: 'Balanced Brackets Validator',
    description: 'Read a string containing only characters "(", ")", "{", "}", "[" and "]". Determine if the input string has valid matching and properly nested brackets. Print "VALID" or "INVALID".',
    options: ['VALID', 'INVALID', 'TRUE', 'FALSE'],
    correctAnswer: 'VALID',
    inputFormat: 'A single bracket string on one line',
    outputFormat: 'VALID or INVALID',
    sampleInput: '{[()]}',
    sampleOutput: 'VALID',
    explanation: 'Every opening bracket is closed in the proper LIFO order.',
    hiddenTestCases: [
      { input: '{[()]}', expectedOutput: 'VALID' },
      { input: '([)]', expectedOutput: 'INVALID' },
      { input: '()[]{}', expectedOutput: 'VALID' },
      { input: '(((', expectedOutput: 'INVALID' }
    ]
  },
  {
    id: 'Q8',
    skillName: 'Python',
    category: 'Programming & Algorithms',
    skillType: 'programming',
    difficulty: 'medium',
    title: 'First Non-Repeating Character Index',
    description: 'Read a lowercase string from standard input and print the 0-based index of its first non-repeating character. If every character repeats, print -1.',
    options: ['2', '0', '1', '-1'],
    correctAnswer: '2',
    inputFormat: 'A single lowercase word',
    outputFormat: '0-based integer index or -1',
    sampleInput: 'loveleetcode',
    sampleOutput: '2',
    explanation: 'l and o repeat; v at index 2 is the first non-repeating character.',
    hiddenTestCases: [
      { input: 'loveleetcode', expectedOutput: '2' },
      { input: 'leetcode', expectedOutput: '0' },
      { input: 'aabb', expectedOutput: '-1' },
      { input: 'z', expectedOutput: '0' }
    ]
  },
  {
    id: 'Q9',
    skillName: 'Python',
    category: 'Programming & Algorithms',
    skillType: 'programming',
    difficulty: 'medium',
    title: 'Maximum Subarray Sum (Kadane Algorithm)',
    description: 'Read a space-separated list of integers (positive and negative) from standard input. Find the contiguous subarray which has the largest sum and print that sum.',
    options: ['6', '4', '5', '7'],
    correctAnswer: '6',
    inputFormat: 'Space-separated integers on one line',
    outputFormat: 'Maximum contiguous subarray sum',
    sampleInput: '-2 1 -3 4 -1 2 1 -5 4',
    sampleOutput: '6',
    explanation: 'Subarray [4, -1, 2, 1] has the maximum sum = 6.',
    hiddenTestCases: [
      { input: '-2 1 -3 4 -1 2 1 -5 4', expectedOutput: '6' },
      { input: '1', expectedOutput: '1' },
      { input: '5 4 -1 7 8', expectedOutput: '23' },
      { input: '-5 -2 -9', expectedOutput: '-2' }
    ]
  },
  {
    id: 'Q10',
    skillName: 'Python',
    category: 'Programming & Algorithms',
    skillType: 'programming',
    difficulty: 'hard',
    title: 'Longest Consecutive Sequence Length',
    description: 'Read a space-separated list of unsorted integers from standard input. Find the length of the longest consecutive elements sequence in O(N) time and print the length.',
    options: ['4', '6', '3', '5'],
    correctAnswer: '4',
    inputFormat: 'Space-separated integers',
    outputFormat: 'Integer length of longest consecutive sequence',
    sampleInput: '100 4 200 1 3 2',
    sampleOutput: '4',
    explanation: 'The sequence [1, 2, 3, 4] has length 4.',
    hiddenTestCases: [
      { input: '100 4 200 1 3 2', expectedOutput: '4' },
      { input: '0 3 7 2 5 8 4 6 0 1', expectedOutput: '9' },
      { input: '10 20 30', expectedOutput: '1' },
      { input: '-5 -4 -3 10 11 12 13 14', expectedOutput: '5' }
    ]
  },
  {
    id: 'Q11',
    skillName: 'Python',
    category: 'Programming & Algorithms',
    skillType: 'programming',
    difficulty: 'hard',
    title: 'Merge Overlapping Intervals',
    description: 'Read space-separated intervals formatted as "start,end". Merge all overlapping intervals and print the merged intervals sorted by start time in the same format.',
    options: ['1,6 8,10 15,18', '1,3 2,6 8,10 15,18', '1,10 15,18', '1,18'],
    correctAnswer: '1,6 8,10 15,18',
    inputFormat: 'Space-separated start,end pairs',
    outputFormat: 'Merged space-separated start,end pairs',
    sampleInput: '1,3 2,6 8,10 15,18',
    sampleOutput: '1,6 8,10 15,18',
    explanation: '[1,3] and [2,6] overlap and merge into [1,6].',
    hiddenTestCases: [
      { input: '1,3 2,6 8,10 15,18', expectedOutput: '1,6 8,10 15,18' },
      { input: '1,4 4,5', expectedOutput: '1,5' },
      { input: '1,4 0,2 3,5', expectedOutput: '0,5' },
      { input: '6,8 1,9 2,4 4,7', expectedOutput: '1,9' }
    ]
  },
  {
    id: 'Q12',
    skillName: 'Python',
    category: 'Programming & Algorithms',
    skillType: 'programming',
    difficulty: 'hard',
    title: 'Trapping Rain Water Elevation',
    description: 'Read non-negative integers representing an elevation map where the width of each bar is 1. Compute and print how much water it can trap after raining.',
    options: ['6', '9', '4', '8'],
    correctAnswer: '6',
    inputFormat: 'Space-separated non-negative integers',
    outputFormat: 'Total units of trapped water',
    sampleInput: '0 1 0 2 1 0 1 3 2 1 2 1',
    sampleOutput: '6',
    explanation: '6 units of rain water are trapped between the elevation bars.',
    hiddenTestCases: [
      { input: '0 1 0 2 1 0 1 3 2 1 2 1', expectedOutput: '6' },
      { input: '4 2 0 3 2 5', expectedOutput: '9' },
      { input: '1 2 3 4', expectedOutput: '0' },
      { input: '5 0 5', expectedOutput: '5' }
    ]
  },

  // ===================== JAVASCRIPT & TYPESCRIPT (Q13 - Q22) =====================
  {
    id: 'Q13',
    skillName: 'JavaScript',
    category: 'Programming & Algorithms',
    skillType: 'programming',
    difficulty: 'easy',
    title: 'Find Maximum Number in Array',
    description: 'Read space-separated integers from standard input. Find and print the maximum value.',
    options: ['45', '12', '9', '3'],
    correctAnswer: '45',
    inputFormat: 'Space-separated integers',
    outputFormat: 'The maximum integer',
    sampleInput: '3 9 2 45 12',
    sampleOutput: '45',
    explanation: '45 is the largest value in the input.',
    hiddenTestCases: [
      { input: '3 9 2 45 12', expectedOutput: '45' },
      { input: '-10 -50 -2 -8', expectedOutput: '-2' },
      { input: '100', expectedOutput: '100' },
      { input: '0 0 1 0', expectedOutput: '1' }
    ]
  },
  {
    id: 'Q14',
    skillName: 'JavaScript',
    category: 'Programming & Algorithms',
    skillType: 'programming',
    difficulty: 'easy',
    title: 'Alphanumeric Palindrome Checker',
    description: 'Read a string from standard input. Check whether it reads the same backwards as forwards when considering only alphanumeric characters and ignoring case. Print "YES" or "NO".',
    options: ['YES', 'NO', 'TRUE', 'FALSE'],
    correctAnswer: 'YES',
    inputFormat: 'A single line string',
    outputFormat: 'YES or NO',
    sampleInput: 'Racecar',
    sampleOutput: 'YES',
    explanation: '"racecar" is a palindrome.',
    hiddenTestCases: [
      { input: 'Racecar', expectedOutput: 'YES' },
      { input: 'Hello', expectedOutput: 'NO' },
      { input: 'A man, a plan, a canal: Panama', expectedOutput: 'YES' },
      { input: '12321', expectedOutput: 'YES' }
    ]
  },
  {
    id: 'Q15',
    skillName: 'JavaScript',
    category: 'Programming & Algorithms',
    skillType: 'programming',
    difficulty: 'easy',
    title: 'Remove Duplicate Elements Preserving Order',
    description: 'Read space-separated integers from standard input. Remove duplicates while preserving the first-seen order and print them separated by a single space.',
    options: ['4 2 7 1', '1 2 4 7', '4 4 2 7 1', '2 4 7 1'],
    correctAnswer: '4 2 7 1',
    inputFormat: 'Space-separated integers',
    outputFormat: 'Space-separated unique integers in original order',
    sampleInput: '4 2 4 7 2 1',
    sampleOutput: '4 2 7 1',
    explanation: 'First occurrences are 4, 2, 7, 1.',
    hiddenTestCases: [
      { input: '4 2 4 7 2 1', expectedOutput: '4 2 7 1' },
      { input: '1 1 1 1', expectedOutput: '1' },
      { input: '10 20 30', expectedOutput: '10 20 30' },
      { input: '5 3 5 3 9', expectedOutput: '5 3 9' }
    ]
  },
  {
    id: 'Q16',
    skillName: 'JavaScript',
    category: 'Programming & Algorithms',
    skillType: 'programming',
    difficulty: 'medium',
    title: 'Flatten Arbitrarily Nested JSON Array',
    description: 'Read a JSON array from standard input which may contain nested arrays of numbers. Flatten it into a 1D list and print the comma-separated numbers (e.g. "1, 2, 3").',
    options: ['1, 2, 3, 4, 5', '[1, 2, 3, 4, 5]', '1 2 3 4 5', '1,2,3'],
    correctAnswer: '1, 2, 3, 4, 5',
    inputFormat: 'Valid JSON array e.g. [1, [2, [3, [4]], 5]]',
    outputFormat: 'Comma-and-space separated values',
    sampleInput: '[1, [2, [3, [4]], 5]]',
    sampleOutput: '1, 2, 3, 4, 5',
    explanation: 'All nested arrays are flattened to a single dimension.',
    hiddenTestCases: [
      { input: '[1, [2, [3, [4]], 5]]', expectedOutput: '1, 2, 3, 4, 5' },
      { input: '[[1, 2], [3, 4]]', expectedOutput: '1, 2, 3, 4' },
      { input: '[99]', expectedOutput: '99' },
      { input: '[10, [20, 30]]', expectedOutput: '10, 20, 30' }
    ]
  },
  {
    id: 'Q17',
    skillName: 'JavaScript',
    category: 'Programming & Algorithms',
    skillType: 'programming',
    difficulty: 'medium',
    title: 'Group Anagram Count',
    description: 'Read space-separated lowercase words from standard input. Group words that are anagrams of each other and print the total number of distinct anagram groups.',
    options: ['3', '2', '4', '6'],
    correctAnswer: '3',
    inputFormat: 'Space-separated lowercase words',
    outputFormat: 'Number of anagram groups',
    sampleInput: 'eat tea tan ate nat bat',
    sampleOutput: '3',
    explanation: 'Groups are ["eat","tea","ate"], ["tan","nat"], and ["bat"] -> 3 groups.',
    hiddenTestCases: [
      { input: 'eat tea tan ate nat bat', expectedOutput: '3' },
      { input: 'abc bca cab', expectedOutput: '1' },
      { input: 'dog cat bird', expectedOutput: '3' },
      { input: 'listen silent enlist google', expectedOutput: '2' }
    ]
  },
  {
    id: 'Q18',
    skillName: 'JavaScript',
    category: 'Programming & Algorithms',
    skillType: 'programming',
    difficulty: 'hard',
    title: 'LRU Cache Operations Simulator',
    description: 'Simulate an LRU cache with capacity on Line 1 and comma-separated operations ("SET k v" or "GET k") on Line 2. Print the results of all GET operations separated by space ("-1" if key not found).',
    options: ['10 -1 30', '10 20 30', '-1 -1 30', '10 20 -1'],
    correctAnswer: '10 -1 30',
    inputFormat: 'Line 1: capacity. Line 2: comma-separated SET/GET commands.',
    outputFormat: 'Space-separated GET outputs',
    sampleInput: '2\nSET 1 10, SET 2 20, GET 1, SET 3 30, GET 2, GET 3',
    sampleOutput: '10 -1 30',
    explanation: 'Key 2 is evicted when key 3 is inserted because key 1 was recently accessed.',
    hiddenTestCases: [
      { input: '2\nSET 1 10, SET 2 20, GET 1, SET 3 30, GET 2, GET 3', expectedOutput: '10 -1 30' },
      { input: '1\nSET 5 50, GET 5, SET 6 60, GET 5, GET 6', expectedOutput: '50 -1 60' },
      { input: '3\nSET 1 1, SET 2 2, SET 3 3, GET 1, SET 4 4, GET 2, GET 4', expectedOutput: '1 -1 4' }
    ]
  },

  // ===================== JAVA, C++, SQL (Q19 - Q30) =====================
  {
    id: 'Q19',
    skillName: 'Java',
    category: 'Programming & Algorithms',
    skillType: 'programming',
    difficulty: 'easy',
    title: 'Check Prime Number',
    description: 'Read a single integer N from standard input. Print "PRIME" if N is a prime number, otherwise print "NOT_PRIME".',
    options: ['PRIME', 'NOT_PRIME', 'COMPOSITE', 'INVALID'],
    correctAnswer: 'PRIME',
    inputFormat: 'A single integer N',
    outputFormat: 'PRIME or NOT_PRIME',
    sampleInput: '29',
    sampleOutput: 'PRIME',
    explanation: '29 has no divisors other than 1 and 29.',
    hiddenTestCases: [
      { input: '29', expectedOutput: 'PRIME' },
      { input: '1', expectedOutput: 'NOT_PRIME' },
      { input: '15', expectedOutput: 'NOT_PRIME' },
      { input: '97', expectedOutput: 'PRIME' }
    ]
  },
  {
    id: 'Q20',
    skillName: 'Java',
    category: 'Programming & Algorithms',
    skillType: 'programming',
    difficulty: 'medium',
    title: 'Binary Search in Sorted Array',
    description: 'Line 1 contains sorted space-separated integers. Line 2 contains a target integer. Print the 0-based index of target, or -1 if not found.',
    options: ['4', '3', '2', '-1'],
    correctAnswer: '4',
    inputFormat: 'Line 1: sorted integers. Line 2: target integer.',
    outputFormat: '0-based index or -1',
    sampleInput: '-1 0 3 5 9 12\n9',
    sampleOutput: '4',
    explanation: '9 is located at index 4.',
    hiddenTestCases: [
      { input: '-1 0 3 5 9 12\n9', expectedOutput: '4' },
      { input: '-1 0 3 5 9 12\n2', expectedOutput: '-1' },
      { input: '5\n5', expectedOutput: '0' },
      { input: '10 20 30 40\n40', expectedOutput: '3' }
    ]
  },
  {
    id: 'Q21',
    skillName: 'Java',
    category: 'Programming & Algorithms',
    skillType: 'programming',
    difficulty: 'hard',
    title: 'Minimum Coin Change',
    description: 'Line 1: space-separated coin denominations. Line 2: target amount. Compute the minimum number of coins needed to make up that amount. If impossible, print -1.',
    options: ['3', '2', '4', '-1'],
    correctAnswer: '3',
    inputFormat: 'Line 1: coin values. Line 2: target integer.',
    outputFormat: 'Minimum coin count or -1',
    sampleInput: '1 2 5\n11',
    sampleOutput: '3',
    explanation: '11 = 5 + 5 + 1 (3 coins).',
    hiddenTestCases: [
      { input: '1 2 5\n11', expectedOutput: '3' },
      { input: '2\n3', expectedOutput: '-1' },
      { input: '1\n0', expectedOutput: '0' },
      { input: '1 3 4\n6', expectedOutput: '2' }
    ]
  },
  {
    id: 'Q22',
    skillName: 'C++',
    category: 'Programming & Algorithms',
    skillType: 'programming',
    difficulty: 'easy',
    title: 'Fibonacci Number Calculation',
    description: 'Read an integer N (0 <= N <= 30) from standard input. Print the N-th Fibonacci number where F(0) = 0 and F(1) = 1.',
    options: ['55', '34', '89', '21'],
    correctAnswer: '55',
    inputFormat: 'Single integer N',
    outputFormat: 'N-th Fibonacci integer',
    sampleInput: '10',
    sampleOutput: '55',
    explanation: 'F(10) = 55.',
    hiddenTestCases: [
      { input: '10', expectedOutput: '55' },
      { input: '0', expectedOutput: '0' },
      { input: '1', expectedOutput: '1' },
      { input: '7', expectedOutput: '13' }
    ]
  },
  {
    id: 'Q23',
    skillName: 'C++',
    category: 'Programming & Algorithms',
    skillType: 'programming',
    difficulty: 'medium',
    title: 'Rotate Array Right by K Steps',
    description: 'Line 1: space-separated integers. Line 2: non-negative integer K. Rotate the array to the right by K steps and print the resulting space-separated integers.',
    options: ['5 6 7 1 2 3 4', '4 5 6 7 1 2 3', '3 4 5 6 7 1 2', '1 2 3 4 5 6 7'],
    correctAnswer: '5 6 7 1 2 3 4',
    inputFormat: 'Line 1: array elements. Line 2: integer K.',
    outputFormat: 'Rotated array elements separated by space',
    sampleInput: '1 2 3 4 5 6 7\n3',
    sampleOutput: '5 6 7 1 2 3 4',
    explanation: 'Rotating right by 3 moves the last 3 elements [5, 6, 7] to the front.',
    hiddenTestCases: [
      { input: '1 2 3 4 5 6 7\n3', expectedOutput: '5 6 7 1 2 3 4' },
      { input: '-1 -100 3 99\n2', expectedOutput: '3 99 -1 -100' },
      { input: '1 2\n5', expectedOutput: '2 1' },
      { input: '10 20 30\n0', expectedOutput: '10 20 30' }
    ]
  },
  {
    id: 'Q24',
    skillName: 'C++',
    category: 'Programming & Algorithms',
    skillType: 'programming',
    difficulty: 'hard',
    title: 'Longest Increasing Subsequence (LIS)',
    description: 'Read space-separated integers from standard input. Find and print the length of the longest strictly increasing subsequence.',
    options: ['4', '3', '5', '6'],
    correctAnswer: '4',
    inputFormat: 'Space-separated integers',
    outputFormat: 'Length of LIS',
    sampleInput: '10 9 2 5 3 7 101 18',
    sampleOutput: '4',
    explanation: 'The longest increasing subsequence is [2, 3, 7, 101], length 4.',
    hiddenTestCases: [
      { input: '10 9 2 5 3 7 101 18', expectedOutput: '4' },
      { input: '0 1 0 3 2 3', expectedOutput: '4' },
      { input: '7 7 7 7', expectedOutput: '1' },
      { input: '1 3 6 7 9 4 10 5 6', expectedOutput: '6' }
    ]
  },
  {
    id: 'Q25',
    skillName: 'SQL',
    category: 'Database & SQL',
    skillType: 'programming',
    difficulty: 'easy',
    title: 'Filter Records Above Threshold',
    description: 'Read lines of "EmployeeName Salary" from standard input. Print the names of employees whose salary is strictly greater than 50000, in the order they appear, separated by space.',
    options: ['Alice Charlie', 'Bob', 'Alice Bob Charlie', 'Charlie'],
    correctAnswer: 'Alice Charlie',
    inputFormat: 'Comma-separated records e.g. "Alice:60000, Bob:45000, Charlie:75000"',
    outputFormat: 'Space-separated names',
    sampleInput: 'Alice:60000, Bob:45000, Charlie:75000',
    sampleOutput: 'Alice Charlie',
    explanation: 'Alice (60000) and Charlie (75000) earn > 50000.',
    hiddenTestCases: [
      { input: 'Alice:60000, Bob:45000, Charlie:75000', expectedOutput: 'Alice Charlie' },
      { input: 'Dan:30000, Eve:50000', expectedOutput: '' },
      { input: 'Grace:90000', expectedOutput: 'Grace' }
    ]
  },
  {
    id: 'Q26',
    skillName: 'SQL',
    category: 'Database & SQL',
    skillType: 'programming',
    difficulty: 'medium',
    title: 'Department Average Aggregation',
    description: 'Read comma-separated "Department:Salary" records. Calculate the average salary per department and print the department with the highest average salary.',
    options: ['Engineering', 'Sales', 'Marketing', 'HR'],
    correctAnswer: 'Engineering',
    inputFormat: 'Comma-separated Department:Salary pairs',
    outputFormat: 'Department name with highest average',
    sampleInput: 'Engineering:90000, Sales:60000, Engineering:110000, Sales:70000',
    sampleOutput: 'Engineering',
    explanation: 'Engineering avg = 100000, Sales avg = 65000.',
    hiddenTestCases: [
      { input: 'Engineering:90000, Sales:60000, Engineering:110000, Sales:70000', expectedOutput: 'Engineering' },
      { input: 'HR:50000, Finance:85000, HR:60000', expectedOutput: 'Finance' },
      { input: 'Ops:40000, Marketing:72000', expectedOutput: 'Marketing' }
    ]
  },
  {
    id: 'Q27',
    skillName: 'SQL',
    category: 'Database & SQL',
    skillType: 'programming',
    difficulty: 'hard',
    title: 'Second Highest Salary Query',
    description: 'Given space-separated integer salaries, find and print the second highest distinct salary. If no second highest exists, print NULL.',
    options: ['200', '300', '100', 'NULL'],
    correctAnswer: '200',
    inputFormat: 'Space-separated integer salaries',
    outputFormat: 'Second highest distinct salary or NULL',
    sampleInput: '100 200 300 300',
    sampleOutput: '200',
    explanation: 'Distinct salaries are 100, 200, 300. Second highest is 200.',
    hiddenTestCases: [
      { input: '100 200 300 300', expectedOutput: '200' },
      { input: '100 100', expectedOutput: 'NULL' },
      { input: '500 900 750', expectedOutput: '750' }
    ]
  },
  {
    id: 'Q28',
    skillName: 'Python',
    category: 'Programming & Algorithms',
    skillType: 'programming',
    difficulty: 'medium',
    title: 'Product of Array Except Self',
    description: 'Read space-separated integers from standard input. Print an array where each element at index i is the product of all numbers in the original array except the one at index i, separated by space.',
    options: ['24 12 8 6', '1 2 3 4', '24 24 24 24', '12 8 6 24'],
    correctAnswer: '24 12 8 6',
    inputFormat: 'Space-separated integers',
    outputFormat: 'Space-separated product integers',
    sampleInput: '1 2 3 4',
    sampleOutput: '24 12 8 6',
    explanation: 'Products excluding self: [2*3*4, 1*3*4, 1*2*4, 1*2*3] = [24, 12, 8, 6].',
    hiddenTestCases: [
      { input: '1 2 3 4', expectedOutput: '24 12 8 6' },
      { input: '-1 1 0 -3 3', expectedOutput: '0 0 9 0 0' },
      { input: '2 5', expectedOutput: '5 2' }
    ]
  },
  {
    id: 'Q29',
    skillName: 'Python',
    category: 'Programming & Algorithms',
    skillType: 'programming',
    difficulty: 'easy',
    title: 'Missing Number in Range 0 to N',
    description: 'Read space-separated distinct integers taken from the range 0, 1, 2, ..., N. Find and print the single number in the range that is missing.',
    options: ['2', '8', '0', '1'],
    correctAnswer: '2',
    inputFormat: 'Space-separated integers',
    outputFormat: 'The missing integer',
    sampleInput: '3 0 1',
    sampleOutput: '2',
    explanation: 'N = 3 since there are 3 numbers; 2 is missing from [0, 1, 2, 3].',
    hiddenTestCases: [
      { input: '3 0 1', expectedOutput: '2' },
      { input: '0 1', expectedOutput: '2' },
      { input: '9 6 4 2 3 5 7 0 1', expectedOutput: '8' }
    ]
  },
  {
    id: 'Q30',
    skillName: 'Python',
    category: 'Programming & Algorithms',
    skillType: 'programming',
    difficulty: 'medium',
    title: 'Subarray Sum Equals K',
    description: 'Line 1: space-separated integers. Line 2: integer K. Find and print the total number of continuous subarrays whose sum equals K.',
    options: ['2', '1', '3', '0'],
    correctAnswer: '2',
    inputFormat: 'Line 1: space-separated integers. Line 2: target K.',
    outputFormat: 'Total count of subarrays',
    sampleInput: '1 1 1\n2',
    sampleOutput: '2',
    explanation: 'Subarrays [1,1] at indices (0,1) and (1,2) sum to 2.',
    hiddenTestCases: [
      { input: '1 1 1\n2', expectedOutput: '2' },
      { input: '1 2 3\n3', expectedOutput: '2' },
      { input: '3 4 7 2 -3 1 4 2\n7', expectedOutput: '4' }
    ]
  },

  // ===================== MECHANICAL & CAD/CAE TECHNICAL BANK (Q31 - Q42) =====================
  {
    id: 'Q31',
    skillName: 'SolidWorks',
    category: 'Mechanical & CAD Engineering',
    skillType: 'technical',
    difficulty: 'easy',
    title: 'Hollow Cylinder Mass Calculation',
    description: 'Calculate the mass (in grams, rounded to 1 decimal place) of a hollow cylinder with Outer Diameter = 60 mm, Inner Diameter = 40 mm, Height = 100 mm, and Material Density = 0.0078 g/mm³.',
    options: ['1225.2', '980.4', '1540.0', '785.4'],
    correctAnswer: '1225.2',
    inputFormat: 'Standard geometric parameters',
    outputFormat: 'Single numeric value in grams (e.g. 1225.2)',
    sampleInput: 'OD=60, ID=40, H=100, Density=0.0078',
    sampleOutput: '1225.2',
    explanation: 'Volume = pi * (30^2 - 20^2) * 100 = 157079.63 mm³. Mass = 157079.63 * 0.0078 = 1225.2 g.',
    hiddenTestCases: [
      { input: 'default', expectedOutput: '1225.2' }
    ]
  },
  {
    id: 'Q32',
    skillName: 'SolidWorks',
    category: 'Mechanical & CAD Engineering',
    skillType: 'technical',
    difficulty: 'medium',
    title: 'Parametric Sketch Degrees of Freedom',
    description: 'In a 2D parametric CAD sketch, a free line segment has 4 degrees of freedom (2 endpoints × 2 coordinates). If one endpoint is fixed at the origin and the line length is dimensioned to 50 mm, how many degrees of freedom remain?',
    options: ['1', '0', '2', '3'],
    correctAnswer: '1',
    inputFormat: 'Constraint analysis',
    outputFormat: 'Remaining degrees of freedom as an integer',
    sampleInput: 'Fixed origin + length dimension',
    sampleOutput: '1',
    explanation: 'Fixing one endpoint removes 2 DOF; dimensioning length removes 1 DOF; only rotation angle (1 DOF) remains.',
    hiddenTestCases: [
      { input: 'default', expectedOutput: '1' }
    ]
  },
  {
    id: 'Q33',
    skillName: 'SolidWorks',
    category: 'Mechanical & CAD Engineering',
    skillType: 'technical',
    difficulty: 'hard',
    title: 'Cantilever Beam Factor of Safety (FEA)',
    description: 'A steel bracket has a Material Yield Strength of 250 MPa. Under static structural FEA loading, the peak von Mises stress is measured at 125 MPa. Calculate the Factor of Safety (FOS).',
    options: ['2.0', '0.5', '1.5', '2.5'],
    correctAnswer: '2.0',
    inputFormat: 'Yield Strength = 250 MPa, Max von Mises Stress = 125 MPa',
    outputFormat: 'Numeric Factor of Safety',
    sampleInput: 'Yield=250, Stress=125',
    sampleOutput: '2.0',
    explanation: 'FOS = Yield Strength / Max von Mises Stress = 250 / 125 = 2.0.',
    hiddenTestCases: [
      { input: 'default', expectedOutput: '2.0' }
    ]
  },
  {
    id: 'Q34',
    skillName: 'AutoCAD',
    category: 'Mechanical & CAD Engineering',
    skillType: 'technical',
    difficulty: 'easy',
    title: 'Relative Polar Coordinate Calculation',
    description: 'Starting from point (10, 10) in AutoCAD, you enter the relative polar coordinate @20<90. What is the resulting absolute (X, Y) coordinate?',
    options: ['10,30', '30,10', '20,90', '30,30'],
    correctAnswer: '10,30',
    inputFormat: 'Start (10,10) + @20<90',
    outputFormat: 'X,Y coordinates without spaces (e.g. 10,30)',
    sampleInput: '(10,10) @20<90',
    sampleOutput: '10,30',
    explanation: 'Angle 90 degrees moves +20 along the Y-axis: (10, 10 + 20) = (10, 30).',
    hiddenTestCases: [
      { input: 'default', expectedOutput: '10,30' }
    ]
  },
  {
    id: 'Q35',
    skillName: 'AutoCAD',
    category: 'Mechanical & CAD Engineering',
    skillType: 'technical',
    difficulty: 'medium',
    title: 'Viewport Plotting Scale Factor',
    description: 'To plot a mechanical drawing at a 1:5 scale in Paper Space (where 1 Paper Space unit = 1 mm and 1 Model Space unit = 1 mm), what custom scale factor (XP) must be applied to the viewport?',
    options: ['0.2', '5.0', '0.5', '0.05'],
    correctAnswer: '0.2',
    inputFormat: 'Scale 1:5',
    outputFormat: 'Decimal scale factor',
    sampleInput: '1:5',
    sampleOutput: '0.2',
    explanation: '1 / 5 = 0.2 XP.',
    hiddenTestCases: [
      { input: 'default', expectedOutput: '0.2' }
    ]
  },
  {
    id: 'Q36',
    skillName: 'AutoCAD',
    category: 'Mechanical & CAD Engineering',
    skillType: 'technical',
    difficulty: 'hard',
    title: 'GD&T Maximum Material Condition (MMC) Bonus Tolerance',
    description: 'A hole is specified as Diameter 12.0 +0.4/-0.0 mm with a positional tolerance of 0.2 mm at MMC. If the actual manufactured hole measures 12.3 mm, what is the total allowable positional tolerance (in mm)?',
    options: ['0.5', '0.2', '0.3', '0.6'],
    correctAnswer: '0.5',
    inputFormat: 'MMC = 12.0, Actual = 12.3, Base Tol = 0.2',
    outputFormat: 'Total positional tolerance in mm',
    sampleInput: 'Hole=12.3, MMC=12.0, GeoTol=0.2',
    sampleOutput: '0.5',
    explanation: 'Bonus tolerance = 12.3 - 12.0 = 0.3 mm. Total positional tolerance = 0.2 + 0.3 = 0.5 mm.',
    hiddenTestCases: [
      { input: 'default', expectedOutput: '0.5' }
    ]
  },
  {
    id: 'Q37',
    skillName: 'ANSYS',
    category: 'Mechanical & CAD Engineering',
    skillType: 'technical',
    difficulty: 'easy',
    title: 'Axial Normal Stress in Bar',
    description: 'A prismatic bar with cross-sectional area A = 200 mm² is subjected to an axial tensile load F = 10,000 N. Calculate the normal tensile stress in MPa.',
    options: ['50', '20', '100', '25'],
    correctAnswer: '50',
    inputFormat: 'F = 10000 N, A = 200 mm²',
    outputFormat: 'Stress in MPa',
    sampleInput: 'F=10000, A=200',
    sampleOutput: '50',
    explanation: 'Stress = F / A = 10000 N / 200 mm² = 50 MPa.',
    hiddenTestCases: [
      { input: 'default', expectedOutput: '50' }
    ]
  },
  {
    id: 'Q38',
    skillName: 'ANSYS',
    category: 'Mechanical & CAD Engineering',
    skillType: 'technical',
    difficulty: 'medium',
    title: 'Thermal Conduction Heat Flux',
    description: 'A flat steel plate of thickness L = 0.02 m and thermal conductivity k = 50 W/(m·K) has surface temperatures of 120 °C and 40 °C. Calculate the steady-state heat flux q (in W/m²).',
    options: ['200000', '100000', '40000', '80000'],
    correctAnswer: '200000',
    inputFormat: 'k=50, dT=80, L=0.02',
    outputFormat: 'Heat flux in W/m²',
    sampleInput: 'k=50, T1=120, T2=40, L=0.02',
    sampleOutput: '200000',
    explanation: 'q = k * (T1 - T2) / L = 50 * 80 / 0.02 = 200000 W/m².',
    hiddenTestCases: [
      { input: 'default', expectedOutput: '200000' }
    ]
  },
  {
    id: 'Q39',
    skillName: 'Machine Design',
    category: 'Mechanical & CAD Engineering',
    skillType: 'technical',
    difficulty: 'hard',
    title: 'Shaft Torsional Shear Stress',
    description: 'A solid circular shaft of diameter d = 40 mm transmits a torque T = 160·pi N·m. Calculate the maximum torsional shear stress (in MPa).',
    options: ['40', '20', '80', '16'],
    correctAnswer: '40',
    inputFormat: 'd = 40 mm, T = 160*pi N*m',
    outputFormat: 'Maximum shear stress in MPa',
    sampleInput: 'd=40, T=160pi',
    sampleOutput: '40',
    explanation: 'tau = 16*T / (pi * d^3) = 16 * 160 * pi * 1000 / (pi * 64000) = 40 MPa.',
    hiddenTestCases: [
      { input: 'default', expectedOutput: '40' }
    ]
  },

  // ===================== ECE / EMBEDDED / VLSI / EEE / POWER / PLC BANK (Q40 - Q55) =====================
  {
    id: 'Q40',
    skillName: 'Embedded C',
    category: 'Embedded & Electronics Engineering',
    skillType: 'programming',
    difficulty: 'easy',
    title: 'Count Set Bits (Hamming Weight) in Register',
    description: 'Read a non-negative integer N from standard input representing a 32-bit hardware register value. Count and print the number of set bits (1s) in its binary representation.',
    options: ['3', '4', '2', '5'],
    correctAnswer: '3',
    inputFormat: 'Single integer N',
    outputFormat: 'Count of 1 bits',
    sampleInput: '11',
    sampleOutput: '3',
    explanation: '11 in binary is 1011, which has 3 set bits.',
    hiddenTestCases: [
      { input: '11', expectedOutput: '3' },
      { input: '0', expectedOutput: '0' },
      { input: '255', expectedOutput: '8' },
      { input: '1024', expectedOutput: '1' }
    ]
  },
  {
    id: 'Q41',
    skillName: 'Embedded C',
    category: 'Embedded & Electronics Engineering',
    skillType: 'programming',
    difficulty: 'medium',
    title: 'Toggle Bit K in 8-Bit Control Register',
    description: 'Read two space-separated integers: RegisterValue (0-255) and BitIndex K (0-7). Toggle (XOR) the K-th bit (0-indexed from LSB) and print the resulting decimal register value.',
    options: ['14', '8', '12', '6'],
    correctAnswer: '14',
    inputFormat: 'RegisterValue BitIndex',
    outputFormat: 'Updated decimal integer',
    sampleInput: '10 2',
    sampleOutput: '14',
    explanation: '10 is 00001010. Toggling bit 2 gives 00001110 = 14.',
    hiddenTestCases: [
      { input: '10 2', expectedOutput: '14' },
      { input: '14 2', expectedOutput: '10' },
      { input: '0 7', expectedOutput: '128' },
      { input: '255 0', expectedOutput: '254' }
    ]
  },
  {
    id: 'Q42',
    skillName: 'Embedded C',
    category: 'Embedded & Electronics Engineering',
    skillType: 'programming',
    difficulty: 'hard',
    title: 'CRC-8 XOR Checksum Packet Validator',
    description: 'Read space-separated byte values (integers 0-255). Compute the bitwise XOR checksum of all bytes and print the decimal result.',
    options: ['7', '15', '0', '3'],
    correctAnswer: '7',
    inputFormat: 'Space-separated integers (0-255)',
    outputFormat: 'Bitwise XOR sum of all integers',
    sampleInput: '12 5 14',
    sampleOutput: '7',
    explanation: '12 ^ 5 ^ 14 = 7.',
    hiddenTestCases: [
      { input: '12 5 14', expectedOutput: '7' },
      { input: '255 255', expectedOutput: '0' },
      { input: '1 2 4 8', expectedOutput: '15' },
      { input: '42', expectedOutput: '42' }
    ]
  },
  {
    id: 'Q43',
    skillName: 'VLSI',
    category: 'Embedded & Electronics Engineering',
    skillType: 'technical',
    difficulty: 'easy',
    title: 'CMOS Dynamic Power Dissipation Frequency Scaling',
    description: 'A CMOS integrated circuit consumes 40 mW of dynamic power at a clock frequency of 100 MHz (with fixed supply voltage Vdd and load capacitance). What is its dynamic power consumption (in mW) if the clock frequency is increased to 250 MHz?',
    options: ['100', '80', '125', '250'],
    correctAnswer: '100',
    inputFormat: 'P1 = 40 mW at f1 = 100 MHz, f2 = 250 MHz',
    outputFormat: 'Dynamic power in mW',
    sampleInput: 'P1=40, f1=100, f2=250',
    sampleOutput: '100',
    explanation: 'P_dyn = C * Vdd^2 * f. Scaling f by 2.5x scales dynamic power to 40 * 2.5 = 100 mW.',
    hiddenTestCases: [
      { input: 'default', expectedOutput: '100' }
    ]
  },
  {
    id: 'Q44',
    skillName: 'VLSI',
    category: 'Embedded & Electronics Engineering',
    skillType: 'technical',
    difficulty: 'medium',
    title: 'Synchronous Pipeline Maximum Clock Frequency',
    description: 'A synchronous digital path has Flip-Flop clock-to-Q delay = 1.5 ns, combinational logic propagation delay = 6.5 ns, and Flip-Flop setup time = 2.0 ns (assuming zero clock skew). What is the maximum clock frequency in MHz?',
    options: ['100', '125', '80', '200'],
    correctAnswer: '100',
    inputFormat: 'T_cq = 1.5 ns, T_logic = 6.5 ns, T_setup = 2.0 ns',
    outputFormat: 'Maximum frequency in MHz',
    sampleInput: 'Tcq=1.5, Tlogic=6.5, Tsetup=2.0',
    sampleOutput: '100',
    explanation: 'T_min = 1.5 + 6.5 + 2.0 = 10.0 ns -> f_max = 1 / 10 ns = 100 MHz.',
    hiddenTestCases: [
      { input: 'default', expectedOutput: '100' }
    ]
  },
  {
    id: 'Q45',
    skillName: 'Power Systems',
    category: 'Electrical & Power Engineering',
    skillType: 'technical',
    difficulty: 'easy',
    title: 'Three-Phase Balanced Active Power',
    description: 'Calculate the total three-phase active power (in kW, rounded to nearest integer) for a balanced load with Line Voltage V_L = 400 V, Line Current I_L = 50 A, and Power Factor cos(phi) = 0.866 (note: sqrt(3) * 0.866 = 1.5).',
    options: ['30', '20', '35', '40'],
    correctAnswer: '30',
    inputFormat: 'VL = 400 V, IL = 50 A, pf = 0.866',
    outputFormat: 'Active power in kW',
    sampleInput: 'VL=400, IL=50, pf=0.866',
    sampleOutput: '30',
    explanation: 'P = sqrt(3) * 400 * 50 * 0.866 = 1.5 * 20,000 W = 30,000 W = 30 kW.',
    hiddenTestCases: [
      { input: 'default', expectedOutput: '30' }
    ]
  },
  {
    id: 'Q46',
    skillName: 'Power Systems',
    category: 'Electrical & Power Engineering',
    skillType: 'technical',
    difficulty: 'medium',
    title: 'Per-Unit Symmetrical Fault Current',
    description: 'A generator-transformer bus has a Thevenin subtransient reactance X_th = 0.20 pu on a 100 MVA base with pre-fault voltage V_f = 1.0 pu. What is the bolted 3-phase symmetrical fault current in per-unit (pu)?',
    options: ['5.0', '0.2', '2.5', '10.0'],
    correctAnswer: '5.0',
    inputFormat: 'Vf = 1.0 pu, Xth = 0.20 pu',
    outputFormat: 'Fault current in pu',
    sampleInput: 'Vf=1.0, Xth=0.20',
    sampleOutput: '5.0',
    explanation: 'I_f(pu) = V_f / X_th = 1.0 / 0.20 = 5.0 pu.',
    hiddenTestCases: [
      { input: 'default', expectedOutput: '5.0' }
    ]
  },
  {
    id: 'Q47',
    skillName: 'Power Systems',
    category: 'Electrical & Power Engineering',
    skillType: 'technical',
    difficulty: 'hard',
    title: 'Synchronous Generator Pole Speed Calculation',
    description: 'What is the synchronous speed (in RPM) of a 4-pole AC synchronous generator operating on a 50 Hz power grid?',
    options: ['1500', '1800', '3000', '1000'],
    correctAnswer: '1500',
    inputFormat: 'f = 50 Hz, P = 4 poles',
    outputFormat: 'Synchronous speed in RPM',
    sampleInput: 'f=50, P=4',
    sampleOutput: '1500',
    explanation: 'Ns = 120 * f / P = 120 * 50 / 4 = 1500 RPM.',
    hiddenTestCases: [
      { input: 'default', expectedOutput: '1500' }
    ]
  },
  {
    id: 'Q48',
    skillName: 'PLC',
    category: 'Electrical & Power Engineering',
    skillType: 'technical',
    difficulty: 'easy',
    title: '4-20 mA Analog Sensor Scaling',
    description: 'A pressure transmitter outputs a 4–20 mA current loop corresponding linearly to 0–100 bar. If the PLC analog input card measures 12 mA, what is the measured pressure in bar?',
    options: ['50', '60', '40', '75'],
    correctAnswer: '50',
    inputFormat: 'Range 4-20 mA -> 0-100 bar, Input = 12 mA',
    outputFormat: 'Pressure in bar',
    sampleInput: 'I=12mA',
    sampleOutput: '50',
    explanation: '(12 - 4) / (20 - 4) * 100 = (8 / 16) * 100 = 50 bar.',
    hiddenTestCases: [
      { input: 'default', expectedOutput: '50' }
    ]
  },
  {
    id: 'Q49',
    skillName: 'PLC',
    category: 'Electrical & Power Engineering',
    skillType: 'technical',
    difficulty: 'medium',
    title: 'Ladder Logic Seal-In (Latching) Circuit',
    description: 'In a standard PLC start-stop motor seal-in rung: Start_PB (NO) is in parallel with Motor_Coil_Aux (NO), and both are in series with Stop_PB (NC). If Start_PB = 0, Motor_Coil_Aux = 1, and Stop_PB (NC contact state) = 1, what is the output state of Motor_Coil (1 for ON, 0 for OFF)?',
    options: ['1', '0', 'HIGH-Z', 'FAULT'],
    correctAnswer: '1',
    inputFormat: 'Start=0, Aux=1, Stop_NC=1',
    outputFormat: '1 or 0',
    sampleInput: 'Start=0, Aux=1, Stop_NC=1',
    sampleOutput: '1',
    explanation: '(0 OR 1) AND 1 = 1 (Motor remains latched ON).',
    hiddenTestCases: [
      { input: 'default', expectedOutput: '1' }
    ]
  },
  {
    id: 'Q50',
    skillName: 'PLC',
    category: 'Electrical & Power Engineering',
    skillType: 'technical',
    difficulty: 'hard',
    title: '12-Bit ADC Count Resolution in PLC',
    description: 'A 12-bit unipolar PLC analog-to-digital converter (ADC) maps 0–10 V to integer counts 0–4095. For an input voltage of 5.0 V, what is the approximate digital count (rounded to nearest integer: 2048)?',
    options: ['2048', '1024', '4095', '512'],
    correctAnswer: '2048',
    inputFormat: '12-bit ADC (4096 levels), Vin = 5V / 10V',
    outputFormat: 'Integer ADC count',
    sampleInput: 'Vin=5V',
    sampleOutput: '2048',
    explanation: 'Half scale of 4096 levels is 2048.',
    hiddenTestCases: [
      { input: 'default', expectedOutput: '2048' }
    ]
  }
];

export const INITIAL_QUESTIONS: Question[] = RAW_QUESTIONS.map((q) => ({
  ...q,
  category: q.category || q.skillName,
  questionText: `${q.title}: ${q.description}`,
  active: true,
}));
