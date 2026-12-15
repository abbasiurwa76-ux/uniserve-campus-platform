export interface CourseOption {
  code: string
  name: string
}

/** Air University / CS-style course catalog for past paper uploads */
export const COURSES: CourseOption[] = [
  { code: 'CS101', name: 'Programming Fundamentals' },
  { code: 'CS102', name: 'Introduction to Computing' },
  { code: 'CS201', name: 'Object Oriented Programming' },
  { code: 'CS202', name: 'Discrete Structures' },
  { code: 'CS203', name: 'Data Communication' },
  { code: 'CS301', name: 'Data Structures' },
  { code: 'CS302', name: 'Design and Analysis of Algorithms' },
  { code: 'CS303', name: 'Database Systems' },
  { code: 'CS304', name: 'Software Engineering' },
  { code: 'CS305', name: 'Computer Networks' },
  { code: 'CS306', name: 'Web Engineering' },
  { code: 'CS307', name: 'Theory of Automata' },
  { code: 'CS401', name: 'Operating Systems' },
  { code: 'CS402', name: 'Computer Architecture' },
  { code: 'CS403', name: 'Compiler Construction' },
  { code: 'CS404', name: 'Information Security' },
  { code: 'CS405', name: 'Mobile Application Development' },
  { code: 'CS406', name: 'Cloud Computing' },
  { code: 'CS501', name: 'Artificial Intelligence' },
  { code: 'CS502', name: 'Machine Learning' },
  { code: 'CS503', name: 'Computer Vision' },
  { code: 'CS504', name: 'Natural Language Processing' },
  { code: 'CS505', name: 'Deep Learning' },
  { code: 'EE101', name: 'Basic Electrical Engineering' },
  { code: 'EE201', name: 'Circuit Analysis' },
  { code: 'EE301', name: 'Digital Logic Design' },
  { code: 'EE302', name: 'Signals and Systems' },
  { code: 'MA101', name: 'Calculus I' },
  { code: 'MA102', name: 'Calculus II' },
  { code: 'MA201', name: 'Linear Algebra' },
  { code: 'MA301', name: 'Probability and Statistics' },
  { code: 'HU101', name: 'English Composition' },
  { code: 'HU102', name: 'Communication Skills' },
  { code: 'HU201', name: 'Pakistan Studies' },
  { code: 'IS101', name: 'Islamic Studies' },
  { code: 'MG201', name: 'Principles of Management' },
]

export const OTHER_COURSE_VALUE = '__OTHER__'

/** Optional course Select for teacher reviews */
export const REVIEW_COURSE_OPTIONS = [
  { value: '', label: 'None' },
  ...COURSES.map((c) => ({
    value: c.code,
    label: `${c.code} — ${c.name}`,
  })),
  { value: OTHER_COURSE_VALUE, label: 'Other / None' },
]
