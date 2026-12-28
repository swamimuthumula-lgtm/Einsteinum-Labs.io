export type PythonChallenge = {
  id: string;
  difficulty: 'Basics' | 'Intermediate' | 'Advanced';
  title: string;
  objective: string;
  hint: string;
  code: string;
};

export type PythonGuideCategory =
  | 'Built-ins'
  | 'Strings'
  | 'Lists & Dicts'
  | 'Collections'
  | 'Math & Stats'
  | 'JSON & Regex';

export type PythonGuideItem = {
  id: string;
  category: PythonGuideCategory;
  name: string;
  syntax: string;
  description: string;
  exampleCode: string;
};

export const PYTHON_DEFAULT_CODE = `from collections import Counter

orders = [
    {"id": "ORD-101", "city": "London", "status": "completed", "amount": 640.0},
    {"id": "ORD-102", "city": "Toronto", "status": "completed", "amount": 487.0},
    {"id": "ORD-103", "city": "Dubai", "status": "completed", "amount": 590.0},
    {"id": "ORD-104", "city": "Bengaluru", "status": "completed", "amount": 320.5},
    {"id": "ORD-105", "city": "Singapore", "status": "pending", "amount": 267.5},
]

completed = [o for o in orders if o["status"] == "completed"]
total_revenue = sum(o["amount"] for o in completed)
city_counts = Counter(o["city"] for o in completed)

print(f"Completed orders: {len(completed)} / {len(orders)}")
print(f"Total revenue: \${total_revenue:,.2f}")
print("Top cities:", city_counts.most_common(3))
`;

export const PYTHON_CHALLENGES: PythonChallenge[] = [
  {
    id: 'py-rev-by-category',
    difficulty: 'Basics',
    title: 'Revenue by Product Category',
    objective:
      'Filter completed orders from an in-memory list of dicts and print total revenue per category sorted highest first.',
    hint: 'Use collections.defaultdict(float) and sorted(..., key=lambda x: x[1], reverse=True).',
    code: `from collections import defaultdict

orders = [
    {"category": "Course", "status": "completed", "amount": 640.0},
    {"category": "Software", "status": "completed", "amount": 487.0},
    {"category": "Lab", "status": "completed", "amount": 320.5},
    {"category": "Course", "status": "pending", "amount": 267.5},
    {"category": "Course", "status": "completed", "amount": 576.5},
]

totals = defaultdict(float)
for row in orders:
    if row["status"] == "completed":
        totals[row["category"]] += row["amount"]

for category, amount in sorted(totals.items(), key=lambda x: x[1], reverse=True):
    print(f"{category:<12} \${amount:,.2f}")`,
  },
  {
    id: 'py-dept-salary-stats',
    difficulty: 'Intermediate',
    title: 'Department Salary Summary',
    objective:
      'Compute headcount, average salary, and top earner for each department using statistics.mean().',
    hint: 'Group rows into a defaultdict(list) and use statistics.mean() and max(..., key=...).',
    code: `import statistics
from collections import defaultdict

employees = [
    {"name": "Priya Nair", "dept": "Data Eng", "salary": 132000},
    {"name": "Marcus Cole", "dept": "Data Eng", "salary": 104000},
    {"name": "Aisha Khan", "dept": "AI Eng", "salary": 128000},
    {"name": "Noah Meyer", "dept": "AI Eng", "salary": 142000},
    {"name": "Rohan Verma", "dept": "Analytics", "salary": 86000},
]

by_dept = defaultdict(list)
for emp in employees:
    by_dept[emp["dept"]].append(emp)

for dept, members in sorted(by_dept.items()):
    avg_sal = statistics.mean(m["salary"] for m in members)
    top = max(members, key=lambda m: m["salary"])
    print(f"{dept}: n={len(members)}, avg=\${avg_sal:,.0f}, top={top['name']} (\${top['salary']:,})")`,
  },
  {
    id: 'py-pipeline-health',
    difficulty: 'Intermediate',
    title: 'ETL Pipeline Health Report',
    objective:
      'Parse a JSON payload of ETL job runs, flag non-success jobs, and compute total runtime and rows.',
    hint: 'Use json.loads(), list comprehensions, and sum() with generator expressions.',
    code: `import json

payload = """
[
  {"job": "ingest_orders", "duration_sec": 14.2, "rows": 18400, "status": "success"},
  {"job": "transform_customers", "duration_sec": 9.6, "rows": 6200, "status": "success"},
  {"job": "enrich_geo", "duration_sec": 28.4, "rows": 6200, "status": "warning"},
  {"job": "sync_warehouse", "duration_sec": 5.3, "rows": 95400, "status": "failed"}
]
"""

events = json.loads(payload)
total_sec = sum(e["duration_sec"] for e in events)
total_rows = sum(e["rows"] for e in events)
alerts = [e for e in events if e["status"] != "success"]

print(f"Total jobs: {len(events)} | Runtime: {total_sec:.1f}s | Rows: {total_rows:,}")
for item in alerts:
    print(f"  - {item['job']} [{item['status'].upper()}] ({item['duration_sec']}s)")`,
  },
  {
    id: 'py-moving-average',
    difficulty: 'Advanced',
    title: '3-Period Moving Average',
    objective:
      'Write a reusable moving_average(values, window) function using collections.deque and test it.',
    hint: 'Use collections.deque(maxlen=window) as a sliding buffer.',
    code: `from collections import deque

def moving_average(values: list[float], window: int) -> list[float]:
    if window <= 0:
        raise ValueError("window must be positive")
    buf: deque[float] = deque(maxlen=window)
    result: list[float] = []
    for val in values:
        buf.append(val)
        result.append(round(sum(buf) / len(buf), 2))
    return result

daily_sales = [120, 150, 180, 90, 210, 240, 195]
print("Input :", daily_sales)
print("3-day :", moving_average(daily_sales, 3))`,
  },
];

export const PYTHON_GUIDE_ITEMS: PythonGuideItem[] = [
  // Built-ins
  {
    id: 'len',
    category: 'Built-ins',
    name: 'len()',
    syntax: 'len(obj)',
    description: 'Returns the number of items in a list, string, dict, or set.',
    exampleCode: `items = ['sql', 'python', 'snowflake']\nprint(len(items), len(items[0]))`,
  },
  {
    id: 'range',
    category: 'Built-ins',
    name: 'range()',
    syntax: 'range(start, stop, step)',
    description: 'Generates an immutable sequence of integers for loops.',
    exampleCode: `print(list(range(0, 10, 2)))`,
  },
  {
    id: 'enumerate',
    category: 'Built-ins',
    name: 'enumerate()',
    syntax: 'enumerate(iterable, start=0)',
    description: 'Yields (index, value) pairs when iterating.',
    exampleCode: `for idx, name in enumerate(['Liam', 'Elena', 'Omar'], start=1):\n    print(idx, name)`,
  },
  {
    id: 'zip',
    category: 'Built-ins',
    name: 'zip()',
    syntax: 'zip(iter1, iter2)',
    description: 'Pairs elements from multiple iterables tuple-by-tuple.',
    exampleCode: `names = ['Liam', 'Elena']\nscores = [94, 98]\nprint(dict(zip(names, scores)))`,
  },
  {
    id: 'sorted',
    category: 'Built-ins',
    name: 'sorted()',
    syntax: 'sorted(iterable, key=..., reverse=False)',
    description: 'Returns a new sorted list from any iterable.',
    exampleCode: `rows = [{'name': 'Anika', 'score': 89}, {'name': 'Noah', 'score': 96}]\nprint(sorted(rows, key=lambda r: r['score'], reverse=True))`,
  },
  {
    id: 'any-all',
    category: 'Built-ins',
    name: 'any() / all()',
    syntax: 'any(cond), all(cond)',
    description: 'Checks if any or all elements evaluate to True.',
    exampleCode: `vals = [42, 55, 128]\nprint('all < 150:', all(v < 150 for v in vals))\nprint('any > 100:', any(v > 100 for v in vals))`,
  },
  {
    id: 'map-filter',
    category: 'Built-ins',
    name: 'map() / filter()',
    syntax: 'map(fn, iter), filter(fn, iter)',
    description: 'Transforms or filters items lazily using a function.',
    exampleCode: `nums = [1, 2, 3, 4, 5]\nprint(list(map(lambda x: x * 10, filter(lambda x: x % 2 == 0, nums))))`,
  },

  // Strings
  {
    id: 'str-strip-split',
    category: 'Strings',
    name: '.strip() / .split()',
    syntax: 's.strip().split(",")',
    description: 'Trims whitespace and splits a string into a list.',
    exampleCode: `raw = "  sql, python , dbt  "\nprint([t.strip() for t in raw.split(',')])`,
  },
  {
    id: 'str-join',
    category: 'Strings',
    name: '.join()',
    syntax: '", ".join(items)',
    description: 'Concatenates an iterable of strings with a separator.',
    exampleCode: `cols = ['customer_id', 'full_name', 'city']\nprint(', '.join(cols))`,
  },
  {
    id: 'str-replace-case',
    category: 'Strings',
    name: '.replace() / .upper() / .lower()',
    syntax: 's.replace(old, new)',
    description: 'Replaces substrings and normalizes text casing.',
    exampleCode: `title = "Data Engineer"\nprint(title.replace("Engineer", "Analyst").upper())`,
  },
  {
    id: 'str-fstring',
    category: 'Strings',
    name: 'f"{val:,.2f}"',
    syntax: 'f"Total: {amount:,.2f}"',
    description: 'Formats numbers, percentages, and alignment inline.',
    exampleCode: `rev = 18450.5\nprint(f"Revenue: \${rev:,.2f}")`,
  },

  // Lists & Dicts
  {
    id: 'list-append-extend',
    category: 'Lists & Dicts',
    name: '.append() / .extend()',
    syntax: 'lst.append(x), lst.extend(xs)',
    description: 'Adds a single item or merges another iterable into a list.',
    exampleCode: `tags = ['sql']\ntags.append('python')\ntags.extend(['dbt', 'airflow'])\nprint(tags)`,
  },
  {
    id: 'dict-get-setdefault',
    category: 'Lists & Dicts',
    name: 'dict.get() / .items()',
    syntax: 'd.get(key, default), d.items()',
    description: 'Safely reads keys with fallbacks and iterates key-value pairs.',
    exampleCode: `cfg = {'env': 'prod', 'retries': 3}\nprint(cfg.get('timeout', 30))\nfor k, v in cfg.items():\n    print(k, '->', v)`,
  },
  {
    id: 'set-ops',
    category: 'Lists & Dicts',
    name: 'set() & | -',
    syntax: 'a & b, a | b, a - b',
    description: 'Finds intersections, unions, and differences in O(n).',
    exampleCode: `a = {'sql', 'python', 'dbt'}\nb = {'python', 'spark'}\nprint('both:', a & b, 'only_a:', a - b)`,
  },
  {
    id: 'comprehension',
    category: 'Lists & Dicts',
    name: '[x for x in ...]',
    syntax: '[expr for x in items if cond]',
    description: 'Builds filtered/transformed lists or dicts in one line.',
    exampleCode: `prices = {'Course': 299, 'Lab': 79}\nprint({k: round(v * 0.85, 2) for k, v in prices.items() if v > 100})`,
  },

  // Collections
  {
    id: 'counter',
    category: 'Collections',
    name: 'Counter()',
    syntax: 'Counter(items).most_common(n)',
    description: 'Counts hashable items and returns top N frequencies.',
    exampleCode: `from collections import Counter\nprint(Counter(['login', 'query', 'query', 'export']).most_common(2))`,
  },
  {
    id: 'defaultdict',
    category: 'Collections',
    name: 'defaultdict()',
    syntax: 'defaultdict(list / float)',
    description: 'Auto-initializes missing dict keys when grouping or summing.',
    exampleCode: `from collections import defaultdict\ntotals = defaultdict(float)\nfor k, v in [('a', 10), ('b', 5), ('a', 15)]:\n    totals[k] += v\nprint(dict(totals))`,
  },
  {
    id: 'deque',
    category: 'Collections',
    name: 'deque(maxlen=n)',
    syntax: 'deque(maxlen=3)',
    description: 'Fixed-size double-ended queue for sliding windows.',
    exampleCode: `from collections import deque\nbuf = deque(maxlen=3)\nfor x in [10, 20, 30, 40]:\n    buf.append(x)\nprint(list(buf))`,
  },

  // Math & Stats
  {
    id: 'sum-min-max-round',
    category: 'Math & Stats',
    name: 'sum() / min() / max() / round()',
    syntax: 'round(sum(xs) / len(xs), 2)',
    description: 'Core numeric aggregations and decimal rounding.',
    exampleCode: `nums = [14.2, 9.6, 28.4]\nprint('sum:', sum(nums), 'min:', min(nums), 'max:', max(nums), 'avg:', round(sum(nums)/len(nums), 2))`,
  },
  {
    id: 'statistics',
    category: 'Math & Stats',
    name: 'statistics.mean() / median()',
    syntax: 'statistics.mean(xs), statistics.stdev(xs)',
    description: 'Mean, median, and standard deviation from stdlib.',
    exampleCode: `import statistics\nvals = [14.2, 9.6, 28.4, 41.1, 5.3]\nprint(f"mean={statistics.mean(vals):.2f}, median={statistics.median(vals):.2f}")`,
  },
  {
    id: 'datetime',
    category: 'Math & Stats',
    name: 'date.fromisoformat() / timedelta',
    syntax: 'date.fromisoformat(s) + timedelta(days=7)',
    description: 'Parses ISO dates and performs calendar arithmetic.',
    exampleCode: `from datetime import date, timedelta\nstart = date.fromisoformat("2026-12-01")\nprint(start, '->', start + timedelta(weeks=4))`,
  },

  // JSON & Regex
  {
    id: 'json-loads',
    category: 'JSON & Regex',
    name: 'json.loads() / json.dumps()',
    syntax: 'json.loads(s), json.dumps(obj, indent=2)',
    description: 'Parses JSON strings and formats Python objects as JSON.',
    exampleCode: `import json\ndata = json.loads('{"job": "daily_mart", "rows": 95400}')\nprint(json.dumps(data, indent=2))`,
  },
  {
    id: 're-findall',
    category: 'JSON & Regex',
    name: 're.findall() / re.sub()',
    syntax: 're.findall(r"pattern", text)',
    description: 'Extracts matching tokens or substitutes regex patterns.',
    exampleCode: `import re\nlog = "u_402: 18ms | u_915: 42ms"\nprint(re.findall(r"u_\\d+", log), re.findall(r"(\\d+)ms", log))`,
  },
];
